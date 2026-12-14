// Smoke test runtime against the built dist/ using a headless browser.
// Complements scripts/verify-build.mjs, which only checks static artifacts.
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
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

// Server statis kecil, bukan `vite preview`: vite 8 mengunci per-proyek
// ("Found another Vite preview process"), gampang bentrok dengan sesi lain, dan
// kalau port dipakai dia diam-diam pindah — hasilnya "judul tidak render" palsu.
// Yang diuji di sini hanya dist/ hasil build, jadi server statis cukup.
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const preview = http.createServer((req, res) => {
  let pathname = '/';
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400).end('bad request');
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const target = path.join(dist, pathname);
  // Cegah path traversal: hasil join harus tetap di dalam dist/.
  if (!target.startsWith(dist + path.sep)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  fs.readFile(target, (error, body) => {
    if (error) {
      res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}).end('not found');
      return;
    }
    res.writeHead(200, {'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream'});
    res.end(body);
  });
});

await new Promise((resolve, reject) => {
  preview.once('error', reject);
  preview.listen(0, '127.0.0.1', resolve);
});
const port = String(preview.address().port);
const url = `http://127.0.0.1:${port}/`;
let finished = false;
function cleanup() {
  if (!finished && preview.listening) {
    preview.close();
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
      // 12 dtk cukup untuk boot penuh; 30 dtk justru membuat Chrome tidak
      // pernah selesai karena halaman menjadwalkan animasi tanpa henti.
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
