// Audit UI layar awal: jumlah kontrol terlihat dan kelengkapan id DOM.
//
//   node scripts/ui-audit.mjs                    # audit build sekarang
//   node scripts/ui-audit.mjs --write-baseline scripts/ui-audit-baseline.json
//   node scripts/ui-audit.mjs --json out.json --shots /tmp/ui-shot
//
// Chrome headless via CDP pipe, sama seperti scripts/smoke-test.mjs.
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const args = process.argv.slice(2);
const argValue = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 ? path.resolve(args[i + 1] || '') : null;
};
const jsonOut = argValue('--json');
const baselineWrite = argValue('--write-baseline');
const shotsDir = argValue('--shots');
const baselinePath = argValue('--baseline') || path.join(root, 'scripts', 'ui-audit-baseline.json');

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('ui-audit: dist/index.html tidak ada. Jalankan npm run build dulu.');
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
  console.error('ui-audit: browser tidak ditemukan. Set CHROME_BIN ke path Chrome/Chromium.');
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

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reels-ui-audit-'));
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

const VIEWPORTS = [
  {id: '390x844', width: 390, height: 844, mobile: true},
  {id: '1280x800', width: 1280, height: 800, mobile: false},
];

const measureExpression = `(() => {
  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
      if (n.hidden) return false;
    }
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const selector = 'button, select, input, textarea, summary, a[href], [role="button"]';
  const controls = [...document.querySelectorAll(selector)].filter((el) => !el.disabled && isVisible(el));
  const rectOf = (id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {top: Math.round(r.top), bottom: Math.round(r.bottom), visible: isVisible(el)};
  };
  const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
  const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  const foldState = (id) => {
    const el = document.getElementById(id);
    return el ? !!el.open : null;
  };
  return JSON.stringify({
    width: innerWidth,
    height: innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    visibleControls: controls.length,
    controls: controls.map((el) => el.id || el.getAttribute('data-surprise-chip') || el.getAttribute('data-lang-btn') || el.tagName.toLowerCase()),
    ids,
    duplicateIds: dupes,
    sceneInputs: document.querySelectorAll('[data-scene-input]').length,
    folds: {
      dailyTextFold: foldState('dailyTextFold'),
      dailyMoreOptions: foldState('dailyMoreOptions'),
      shariaQcAccordion: foldState('shariaQcAccordion')
    },
    surprise: rectOf('surpriseThemeBtn'),
    download: rectOf('exportVideoBtn')
  });
})()`;

let exitCode = 0;
const hardTimer = setTimeout(() => {
  console.error('ui-audit: waktu habis');
  exitCode = 1;
  try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
}, 120000);

