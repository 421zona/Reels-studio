// Audit keamanan statis Reel Studio. Jalankan setelah `npm run build`.
//   node scripts/security-audit.mjs [--root <folder>]
// Memeriksa: CSP, origin eksternal, eval/innerHTML berisiko, atribut style inline.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootArg = process.argv.indexOf('--root');
const root = rootArg !== -1 && process.argv[rootArg + 1]
  ? path.resolve(process.argv[rootArg + 1])
  : path.resolve(__dirname, '..');

const ALLOWED_ORIGINS = new Set([
  'https://gc.zgo.at',
  'https://reelstudio.goatcounter.com',
  // Lembar masukan (Google Apps Script) — sama dengan Murajaah-play MP-23.
  'https://script.google.com',
  'https://script.googleusercontent.com',
]);
const OWN_ORIGINS = new Set(['https://421zona.github.io']);
const results = [];

function readIfExists(file) {
  try {
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  } catch (_) {
    return '';
  }
}

function cspContents(html) {
  const out = [];
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/http-equiv\s*=\s*["']Content-Security-Policy["']/i.test(tag)) continue;
    const content = tag.match(/content\s*=\s*"([^"]*)"/i) || tag.match(/content\s*=\s*'([^']*)'/i);
    if (content) out.push(content[1]);
  }
  return out;
}

function extractOrigins(text) {
  const origins = new Set();
  const re = /https?:\/\/[^\s"'<>`)]+/g;
  let m;
  while ((m = re.exec(text))) {
    const raw = m[0].replace(/[),;]+$/, '');
    try {
      origins.add(new URL(raw).origin);
    } catch (_) {}
  }
  return origins;
}

function walkSource(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walkSource(full, out);
    } else if (/\.(?:js|mjs|cjs|ts|tsx|jsx|html)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function isStaticString(expr) {
  const text = String(expr || '').trim();
  if (!text) return false;
  const quote = text[0];
  if (quote !== '"' && quote !== "'" && quote !== '`') return false;
  if (quote === '`') {
    const end = text.indexOf('`', 1);
    return end !== -1 && text.slice(1, end).indexOf('${') === -1;
  }
  return text.indexOf(quote, 1) !== -1;
}

function addResult(name, failures) {
  results.push({ name, failures });
}

// 1. CSP tidak boleh memuat 'unsafe-inline' atau 'unsafe-eval'.
{
  const failures = [];
  const indexHtml = readIfExists(path.join(root, 'index.html'));
  const distHtml = readIfExists(path.join(root, 'dist/index.html'));
  const sourceCsps = cspContents(indexHtml);
  const distCsps = cspContents(distHtml);
  if (!sourceCsps.length) failures.push('index.html: meta CSP tidak ditemukan');
  if (distHtml && !distCsps.length) failures.push('dist/index.html: meta CSP tidak ditemukan');
  for (const [label, list] of [['index.html', sourceCsps], ['dist/index.html', distCsps]]) {
    for (const csp of list) {
      if (/['"]unsafe-inline['"]/.test(csp)) failures.push(`${label}: 'unsafe-inline' ada di CSP`);
      if (/['"]unsafe-eval['"]/.test(csp)) failures.push(`${label}: 'unsafe-eval' ada di CSP`);
    }
  }
  addResult("CSP tanpa 'unsafe-inline' / 'unsafe-eval'", failures);
}

// 2. Origin eksternal hanya allowlist; origin situs sendiri (og:url) diizinkan.
{
  const failures = [];
  const indexHtml = readIfExists(path.join(root, 'index.html'));
  const swJs = readIfExists(path.join(root, 'dist/sw.js'));
  if (!indexHtml) failures.push('index.html tidak ditemukan');
  if (!swJs) failures.push('dist/sw.js tidak ditemukan (jalankan npm run build)');
  const targets = [['index.html', indexHtml], ['dist/sw.js', swJs]];
  for (const [label, text] of targets) {
    if (!text) continue;
    for (const origin of extractOrigins(text)) {
      if (ALLOWED_ORIGINS.has(origin) || OWN_ORIGINS.has(origin)) continue;
      failures.push(`${label}: origin di luar allowlist -> ${origin}`);
    }
  }
  addResult('origin eksternal hanya ' + Array.from(ALLOWED_ORIGINS).join(', '), failures);
}

// 3. Tidak ada eval( / new Function / innerHTML = dengan data pengguna di src.
{
  const failures = [];
  const files = walkSource(path.join(root, 'src'));
  if (!files.length) failures.push('folder src tidak ditemukan / kosong');
  for (const file of files) {
    const text = readIfExists(file);
    const rel = path.relative(root, file);
    const lines = text.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const no = idx + 1;
      if (/\beval\s*\(/.test(line)) failures.push(`${rel}:${no}: memanggil eval(`);
      if (/\bnew\s+Function\s*\(/.test(line)) failures.push(`${rel}:${no}: memakai new Function`);
      const inner = line.match(/\.innerHTML\s*=\s*(.+)$/);
      if (inner && !isStaticString(inner[1])) {
        failures.push(`${rel}:${no}: innerHTML = dengan nilai non-literal`);
      }
    });
  }
  addResult('tanpa eval( / new Function / innerHTML data pengguna di src', failures);
}

// 4. Tidak ada atribut style= di index.html.
{
  const failures = [];
  const indexHtml = readIfExists(path.join(root, 'index.html'));
  if (!indexHtml) failures.push('index.html tidak ditemukan');
  const lines = indexHtml.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/(?:^|[\s<])style\s*=\s*["'][^"']*["']/i.test(line)) {
      failures.push(`index.html:${idx + 1}: atribut style= ditemukan`);
    }
  });
  addResult('tanpa atribut style= di index.html', failures);
}

for (const result of results) {
  if (!result.failures.length) {
    console.log(`OK    - ${result.name}`);
  } else {
    console.log(`GAGAL - ${result.name}`);
    for (const failure of result.failures.slice(0, 8)) console.log(`        ${failure}`);
    if (result.failures.length > 8) console.log(`        ... dan ${result.failures.length - 8} lainnya`);
  }
}

const failed = results.filter((r) => r.failures.length);
if (failed.length) {
  console.log(`security-audit: GAGAL (${failed.length}/${results.length} cek gagal)`);
  process.exit(1);
}
console.log(`security-audit: OK (${results.length}/${results.length} cek lolos)`);
