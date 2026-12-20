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
function makeWav(seconds, sampleRate = 8000) {
  const samples = Math.round(seconds * sampleRate);
  const dataBytes = samples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  return buf;
}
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

    // Simulasi iOS untuk jalur rekam VO: WebKitGTK tidak punya audioSession /
    // MediaRecorder, jadi pasang objek palsu. getUserMedia meniru Safari yang
    // menolak bila audioSession masih 'playback'.
    window.__audioSessionLog = [];
    let sessionType = 'playback';
    const fakeSession = {};
    Object.defineProperty(fakeSession, 'type', {
      get() { return sessionType; },
      set(v) { window.__audioSessionLog.push(String(v)); sessionType = String(v); }
    });
    try {
      Object.defineProperty(navigator, 'audioSession', { get() { return fakeSession; }, configurable: true });
    } catch (_) {}
    window.__voGumCalls = [];
    window.__voTrackStops = 0;
    const fakeGum = function () {
      window.__voGumCalls.push(navigator.audioSession.type);
      if (window.__voGumFailNext) {
        window.__voGumFailNext = false;
        return Promise.reject(new DOMException('No microphone', 'NotFoundError'));
      }
      if (navigator.audioSession.type !== 'play-and-record') {
        return Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
      }
      return Promise.resolve({
        getTracks() {
          return [{ stop() { window.__voTrackStops = (window.__voTrackStops || 0) + 1; } }];
        }
      });
    };
    try {
      Object.defineProperty(navigator, 'mediaDevices', { get() { return { getUserMedia: fakeGum }; }, configurable: true });
    } catch (_) {}
    const makeTestWav = function (seconds) {
      const sr = 8000;
      const n = Math.floor(seconds * sr);
      const buf = new ArrayBuffer(44 + n * 2);
      const v = new DataView(buf);
      const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      str(36, 'data'); v.setUint32(40, n * 2, true);
      return buf;
    };
    window.__voRecMime = '';
    function FakeMediaRecorder(stream, opts) {
      this.state = 'inactive';
      this.mimeType = (opts && opts.mimeType) || 'audio/mp4';
      window.__voRecMime = this.mimeType;
    }
    FakeMediaRecorder.isTypeSupported = function (m) { return m === 'audio/mp4' || m === 'audio/webm'; };
    FakeMediaRecorder.prototype.start = function () { this.state = 'recording'; };
    FakeMediaRecorder.prototype.stop = function () {
      this.state = 'inactive';
      if (this.ondataavailable) this.ondataavailable({ data: new Blob([makeTestWav(2)], { type: this.mimeType }) });
      if (this.onstop) this.onstop();
    };
    window.MediaRecorder = FakeMediaRecorder;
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

  await page.goto(baseUrl + '?audiodebug=1', { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('#surpriseThemeBtn', { state: 'visible', timeout: 15000 });
  await page.waitForTimeout(800);

  // Arah panah semua blok lipat: tertutup = none, terbuka = rotate 180,
  // ditutup lagi = none. #voiceOverCard bersarang di #dailyMoreOptions, jadi
  // induknya harus terbuka saat diukur (bug lama: rule keturunan ikut memutar
  // chevron anak yang tertutup).
  const FOLD_ROT = 'matrix(-1, 0, 0, -1, 0, 0)';
  let foldSummary = 'lipat: tidak diuji';
  try {
    const folds = await page.evaluate(async () => {
      const ROT = 'matrix(-1, 0, 0, -1, 0, 0)';
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const svgOf = el => el.querySelector(':scope > summary svg');
      const tf = el => { const svg = svgOf(el); return svg ? getComputedStyle(svg).transform : 'no-svg'; };
      const waitFor = async (el, expected) => {
        for (let i = 0; i < 80; i++) {
          if (tf(el) === expected) return expected;
          await sleep(50);
        }
        return tf(el);
      };
      const cycleDaily = async el => {
        const ancestors = [];
        let p = el.parentElement;
        while (p) {
          if (p.matches && p.matches('details.daily-fold')) ancestors.push(p);
          p = p.parentElement;
        }
        const prevAncestors = ancestors.map(a => a.open);
        ancestors.forEach(a => { a.open = true; });
        await sleep(50);
        const prev = el.open;
        el.open = false; const closed = await waitFor(el, 'none');
        el.open = true; const opened = await waitFor(el, ROT);
        el.open = false; const closedAgain = await waitFor(el, 'none');
        el.open = prev;
        ancestors.forEach((a, i) => { a.open = prevAncestors[i]; });
        return { closed, opened, closedAgain };
      };
      const daily = [];
      for (const el of document.querySelectorAll('details.daily-fold')) {
        daily.push({ id: el.id || '(tanpa id)', ...(await cycleDaily(el)) });
      }
      document.querySelectorAll('details.daily-fold').forEach(el => { el.open = false; });

      const openBtn = document.getElementById('openAdvancedBtn');
      if (openBtn) openBtn.click();
      await sleep(300);
      const inspector = [];
      for (const el of document.querySelectorAll('details.inspector-accordion')) {
        const panel = el.closest('.inspector-tab-panel');
        const key = panel ? panel.getAttribute('data-inspector-panel') : null;
        if (key) {
          const tab = document.querySelector('[data-inspector-tab="' + key + '"]');
          if (tab) { tab.click(); await sleep(150); }
        }
        const label = (el.querySelector('.inspector-accordion-title') || {}).textContent || '';
        const prev = el.open;
        el.open = false; const closed = await waitFor(el, 'none');
        el.open = true; const opened = await waitFor(el, ROT);
        el.open = false; const closedAgain = await waitFor(el, 'none');
        el.open = prev;
        inspector.push({ label: label.trim(), closed, opened, closedAgain });
      }
      const closeBtn = document.getElementById('closeAdvancedBtn');
      if (closeBtn) closeBtn.click();
      await sleep(200);
      const sheet = document.getElementById('advancedStudioSheet');
      const column = document.getElementById('inspectorColumn');
      return {
        daily,
        inspector,
        dailyAllClosed: Array.from(document.querySelectorAll('details.daily-fold')).every(el => !el.open),
        advancedClosed: !column || !column.classList.contains('is-advanced-open')
      };
    });
    if (folds.daily.length < 3) errors.push(`blok daily-fold ditemukan: ${folds.daily.length} (harus 3)`);
    if (folds.inspector.length < 4) errors.push(`blok inspector-accordion ditemukan: ${folds.inspector.length} (harus 4)`);
    for (const f of folds.daily) {
      for (const [key, label, want] of [['closed', 'tertutup', 'none'], ['opened', 'terbuka', FOLD_ROT], ['closedAgain', 'ditutup lagi', 'none']]) {
        if (f[key] !== want) errors.push(`lipat #${f.id} ${label}: ${f[key]} (harus ${want})`);
      }
    }
    folds.inspector.forEach((f, i) => {
      const name = f.label || ('#' + (i + 1));
      for (const [key, label, want] of [['closed', 'tertutup', 'none'], ['opened', 'terbuka', FOLD_ROT], ['closedAgain', 'ditutup lagi', 'none']]) {
        if (f[key] !== want) errors.push(`inspector[${name}] ${label}: ${f[key]} (harus ${want})`);
      }
    });
    if (!folds.dailyAllClosed) errors.push('daily-fold tidak kembali tertutup setelah uji');
    if (!folds.advancedClosed) errors.push('Atur Lanjutan tidak tertutup setelah uji lipat');
    if (!errors.length) foldSummary = `lipat: ${folds.daily.length} daily-fold + ${folds.inspector.length} inspector-accordion OK`;
  } catch (e) {
    errors.push('uji lipat gagal: ' + String(e && e.message ? e.message : e).slice(0, 300));
  }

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

  // Uji jalur rekam VO dengan mikrofon palsu (Safari-like gate).
  let micSummary = 'rekam VO: tidak diuji';
  try {
    await page.setInputFiles('#narrationFileInput', {
      name: 'uji-upload.wav',
      mimeType: 'audio/wav',
      buffer: makeWav(1)
    });
    await page.waitForFunction(() => {
      const n = document.getElementById('narrationStatusName');
      return !!n && n.textContent.startsWith('uji-upload.wav');
    }, null, { timeout: 15000 });
    await page.evaluate(() => {
      document.getElementById('dailyMoreOptions').open = true;
      document.getElementById('voiceOverCard').open = true;
    });
    // Voice note per slide: tahan tombol rekam slide 1 (pointerdown → pointerup).
    await page.evaluate(() => {
      const btn = document.querySelector('#voSlideList .vo-hold-btn[data-vo-hold="0"]');
      btn.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 1, pointerType: 'touch'}));
    });
    await page.waitForFunction(() => {
      const s = document.getElementById('voRecordStatus');
      return !!s && s.classList.contains('is-recording');
    }, null, { timeout: 8000 });
    const recordingSession = await page.evaluate(() => ({
      type: navigator.audioSession ? navigator.audioSession.type : null,
      gumCalls: window.__voGumCalls.slice(),
      status: (document.getElementById('voRecordStatus') || {}).textContent || ''
    }));
    if (recordingSession.type !== 'play-and-record') {
      errors.push(`audioSession saat merekam: ${recordingSession.type} (harus play-and-record)`);
    }
    if (recordingSession.gumCalls[0] !== 'play-and-record') {
      errors.push(`getUserMedia dipanggil saat audioSession: ${recordingSession.gumCalls[0]} (harus play-and-record)`);
    }
    // Tahan > 0,4 dtk supaya bukan dianggap tap singkat.
    await page.waitForTimeout(800);
    // Lepas jari DI LUAR tombol: pointerup dikirim ke window.
    await page.evaluate(() => {
      window.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 1, pointerType: 'touch'}));
    });
    await page.waitForFunction(() => {
      const s = document.getElementById('voRecordStatus');
      const n = document.getElementById('narrationStatusName');
      return !!s && s.classList.contains('is-ready') && !!n && n.textContent.startsWith('1 slide terekam');
    }, null, { timeout: 15000 });
    await page.waitForTimeout(500);
    const recorded = await page.evaluate(() => ({
      type: navigator.audioSession ? navigator.audioSession.type : null,
      recMime: window.__voRecMime,
      name: (document.getElementById('narrationStatusName') || {}).textContent || '',
      status: (document.getElementById('voRecordStatus') || {}).textContent || '',
      replayHidden: !!(document.getElementById('voReplayBtn') || {}).hidden,
      clipRowHidden: !!document.querySelector('#voSlideList .vo-slide-item[data-vo-slide="0"] .vo-clip-row').hidden,
      clipDur: (document.querySelector('#voSlideList .vo-slide-item[data-vo-slide="0"] .vo-clip-dur') || {}).textContent || '',
      trackStops: window.__voTrackStops || 0,
      recording: !!(document.getElementById('voRecordStatus') || {}).classList && document.getElementById('voRecordStatus').classList.contains('is-recording'),
      debug: (document.getElementById('audioDebugBox') || {}).textContent || ''
    }));
    if (recorded.type !== 'playback') errors.push(`audioSession setelah rekam: ${recorded.type} (harus playback)`);
    if (recorded.recMime !== 'audio/mp4') errors.push(`mime rekaman: ${recorded.recMime} (harus audio/mp4)`);
    if (recorded.name.indexOf('uji-upload.wav') !== -1) errors.push('VO unggahan masih terpakai setelah rekaman slide');
    if (!recorded.status.includes('tersimpan')) errors.push(`status setelah rekam: ${recorded.status}`);
    if (!recorded.replayHidden) errors.push('tombol Dengar unggahan tidak tersembunyi saat hanya ada klip slide');
    if (recorded.clipRowHidden) errors.push('baris Putar/Hapus klip slide tidak tampil setelah rekam');
    if (!/\d/.test(recorded.clipDur)) errors.push(`indikator durasi klip kosong: "${recorded.clipDur}"`);
    if (recorded.recording) errors.push('rekaman masih jalan setelah pointerup di window');
    if (!(recorded.trackStops >= 1)) errors.push('track mikrofon tidak di-stop setelah pointerup di window');
    if (!recorded.debug.includes('audioSession.type: playback')) errors.push('debug box tidak menampilkan audioSession.type playback');
    if (!recorded.debug.includes('mic permission:')) errors.push('debug box tidak menampilkan mic permission');
    await page.evaluate(() => {
      const btn = document.querySelector('#voSlideList .vo-clip-btn[data-vo-play="0"]');
      btn.click();
    });
    await page.waitForTimeout(600);
    const afterReplay = await page.evaluate(() => ({
      type: navigator.audioSession ? navigator.audioSession.type : null,
      debug: (document.getElementById('audioDebugBox') || {}).textContent || ''
    }));
    if (afterReplay.type !== 'playback') errors.push(`audioSession setelah pratinjau: ${afterReplay.type}`);
    if (!afterReplay.debug.includes('VO: ya')) errors.push('pratinjau klip slide tidak berbunyi setelah rekaman (debug VO: tidak)');
    await page.evaluate(() => {
      const btn = document.querySelector('#voSlideList .vo-clip-btn[data-vo-play="0"]');
      btn.click();
    });
    await page.waitForTimeout(100);

    // Jalur gagal: getUserMedia ditolak -> audioSession kembali playback,
    // klip slide lama tetap utuh.
    await page.evaluate(() => {
      window.__voGumFailNext = true;
      const btn = document.querySelector('#voSlideList .vo-hold-btn[data-vo-hold="1"]');
      btn.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 2, pointerType: 'touch'}));
      btn.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 2, pointerType: 'touch'}));
    });
    await page.waitForFunction(() => {
      const s = document.getElementById('voRecordStatus');
      return !!s && s.textContent.includes('Mikrofon tidak ditemukan');
    }, null, { timeout: 8000 });
    const failed = await page.evaluate(() => ({
      type: navigator.audioSession ? navigator.audioSession.type : null,
      name: (document.getElementById('narrationStatusName') || {}).textContent || ''
    }));
    if (failed.type !== 'playback') errors.push(`audioSession setelah getUserMedia gagal: ${failed.type}`);
    if (!failed.name.startsWith('1 slide terekam')) errors.push(`klip slide hilang setelah getUserMedia gagal: "${failed.name}"`);
    // Tap singkat (< 0,4 dtk) dianggap salah sentuh: tidak boleh menyimpan klip.
    await page.evaluate(() => {
      const btn = document.querySelector('#voSlideList .vo-hold-btn[data-vo-hold="2"]');
      btn.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 3, pointerType: 'touch'}));
    });
    await page.waitForFunction(() => {
      const s = document.getElementById('voRecordStatus');
      return !!s && s.classList.contains('is-recording');
    }, null, { timeout: 8000 });
    await page.evaluate(() => {
      window.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 3, pointerType: 'touch'}));
    });
    await page.waitForFunction(() => {
      const s = document.getElementById('voRecordStatus');
      return !!s && s.textContent.includes('Tahan tombol lebih lama');
    }, null, { timeout: 8000 });
    const shortTap = await page.evaluate(() => ({
      status: (document.getElementById('voRecordStatus') || {}).textContent || '',
      clipRowHidden: !!document.querySelector('#voSlideList .vo-slide-item[data-vo-slide="2"] .vo-clip-row').hidden,
      badge: (document.getElementById('voStateBadge') || {}).textContent || ''
    }));
    if (!shortTap.clipRowHidden) errors.push('tap singkat menyimpan klip');
    if (!/^1\/6/.test(shortTap.badge)) errors.push(`klip bertambah setelah tap singkat: "${shortTap.badge}"`);
    micSummary = 'rekam VO per slide: stop via pointerup window, track.stop, tap singkat ditolak';
  } catch (e) {
    errors.push('uji rekam VO gagal: ' + String(e && e.message ? e.message : e).slice(0, 300));
  }

  const finalMetrics = await metrics();
  if (finalMetrics.audioCtxCreated > 1) {
    errors.push(`AudioContext dibuat ${finalMetrics.audioCtxCreated} kali setelah uji rekam (harus 1)`);
  }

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
    mic: micSummary,
    folds: foldSummary,
    perClick
  };
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(result, null, 2));
  console.log(`webkit-smoke: OK (iPhone 390x844 DPR3, ${clickMs.length}x Surprise, maks ${result.maxClickMs} ms, kanvas ${baselinePx} -> ${finalMetrics.activeCanvasPx} px, AudioContext ${finalMetrics.audioCtxCreated} (state ${audioState.state}${audioState.hasAudioSession ? ', audioSession ' + audioState.audioSession : ', audioSession n/a'}), pratinjau ${clockBefore || '?'} -> ${clockAfter || '?'}, ${micSummary}, ${foldSummary})`);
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