try {
  const created = await send('Target.createTarget', {url: 'about:blank'});
  const attached = await send('Target.attachToTarget', {targetId: created.targetId, flatten: true});
  const sessionId = attached.sessionId;
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "try { navigator.serviceWorker.register = function () { return Promise.resolve(null); }; navigator.serviceWorker.addEventListener = function () {}; } catch (e) {}",
  }, sessionId);
  await send('Emulation.setDeviceMetricsOverride', {
    width: VIEWPORTS[0].width,
    height: VIEWPORTS[0].height,
    deviceScaleFactor: 2,
    mobile: VIEWPORTS[0].mobile,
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
  if (!ready) throw new Error('aplikasi tidak siap');
  await sleep(1200);

  const results = {};
  for (const vp of VIEWPORTS) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: vp.mobile ? 2 : 1,
      mobile: vp.mobile,
    }, sessionId);
    await sleep(500);
    await send('Runtime.evaluate', {expression: 'window.scrollTo(0, 0)', returnByValue: true}, sessionId);
    await sleep(200);
    const evaluated = await send('Runtime.evaluate', {
      expression: measureExpression,
      returnByValue: true,
    }, sessionId);
    const raw = evaluated.result ? evaluated.result.value : null;
    if (!raw) throw new Error('tidak ada hasil ukur ' + vp.id);
    results[vp.id] = JSON.parse(raw);
    if (shotsDir) {
      fs.mkdirSync(shotsDir, {recursive: true});
      const shot = await send('Page.captureScreenshot', {format: 'png'}, sessionId);
      fs.writeFileSync(path.join(shotsDir, `ui-${vp.id}.png`), Buffer.from(shot.data, 'base64'));
    }
  }

  const allIds = new Set();
  Object.values(results).forEach((r) => r.ids.forEach((id) => allIds.add(id)));
  const ids = [...allIds].sort();

  if (baselineWrite) {
    const baseline = {
      note: 'Snapshot layar awal sebelum restrukturisasi PUTARAN 7.',
      viewports: Object.fromEntries(Object.entries(results).map(([k, v]) => [k, {
        visibleControls: v.visibleControls,
        scrollHeight: v.scrollHeight,
        surpriseVisible: !!(v.surprise && v.surprise.visible),
        downloadVisible: !!(v.download && v.download.visible),
      }])),
      ids,
    };
    fs.mkdirSync(path.dirname(baselineWrite), {recursive: true});
    fs.writeFileSync(baselineWrite, JSON.stringify(baseline, null, 2) + '\n');
    console.log(`ui-audit: baseline ditulis ke ${baselineWrite}`);
    for (const vp of VIEWPORTS) {
      console.log(`  ${vp.id}: kontrol terlihat ${results[vp.id].visibleControls}, surprise=${!!(results[vp.id].surprise && results[vp.id].surprise.visible)}, unduh=${!!(results[vp.id].download && results[vp.id].download.visible)}, id=${results[vp.id].ids.length}`);
    }
    if (jsonOut) {
      fs.writeFileSync(jsonOut, JSON.stringify({baseline: true, results}, null, 2) + '\n');
    }
  } else {
    const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : null;
    const missing = baseline ? baseline.ids.filter((id) => !allIds.has(id)) : [];
    const summary = {};
    for (const vp of VIEWPORTS) {
      const cur = results[vp.id];
      const base = baseline && baseline.viewports ? baseline.viewports[vp.id] : null;
      summary[vp.id] = {
        before: base ? base.visibleControls : null,
        after: cur.visibleControls,
        surpriseVisible: !!(cur.surprise && cur.surprise.visible),
        downloadVisible: !!(cur.download && cur.download.visible),
        scrollHeight: cur.scrollHeight,
      };
    }
    for (const vp of VIEWPORTS) {
      const s = summary[vp.id];
      console.log(`ui-audit ${vp.id}: kontrol terlihat ${s.before == null ? '?' : s.before} -> ${s.after}; surprise=${s.surpriseVisible ? 'terlihat' : 'tersembunyi'}, unduh=${s.downloadVisible ? 'terlihat' : 'tersembunyi'}, tinggi=${s.scrollHeight}`);
    }
    const allDupes = [...new Set(Object.values(results).flatMap((r) => r.duplicateIds || []))];
    const sceneInputCounts = [...new Set(Object.values(results).map((r) => r.sceneInputs))];
    const folds = results['390x844'].folds;
    console.log(`ui-audit: id hilang ${missing.length}${missing.length ? ' — ' + missing.slice(0, 10).join(', ') : ''}; id ganda ${allDupes.length}${allDupes.length ? ' — ' + allDupes.join(', ') : ''}; input adegan ${sceneInputCounts.join('/')}`);
    console.log(`ui-audit: lipat default ubah-teks=${folds.dailyTextFold ? 'terbuka' : 'tertutup'}, opsi-lainnya=${folds.dailyMoreOptions ? 'terbuka' : 'tertutup'}, qc-syariat=${folds.shariaQcAccordion ? 'terbuka' : 'tertutup'}`);
    console.log(`ui-audit: baseline ${baseline ? baselinePath : '(tidak ada, hanya ukur)'}`);
    const mobile = summary['390x844'];
    if (missing.length) exitCode = 4;
    if (allDupes.length) exitCode = 7;
    if (sceneInputCounts.some((n) => n !== 6)) exitCode = 8;
    if (folds.dailyTextFold || folds.dailyMoreOptions || folds.shariaQcAccordion) exitCode = 9;
    if (mobile.after > 8) {
      console.error('ui-audit: kontrol terlihat di 390x844 melebihi 8 (' + mobile.after + ')');
      exitCode = 5;
    }
    if (!mobile.surpriseVisible || !mobile.downloadVisible) {
      console.error('ui-audit: tombol Surprise dan/atau Unduh belum terlihat tanpa scroll di 390x844');
      exitCode = 6;
    }
    if (jsonOut) {
      fs.writeFileSync(jsonOut, JSON.stringify({summary, missing, results}, null, 2) + '\n');
    }
  }
} catch (error) {
  console.error('ui-audit: GAGAL —', error.message);
  exitCode = 2;
} finally {
  clearTimeout(hardTimer);
  try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
  await sleep(80);
  try { fs.rmSync(profileDir, {recursive: true, force: true}); } catch { /* best effort */ }
  server.close();
  process.exitCode = exitCode;
}
