// Smoke test WebKit (emulasi iPhone 13/14: 390x844, DPR 3).
// Jalankan: npm run build && npm run webkit-smoke
// Opsional: node scripts/webkit-smoke.mjs --json hasil.json
//
// Yang diuji:
//  - 10x klik Surprise Me! berturut-turut (tiap klik < 1 detik)
//  - pratinjau diputar 3 detik
//  - tidak ada crash, hang, pageerror, atau console error
//  - total piksel kanvas aktif tidak tumbuh terus antar klik
//  - jumlah AudioContext yang dibuat tetap (maksimal 1)
import { webkit } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const jsonArgIdx = process.argv.indexOf('--json');
const jsonOut = jsonArgIdx !== -1 ? process.argv[jsonArgIdx + 1] : '';

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('webkit-smoke: dist/index.html tidak ada. Jalankan npm run build dulu.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2'
};

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/') rel = '/index.html';
    const file = path.resolve(dist, '.' + rel);
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(500);
    res.end('error');
  }
});

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];
const notes = [];
let browser = null;

async function main() {
  const port = await listen(server);
  const baseUrl = `http://127.0.0.1:${port}/`;

  // Di WebKitGTK headless butuh EGL; kalau DISPLAY tersedia dan WEBKIT_HEADLESS=0
  // (atau WEBKIT_HEADLESS bukan '1'), pakai mode jendela. Default tetap headless.
  const headless = process.env.WEBKIT_HEADLESS === '0' ? false : true;
  browser = await webkit.launch({ headless });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
  });

  // Matikan service worker agar tidak ada reload di tengah pengujian.
  await context.addInitScript(() => {
    try {
      if (navigator.serviceWorker) {
        navigator.serviceWorker.register = function () { return Promise.resolve(null); };
        navigator.serviceWorker.addEventListener = function () {};
      }
    } catch (_) {}

    window.__audioCtxCreated = 0;
    window.__offlineAudioCtxCreated = 0;
    const OrigAC = window.AudioContext || window.webkitAudioContext;
    if (OrigAC) {
      class TrackedAC extends OrigAC {
        constructor(...args) {
          super(...args);
          window.__lastAudioCtx = this;
          window.__audioCtxCreated += 1;
        }
      }
      window.AudioContext = TrackedAC;
      window.webkitAudioContext = TrackedAC;
    }
    const OrigOffline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (OrigOffline) {
      class TrackedOffline extends OrigOffline {
        constructor(...args) {
          super(...args);
          window.__offlineAudioCtxCreated += 1;
        }
      }
      window.OfflineAudioContext = TrackedOffline;
      window.webkitOfflineAudioContext = TrackedOffline;
    }
    window.__canvases = [];
    const origCreate = document.createElement.bind(document);
    document.createElement = function (tag, opts) {
      const el = origCreate(tag, opts);
      if (String(tag).toLowerCase() === 'canvas') window.__canvases.push(el);
      return el;
    };
  });

  // Cegah panggilan jaringan eksternal (analytics) mengotori console WebKit.
  const baseHttps = `https://127.0.0.1:${port}/`;
  await context.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(baseUrl) || url.startsWith('http://127.0.0.1:')) return route.continue();
    // CSP upgrade-insecure-requests membuat WebKit menaikkan aset loopback ke https.
    // Layani dari dist/ dengan MIME yang benar agar tes tetap menguji build lokal.
    if (url.startsWith(baseHttps)) {
      try {
        const pathname = decodeURIComponent(new URL(url).pathname);
        const rel = pathname === '/' ? '/index.html' : pathname;
        const file = path.resolve(dist, '.' + rel);
        if (file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          return route.fulfill({
            status: 200,
            contentType: MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
            body: fs.readFileSync(file)
          });
        }
      } catch (_) {}
      return route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' });
    }
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* blocked in test */' });
  });

  const page = await context.newPage();
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // Script analitik pihak ketiga diblokir di tes ini; error SRI-nya bukan
    // bagian dari aplikasi.
    if (/gc\.zgo\.at|integrity metadata|Failed to load resource/i.test(text)) return;
    errors.push('console: ' + text.slice(0, 300));
  });
  page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 400)));
  page.on('crash', () => errors.push('PAGE CRASH'));

  await page.goto(baseUrl, { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('#surpriseThemeBtn', { state: 'visible', timeout: 15000 });
  await page.waitForTimeout(800);

  const metrics = () => page.evaluate(() => {
    const dom = Array.from(document.querySelectorAll('canvas'));
    const active = window.__canvases.filter(c => c.width > 0 && c.height > 0);
    return {
      domCanvases: dom.length,
      domCanvasPx: dom.reduce((s, c) => s + c.width * c.height, 0),
      activeCanvases: active.length,
      activeCanvasPx: active.reduce((s, c) => s + c.width * c.height, 0),
      createdCanvases: window.__canvases.length,
      audioCtxCreated: window.__audioCtxCreated,
      offlineAudioCtxCreated: window.__offlineAudioCtxCreated,
      clock: (document.getElementById('clockDisplay') || {}).textContent || ''
    };
  });

  const before = await metrics();
  const clickMs = [];
  const perClick = [];
  const waitEnabled = async () => {
    await page.waitForFunction(() => {
      const b = document.getElementById('surpriseThemeBtn');
      return !!b && !b.disabled;
    }, null, { timeout: 8000 });
  };
  for (let i = 1; i <= 10; i++) {
    try {
      await waitEnabled();
    } catch (_) {
      errors.push(`klik ${i}: tombol Surprise tetap disabled`);
      break;
    }
    const dt = await page.evaluate(() => {
      const b = document.getElementById('surpriseThemeBtn');
      const t0 = performance.now();
      b.click();
      return Math.round(performance.now() - t0);
    });
    clickMs.push(dt);
    if (dt >= 1000) errors.push(`klik ${i}: ${dt} ms (>= 1000 ms)`);
    try {
      await waitEnabled();
    } catch (_) {
      errors.push(`klik ${i}: Surprise hang setelah klik`);
      break;
    }
    const m = await metrics();
    perClick.push({ i, ms: dt, ...m });
  }

  const afterClicks = await metrics();
  // Kanvas aktif tidak boleh naik terus. Baseline diambil setelah klik pertama
  // supaya satu kanvas sekali-jalan saat inisialisasi tidak dianggap bocor.
  const baselinePx = perClick.length ? perClick[0].activeCanvasPx : before.activeCanvasPx;
  if (afterClicks.activeCanvasPx > baselinePx * 1.1 + 65536) {
    errors.push(`kanvas aktif naik: ${baselinePx} px -> ${afterClicks.activeCanvasPx} px`);
  }
  if (afterClicks.audioCtxCreated > 1) {
    errors.push(`AudioContext dibuat ${afterClicks.audioCtxCreated} kali (harus 1)`);
  }
  if (afterClicks.offlineAudioCtxCreated > 1) {
    errors.push(`OfflineAudioContext dibuat ${afterClicks.offlineAudioCtxCreated} kali`);
  }

  // Putar pratinjau 3 detik. Pastikan selalu diawali klik "Putar" (bila
  // pratinjau sedang berjalan, jeda dulu baru putar lagi) supaya cek
  // AudioContext.state dan audioSession.type diuji pada gesture nyata.
  try {
    const label = await page.evaluate(() => (document.getElementById('stagePlayLabel') || {}).textContent || '');
    if (!/^(Putar|Play)$/i.test(label.trim())) {
      await page.evaluate(() => document.getElementById('replayBtn').click());
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => document.getElementById('replayBtn').click());
    await page.waitForTimeout(450);
  } catch (e) {
    errors.push('klik Putar gagal: ' + String(e && e.message ? e.message : e).slice(0, 200));
  }
  const audioState = await page.evaluate(() => {
    const ctx = window.__lastAudioCtx || null;
    const ses = (typeof navigator !== 'undefined' && navigator.audioSession) ? navigator.audioSession : null;
    return { state: ctx ? ctx.state : 'none', hasAudioSession: !!ses, audioSession: ses ? ses.type : null };
  });
  if (audioState.state !== 'running') {
    errors.push(`AudioContext.state setelah Putar: ${audioState.state} (harus running)`);
  }
  if (audioState.hasAudioSession && audioState.audioSession !== 'playback') {
    errors.push(`audioSession.type setelah Putar: ${audioState.audioSession} (harus playback)`);
  }
  const clockBefore = await page.evaluate(() => (document.getElementById('clockDisplay') || {}).textContent || '');
  await page.waitForTimeout(3200);
  const clockAfter = await page.evaluate(() => (document.getElementById('clockDisplay') || {}).textContent || '');
  if (clockBefore && clockAfter && clockBefore === clockAfter) {
    errors.push(`pratinjau tidak berjalan: clock tetap ${clockBefore}`);
  }
  await page.waitForTimeout(50);
  const finalMetrics = await metrics();

  if (errors.length) {
    console.error('webkit-smoke: GAGAL');
    for (const e of errors) console.error('  - ' + e);
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ ok: false, errors, perClick, finalMetrics }, null, 2));
    process.exitCode = 1;
    return;
  }

  const result = {
    ok: true,
    viewport: '390x844',
    dpr: 3,
    clicks: clickMs.length,
    maxClickMs: Math.max(...clickMs),
    minClickMs: Math.min(...clickMs),
    canvasPxBefore: baselinePx,
    canvasPxAfter: finalMetrics.activeCanvasPx,
    audioCtxCreated: finalMetrics.audioCtxCreated,
    offlineAudioCtxCreated: finalMetrics.offlineAudioCtxCreated,
    clockBefore,
    clockAfter,
    audioState,
    perClick
  };
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(result, null, 2));
  console.log(`webkit-smoke: OK (iPhone 390x844 DPR3, ${clickMs.length}x Surprise, maks ${result.maxClickMs} ms, kanvas ${baselinePx} -> ${finalMetrics.activeCanvasPx} px, AudioContext ${finalMetrics.audioCtxCreated} (state ${audioState.state}${audioState.hasAudioSession ? ', audioSession ' + audioState.audioSession : ', audioSession n/a'}), pratinjau ${clockBefore || '?'} -> ${clockAfter || '?'})`);
}

try {
  await main();
} catch (error) {
  console.error('webkit-smoke: GAGAL —', error && error.message ? error.message : error);
  process.exitCode = 1;
} finally {
  try { if (browser) await browser.close(); } catch (_) {}
  try { server.close(); } catch (_) {}
}
