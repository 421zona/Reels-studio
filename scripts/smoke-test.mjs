// Smoke test runtime against the built dist/ using a headless browser.
// Complements scripts/verify-build.mjs, which only checks static artifacts.
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const port = '4173';
const url = `http://127.0.0.1:${port}/`;
const candidates = [
  process.env.CHROME_BIN,
  'google-chrome',
  'google-chrome-stable',
  'chromium',
  'chromium-browser',
].filter(Boolean);

const chrome = candidates.find((candidate) => {
  if (candidate.includes('/')) return fs.existsSync(candidate);
  return spawnSync('which', [candidate], {encoding: 'utf8'}).status === 0;
});
if (!chrome) {
  console.error('smoke-test: browser tidak ditemukan. Set CHROME_BIN ke path Chrome/Chromium.');
  process.exit(1);
}

const viteBin = path.join(root, 'node_modules/vite/bin/vite.js');
if (!fs.existsSync(viteBin)) {
  console.error('smoke-test: vite tidak terpasang. Jalankan npm ci terlebih dahulu.');
  process.exit(1);
}

// Spawn vite directly (not through `npm run`, which leaves a sh -c child behind).
const preview = spawn(process.execPath, [viteBin, 'preview', '--port', port, '--host', '127.0.0.1'], {
  cwd: root,
  stdio: 'ignore',
});
preview.unref();
let finished = false;
function cleanup() {
  if (!finished && preview.exitCode === null && preview.signalCode === null) {
    preview.kill('SIGKILL');
    preview.unref();
  }
}
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });
process.on('SIGTERM', () => { cleanup(); process.exit(143); });

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(3000)});
      if (response.ok) return true;
    } catch {
      // server belum siap
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

function runChrome(profileDir) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new',
      // Default off untuk CI/root; pakai SMOKE_SANDBOX=1 untuk menyalakan sandbox di lokal.
      ...(process.env.SMOKE_SANDBOX === '1' ? [] : ['--no-sandbox']),
      '--disable-gpu',
      '--disable-dev-shm-usage',
      `--user-data-dir=${profileDir}`,
      '--virtual-time-budget=12000',
      '--dump-dom',
      url,
    ];
    const child = spawn(chrome, args, {cwd: root});
    child.unref(); // jangan biarkan anak Chrome menahan event loop setelah close
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const timer = setTimeout(() => child.kill('SIGKILL'), 60000);
    child.on('error', (error) => { clearTimeout(timer); resolve({stdout, stderr: stderr + String(error)}); });
    child.on('close', () => { clearTimeout(timer); child.stdout.destroy(); child.stderr.destroy(); if (child.stdin) child.stdin.destroy(); resolve({stdout, stderr}); });
  });
}

async function tryRender() {
  // Profil unik menghindari Chrome meneruskan URL ke instance lain yang sudah jalan.
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reels-smoke-'));
  try {
    return await runChrome(profileDir);
  } finally {
    try { fs.rmSync(profileDir, {recursive: true, force: true}); } catch { /* best effort */ }
  }
}

function evaluate(stdout, stderr) {
  const errors = [];
  if (!stdout.includes('Reel Studio')) errors.push('judul aplikasi tidak render');
  if (!stdout.includes('id="dailyThemeSelect"')) errors.push('UI tema tidak render');
  const selectMatch = stdout.match(/<select[^>]*id="dailyThemeSelect"[^>]*>([\s\S]*?)<\/select>/);
  const optionCount = selectMatch ? (selectMatch[1].match(/<option\b/g) || []).length : 0;
  if (optionCount < 20) errors.push(`terlalu sedikit opsi tema (${optionCount})`);
  const browserErrors = stderr.match(/(Content Security Policy|Refused to|Uncaught)[^\n]*/gi) || [];
  if (browserErrors.length) errors.push(...browserErrors.slice(0, 5));
  return {errors, optionCount};
}

try {
  if (!(await waitForServer())) throw new Error('preview server tidak merespons di ' + url);
  let result = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const rendered = await tryRender();
    const evaluated = evaluate(rendered.stdout, rendered.stderr);
    if (evaluated.errors.length === 0) {
      result = evaluated;
      break;
    }
    if (attempt < 2) {
      console.error(`smoke-test: percobaan ${attempt} gagal, mencoba ulang:`);
      for (const error of evaluated.errors) console.error(' -', error);
    }
    if (attempt === 2) {
      console.error('smoke-test: GAGAL');
      for (const error of evaluated.errors) console.error(' -', error);
      process.exitCode = 1;
    }
  }
  if (result) {
    console.log(`smoke-test: OK (DOM render, ${result.optionCount} opsi, tanpa error CSP/uncaught)`);
  }
} catch (error) {
  console.error('smoke-test: GAGAL —', error.message);
  process.exitCode = 1;
} finally {
  cleanup();
  finished = true;
}
