// Audit pemetaan ikon untuk semua tema bank.
// Menjalankan computeMappedIconsForCurrentTheme di halaman lalu melaporkan
// adegan yang ikonnya tidak punya kata kunci cocok di teks adegan.
//
//   node scripts/icon-audit.mjs                 # bahasa id
//   node scripts/icon-audit.mjs --lang en       # bahasa en
//   node scripts/icon-audit.mjs --json out.json
//
// Chrome dikendalikan lewat CDP di atas pipe, sama seperti scripts/frame-hash.mjs.
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const args = process.argv.slice(2);
const langIdx = args.indexOf('--lang');
const lang = langIdx !== -1 && args[langIdx + 1] === 'en' ? 'en' : 'id';
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx !== -1 ? path.resolve(args[jsonIdx + 1] || '') : null;

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('icon-audit: dist/index.html tidak ada. Jalankan npm run build dulu.');
  process.exit(1);
}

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
  console.error('icon-audit: browser tidak ditemukan. Set CHROME_BIN ke path Chrome/Chromium.');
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
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = http.createServer((req, res) => {
  let pathname = '/';
  try {
    pathname = decodeURIComponent((req.url || '').split('?')[0]);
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

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reels-icon-audit-'));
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

let exitCode = 0;
const hardTimer = setTimeout(() => {
  console.error('icon-audit: waktu habis');
  exitCode = 1;
  try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
}, 90000);

try {
  const created = await send('Target.createTarget', {url: 'about:blank'});
  const attached = await send('Target.attachToTarget', {targetId: created.targetId, flatten: true});
  const sessionId = attached.sessionId;
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "try { navigator.serviceWorker.register = function () { return Promise.resolve(null); }; navigator.serviceWorker.addEventListener = function () {}; } catch (e) {}",
  }, sessionId);
  const loaded = new Promise((resolve) => { loadResolve = resolve; });
  await send('Page.navigate', {url: `${baseUrl}?debug=frame`}, sessionId);
  await Promise.race([loaded, sleep(30000)]);
  let ready = false;
  for (let i = 0; i < 80 && !ready; i += 1) {
    const check = await send('Runtime.evaluate', {
      expression: "typeof window.__debugIconAudit === 'function'",
      returnByValue: true,
    }, sessionId);
    ready = !!(check.result && check.result.value);
    if (!ready) await sleep(250);
  }
  if (!ready) throw new Error('hook audit ikon tidak tersedia');
  const evaluated = await send('Runtime.evaluate', {
    expression: `JSON.stringify(window.__debugIconAudit(${JSON.stringify(lang)}))`,
    returnByValue: true,
  }, sessionId);
  const raw = evaluated.result ? evaluated.result.value : null;
  if (!raw) throw new Error('tidak ada hasil audit');
  const themes = JSON.parse(raw);
  if (jsonOut) {
    fs.mkdirSync(path.dirname(jsonOut), {recursive: true});
    fs.writeFileSync(jsonOut, JSON.stringify(themes, null, 2) + '\n');
  }
  let totalScenes = 0;
  let unmatched = 0;
  let misplaced = 0;
  const badLines = [];
  const misplacedLines = [];
  for (const theme of themes) {
    const lows = theme.scenes.map((s) => String(s.text || '').toLowerCase());
    for (const scene of theme.scenes) {
      totalScenes += 1;
      if (!scene.matched) {
        unmatched += 1;
        badLines.push(`${theme.id} (${theme.group}) adegan ${scene.index} [${scene.icon}] skor ${scene.score}: ${scene.text}`);
      }
      const kws = Array.isArray(scene.keywords) ? scene.keywords : [];
      const kwMatch = (kw, low) => {
        const k = String(kw || '').toLowerCase().trim();
        if (!k) return false;
        const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
        const suf = k.length >= 5 ? '(nya|kan|an|i|lah|kah)?' : '(nya|kan|an|lah|kah)?';
        return new RegExp(`${esc}${suf}($|[^a-z0-9])`).test(low);
      };
      const matchInfo = (text) => {
        let count = 0;
        let len = 0;
        const low = String(text || '').toLowerCase();
        for (const kw of kws) {
          const k = String(kw || '').toLowerCase();
          if (k && kwMatch(kw, low)) {
            count += 1;
            len += k.length;
          }
        }
        return { count, len };
      };
      const ownInfo = matchInfo(lows[scene.index - 1]);
      let otherIdx = -1;
      for (let j = 0; j < lows.length; j += 1) {
        if (j === scene.index - 1) continue;
        const o = matchInfo(lows[j]);
        if (o.count > ownInfo.count || (o.count === ownInfo.count && o.len > ownInfo.len)) {
          otherIdx = j;
          break;
        }
      }
      if (otherIdx !== -1) {
        misplaced += 1;
        misplacedLines.push(`${theme.id} (${theme.group}) adegan ${scene.index} [${scene.icon}] kata kunci lebih cocok di adegan ${otherIdx + 1}: ${theme.scenes[otherIdx].text}`);
      }
    }
  }
  console.log(`icon-audit: ${themes.length} tema, ${totalScenes} adegan, tidak cocok: ${unmatched}, salah tempat: ${misplaced} (lang ${lang})`);
  for (const line of badLines) console.log('  - ' + line);
  for (const line of misplacedLines) console.log('  ! ' + line);
  const b27 = themes.find((t) => t.id === 'bank-27');
  if (b27) {
    console.log(`bank-27: ${b27.title}`);
    for (const scene of b27.scenes) {
      console.log(`  ${scene.index}. [${scene.icon}] ${scene.matched ? 'cocok' : 'TIDAK'} — ${scene.text}`);
    }
  }

  const widgetSummary = {};
  for (const wlang of ['id', 'en']) {
    const wed = await send('Runtime.evaluate', {
      expression: `JSON.stringify(window.__debugWidgetAudit(${JSON.stringify(wlang)}))`,
      returnByValue: true,
    }, sessionId);
    const wraw = wed.result ? wed.result.value : null;
    const rows = wraw ? JSON.parse(wraw) : [];
    widgetSummary[wlang] = {
      total: rows.length,
      ok: rows.filter((r) => r.ok).length,
      failures: rows.filter((r) => !r.ok),
    };
  }
  console.log(`widget-audit: ${widgetSummary.id.ok}/${widgetSummary.id.total} (id), ${widgetSummary.en.ok}/${widgetSummary.en.total} (en)`);
  for (const wlang of ['id', 'en']) {
    for (const fail of widgetSummary[wlang].failures) {
      console.log(`  - widget ${wlang} ${fail.id} (${fail.category} -> ${fail.widgetCat}, harus ${fail.expectedCat}): ${fail.badKeys.join(', ')}`);
    }
    if (widgetSummary[wlang].total === 0 || widgetSummary[wlang].ok !== widgetSummary[wlang].total) exitCode = 3;
  }
} catch (error) {
  console.error('icon-audit: GAGAL —', error.message);
  exitCode = 2;
} finally {
  clearTimeout(hardTimer);
  try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
  await sleep(80);
  try { fs.rmSync(profileDir, {recursive: true, force: true}); } catch { /* best effort */ }
  server.close();
  process.exitCode = exitCode;
}
