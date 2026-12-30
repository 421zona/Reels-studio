// Bandingkan sha256 PNG hasil __renderDebugFrame untuk 6 titik waktu dengan
// baseline tersimpan (scripts/frame-hash-baseline.json): perilaku ekspor harus
// identik, jadi satu hash berbeda = gagal (exit 1).
//
//   node scripts/frame-hash.mjs                  # bandingkan dengan baseline
//   node scripts/frame-hash.mjs --build          # npm run build dulu
//   node scripts/frame-hash.mjs --out dir        # simpan juga PNG-nya ke dir
//   node scripts/frame-hash.mjs --update-baseline  # tulis ulang baseline
//
// Baseline sengaja hanya diperbarui lewat perintah terpisah
// (`npm run frame-hash:update`) supaya perubahan hasil ekspor tidak lolos diam-diam.
//
// Chrome dikendalikan lewat CDP di atas pipe (--remote-debugging-pipe), sama
// seperti scripts/smoke-test.mjs. Hash dihitung di dalam halaman dengan
// crypto.subtle supaya data PNG tidak perlu dikirim lewat pipe.
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

import {findBrowser} from './find-browser.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const BASELINE = path.join(root, 'scripts', 'frame-hash-baseline.json');
const TIMES = [0, 3000, 7000, 10000, 14400, 19500];
const args = process.argv.slice(2);
const wantBuild = args.includes('--build');
const wantUpdate = args.includes('--update-baseline');
const outIndex = args.indexOf('--out');
const outDir = outIndex !== -1 ? path.resolve(args[outIndex + 1] || '') : null;

if (wantBuild) {
  const built = spawnSync('npm', ['run', 'build'], {cwd: root, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32'});
  if (built.status !== 0) {
    console.error('frame-hash: npm run build gagal');
    process.exit(1);
  }
}
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('frame-hash: dist/index.html tidak ada. Jalankan npm run build dulu.');
  process.exit(1);
}

function readBaseline() {
  let raw;
  try {
    raw = fs.readFileSync(BASELINE, 'utf8');
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.frames)) return null;
    return parsed;
  } catch {
    return null;
  }
}

const baseline = readBaseline();
if (!wantUpdate && !baseline) {
  console.error('frame-hash: baseline belum ada atau rusak di scripts/frame-hash-baseline.json.');
  console.error('frame-hash: isi baseline dengan `npm run frame-hash:update` (hanya bila perubahan hasil ekspor memang disengaja).');
  process.exit(1);
}

const chrome = findBrowser();
if (!chrome) {
  console.error('frame-hash: browser tidak ditemukan. Set CHROME_BIN ke path Chrome/Chromium.');
  process.exit(1);
}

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

const server = http.createServer((req, res) => {
  let pathname = '/';
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400).end('bad request');
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const target = path.join(dist, pathname);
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
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const baseUrl = `http://127.0.0.1:${server.address().port}/`;

function hashExpression(ms) {
  return `(async () => {
    const u = window.__renderDebugFrame(${ms});
    const b64 = String(u).split(',')[1] || '';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return JSON.stringify({
      ms: ${ms},
      sha256: Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join(''),
      bytes: bytes.length,
      b64: b64
    });
  })()`;
}

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reels-hash-'));
const child = spawn(chrome, [
  '--headless=new',
  ...(process.env.SMOKE_SANDBOX === '1' ? [] : ['--no-sandbox']),
  '--disable-gpu',
  '--disable-dev-shm-usage',
  `--user-data-dir=${profileDir}`,
  '--remote-debugging-pipe',
  'about:blank',
], {cwd: root, stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe']});

const toChrome = child.stdio[3];
const fromChrome = child.stdio[4];
let buffer = '';
let nextId = 1;
const pending = new Map();
let loadResolve = null;
child.stderr.on('data', () => {});
fromChrome.setEncoding('utf8');
fromChrome.on('data', (chunk) => {
  buffer += chunk;
  let idx;
  while ((idx = buffer.indexOf('\0')) !== -1) {
    const raw = buffer.slice(0, idx);
    buffer = buffer.slice(idx + 1);
    if (!raw) continue;
    let message;
    try { message = JSON.parse(raw); } catch { continue; }
    if (message.method === 'Page.loadEventFired' && loadResolve) {
      loadResolve();
      loadResolve = null;
      continue;
    }
    if (message.id && pending.has(message.id)) {
      const handlers = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) handlers.reject(new Error(message.error.message || JSON.stringify(message.error)));
      else handlers.resolve(message.result || {});
    }
  }
});
const send = (method, params = {}, sessionId) => {
  const id = nextId++;
  const payload = JSON.stringify(sessionId ? {id, method, params, sessionId} : {id, method, params});
  return new Promise((resolve, reject) => {
    pending.set(id, {resolve, reject});
    toChrome.write(payload + '\0');
  });
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const results = [];
const failure = {code: 0};
const hardTimer = setTimeout(async () => {
  console.error('frame-hash: waktu habis');
  failure.code = 1;
  try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
}, 150000);

try {
  const created = await send('Target.createTarget', {url: 'about:blank'});
  const attached = await send('Target.attachToTarget', {targetId: created.targetId, flatten: true});
  const sessionId = attached.sessionId;
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  // Profil baru memasang service worker yang memicu location.reload(); matikan
  // registrasinya khusus sesi ini agar halaman tidak dimuat ulang di tengah.
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "try { navigator.serviceWorker.register = function () { return Promise.resolve(null); }; navigator.serviceWorker.addEventListener = function () {}; } catch (e) {}",
  }, sessionId);
  const loaded = new Promise((resolve) => { loadResolve = resolve; });
  await send('Page.navigate', {url: `${baseUrl}?debug=frame`}, sessionId);
  await Promise.race([loaded, sleep(30000)]);
  let ready = false;
  for (let i = 0; i < 80 && !ready; i += 1) {
    const check = await send('Runtime.evaluate', {
      expression: "typeof window.__renderDebugFrame === 'function'",
      returnByValue: true,
    }, sessionId);
    ready = !!(check.result && check.result.value);
    if (!ready) await sleep(250);
  }
  if (!ready) throw new Error('hook ?debug=frame tidak tersedia');
  try { await send('HeapProfiler.enable', {}, sessionId); } catch { /* opsional */ }
  if (outDir) fs.mkdirSync(outDir, {recursive: true});
  for (const ms of TIMES) {
    const evaluated = await send('Runtime.evaluate', {expression: hashExpression(ms), awaitPromise: true, returnByValue: true}, sessionId);
    const value = evaluated.result ? evaluated.result.value : null;
    if (!value) throw new Error(`tidak ada hasil untuk ${ms} ms`);
    const info = JSON.parse(value);
    if (outDir) {
      fs.writeFileSync(path.join(outDir, `frame-${String(ms).padStart(5, '0')}ms.png`), Buffer.from(info.b64, 'base64'));
    }
    results.push({ms: info.ms, sha256: info.sha256, bytes: info.bytes});
    console.log(`${String(ms).padStart(5, ' ')} ms  ${info.sha256}  ${info.bytes} bytes`);
    try { await send('HeapProfiler.collectGarbage', {}, sessionId); } catch { /* opsional */ }
  }

  if (wantUpdate) {
    const commit = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).stdout?.trim() || null;
    const body = {commit, frames: results.map(({ms, sha256, bytes}) => ({ms, sha256, bytes}))};
    fs.writeFileSync(BASELINE, `${JSON.stringify(body, null, 2)}\n`);
    console.log(`frame-hash: baseline diperbarui di scripts/frame-hash-baseline.json (${results.length} titik waktu, commit ${commit || 'tidak diketahui'})`);
  } else {
    const expectedByMs = new Map(baseline.frames.map((frame) => [Number(frame.ms), frame]));
    const measuredMs = new Set(TIMES);
    const broken = [];
    for (const result of results) {
      const expected = expectedByMs.get(result.ms);
      if (!expected) {
        broken.push(`${result.ms} ms: tidak ada di baseline (terukur ${result.sha256})`);
        continue;
      }
      if (expected.sha256 !== result.sha256) {
        broken.push(`${result.ms} ms: beda\n    baseline ${expected.sha256} (${expected.bytes} bytes)\n    terukur  ${result.sha256} (${result.bytes} bytes)`);
      }
    }
    for (const frame of baseline.frames) {
      if (!measuredMs.has(Number(frame.ms))) broken.push(`${frame.ms} ms: ada di baseline tetapi tidak diukur lagi`);
    }
    if (broken.length) {
      console.error(`frame-hash: GAGAL — ${broken.length} dari ${results.length} titik waktu berbeda dari baseline (commit ${baseline.commit || 'tidak diketahui'}):`);
      for (const line of broken) console.error(`  ${line}`);
      console.error('frame-hash: bila perubahan hasil ekspor memang disengaja, jalankan `npm run frame-hash:update` dan tinjau diff scripts/frame-hash-baseline.json.');
      failure.code = 1;
    } else {
      console.log(`frame-hash: OK — ${results.length} dari ${results.length} titik waktu sama dengan baseline (commit ${baseline.commit || 'tidak diketahui'})`);
    }
  }
} catch (error) {
  console.error('frame-hash: GAGAL —', error.message);
  failure.code = 2;
} finally {
  clearTimeout(hardTimer);
  try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
  await sleep(80);
  try { fs.rmSync(profileDir, {recursive: true, force: true}); } catch { /* best effort */ }
  server.close();
  process.exitCode = failure.code;
}
