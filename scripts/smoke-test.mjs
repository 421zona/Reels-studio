// Smoke test runtime against the built dist/ in a headless browser.
// Complements scripts/verify-build.mjs, which only checks static artifacts.
//
// Semua pemeriksaan berjalan lewat satu sesi CDP di atas pipe
// (--remote-debugging-pipe), bukan --dump-dom + --virtual-time-budget:
// halaman ini punya loop animasi, jadi dump-dom di VPS kadang menggantung
// atau membuang DOM sebelum render selesai (flaky). Dengan CDP kita bisa
// menunggu halaman siap, membaca DOM, lalu memanggil hook ?debug=frame.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {findBrowser} from './find-browser.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const chrome = findBrowser();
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
const baseUrl = `http://127.0.0.1:${port}/`;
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
      const response = await fetch(baseUrl, {signal: AbortSignal.timeout(3000)});
      if (response.ok) return true;
    } catch {
      // server belum siap
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

// Satu frame ekspor per panggilan evaluate: render 1080x1920 lalu encode PNG
// butuh beberapa ratus ms; memanggil satu per satu membuat tiap jawaban pendek
// dan tidak terganggu batas waktu satu request.
function frameExpression(ms) {
  return `(() => {
    try {
      const u = window.__renderDebugFrame(${ms});
      return JSON.stringify({ok: true, len: (u && u.length) || 0});
    } catch (e) {
      return JSON.stringify({ok: false, error: String((e && (e.name + ': ' + e.message)) || e)});
    }
  })()`;
}

const TIMELINE_EXPRESSION = `JSON.stringify((() => {
  if (typeof window.__debugTimeline !== 'function') return {error: 'hook ?debug=frame tidak tersedia'};
  const tl = window.__debugTimeline();
  return {totalMs: tl.totalMs, scenes: tl.scenes || []};
})())`;

const DOM_PROBE_EXPRESSION = `JSON.stringify((() => {
  const openOf = (id) => { const el = document.getElementById(id); return el ? !!el.open : null; };
  const textOf = (sel) => ((document.querySelector(sel) || {}).textContent || '').trim();
  return {
    title: document.title,
    hasSelect: !!document.getElementById('dailyThemeSelect'),
    options: document.querySelectorAll('#dailyThemeSelect option').length,
    folds: {dailyTextFold: openOf('dailyTextFold'), dailyMoreOptions: openOf('dailyMoreOptions'), voiceOverCard: openOf('voiceOverCard')},
    quickHint: textOf('.daily-quick-hint'),
    surprise: textOf('#surpriseThemeBtn'),
    resultAdvanced: textOf('#resultOpenAdvancedBtn'),
    ticks: document.querySelectorAll('.stage-progress-tick').length
  };
})())`;

// Probe UX Voice Over: label dwibahasa, tombol "Tahan untuk Rekam" per
// slide, dan auto-pacing yang menghitung ulang saat teks slide berubah.
const VO_UX_PROBE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {langs: [], pacing: {}, cards: 0};
  for (const id of ['dailyMoreOptions', 'voiceOverCard', 'dailyTextFold']) {
    const d = document.getElementById(id);
    if (d) d.open = true;
  }
  await sleep(200);
  const readLabels = () => ({
    hold: ((document.querySelector('#voSlideList .vo-hold-btn') || {}).textContent || '').trim(),
    pace: ((document.getElementById('voPaceCheckBtn') || {}).textContent || '').trim(),
    note: ((document.querySelector('.vo-pace-note') || {}).textContent || '').trim(),
    cards: document.querySelectorAll('#voSlideList [data-vo-slide]').length,
    hint: ((document.querySelector('.daily-quick-hint') || {}).textContent || '').trim(),
    step: ((document.querySelector('#dailyTextFold .daily-fold-title') || {}).textContent || '').trim(),
    resultAdvanced: ((document.getElementById('resultOpenAdvancedBtn') || {}).textContent || '').trim()
  });
  out.cards = document.querySelectorAll('#voSlideList [data-vo-slide]').length;
  out.langs.push(Object.assign({code: 'id'}, readLabels()));
  const enBtn = document.getElementById('langBtnEn');
  if (enBtn) { enBtn.click(); await sleep(350); }
  out.langs.push(Object.assign({code: 'en'}, readLabels()));
  const idBtn = document.getElementById('langBtnId');
  if (idBtn) { idBtn.click(); await sleep(350); }
  const input = document.querySelector('[data-scene-input="0"]');
  out.pacing.before = ((document.querySelector('#voSlideList .vo-slide-dur') || {}).textContent || '').trim();
  if (input) {
    input.value = Array(26).fill('kata').join(' ');
    input.dispatchEvent(new Event('input', {bubbles: true}));
  }
  await sleep(700);
  out.pacing.after = ((document.querySelector('#voSlideList .vo-slide-dur') || {}).textContent || '').trim();
  out.pacing.sceneTime = ((document.querySelector('.scene-time') || {}).textContent || '').trim();
  out.pacing.hint = ((document.getElementById('durationHint') || {}).textContent || '').trim();
  return JSON.stringify(out);
})()`;

// Probe garis batas adegan: posisi harus mengikuti batas pacing nyata dan
// berubah saat teks slide (durasi) berubah.
const PACE_TICKS_PROBE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const read = () => Array.from(document.querySelectorAll('.stage-progress-tick')).map((t) => parseFloat(t.style.left));
  const out = {before: read()};
  const fold = document.getElementById('dailyTextFold');
  if (fold) fold.open = true;
  const input = document.querySelector('[data-scene-input="0"]');
  if (input) {
    input.value = Array(30).fill('kata').join(' ');
    input.dispatchEvent(new Event('input', {bubbles: true}));
  }
  await sleep(900);
  out.after = read();
  const st = window.__debugVoState();
  let acc = 0;
  out.expected = [];
  for (let i = 0; i < 5; i += 1) {
    acc += st.targets[i];
    out.expected.push(Math.round((acc / st.totalMs) * 10000) / 100);
  }
  out.totalMs = st.totalMs;
  return JSON.stringify(out);
})()`;

// Skrip init: matikan service worker (reload di tengah tes) + penghitung
// track.stop() mikrofon untuk memverifikasi rekaman benar-benar berhenti.
// Fase render memeriksa tampilan klasik; gambar naskah diuji tersendiri.
const INIT_SCRIPT = `try {
  if (!localStorage.getItem('mg_script_picture_v1')) localStorage.setItem('mg_script_picture_v1', 'off');
} catch (e) {}
try {
  navigator.serviceWorker.register = function () { return Promise.resolve(null); };
  navigator.serviceWorker.addEventListener = function () {};
} catch (e) {}
(function () {
  window.__voMicSpy = {gum: 0, stops: 0};
  try {
    var md = navigator.mediaDevices;
    if (md && typeof md.getUserMedia === 'function') {
      var orig = md.getUserMedia.bind(md);
      md.getUserMedia = function (c) {
        window.__voMicSpy.gum += 1;
        return orig(c).then(function (stream) {
          stream.getTracks().forEach(function (t) {
            var s = t.stop.bind(t);
            t.stop = function () { window.__voMicSpy.stops += 1; return s(); };
          });
          return stream;
        });
      };
    }
  } catch (e) {}
})();`;

// Probe tombol "Tahan untuk Rekam": pointerup DI LUAR tombol (window) harus
// menghentikan rekaman + track.stop(), dan tap singkat < 0,4 dtk ditolak.
const VO_HOLD_PROBE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {during: {}, afterWindowRelease: {}, shortTap: {}};
  const btnAt = (i) => document.querySelector('#voSlideList .vo-hold-btn[data-vo-hold="' + i + '"]');
  const state = () => window.__debugVoState();
  for (const id of ['dailyMoreOptions', 'voiceOverCard']) { const d = document.getElementById(id); if (d) d.open = true; }
  await sleep(200);
  const holdBtn = btnAt(1);
  if (!holdBtn) { out.error = 'tombol slide 2 tidak ada'; return JSON.stringify(out); }
  holdBtn.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 21, pointerType: 'touch', isPrimary: true}));
  for (let i = 0; i < 40 && !state().recording; i += 1) await sleep(100);
  out.during = {recording: state().recording, stops: window.__voMicSpy.stops, label: holdBtn.textContent};
  await sleep(1200);
  window.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 21, pointerType: 'touch', isPrimary: true}));
  for (let i = 0; i < 100 && !state().clips[1]; i += 1) await sleep(100);
  out.afterWindowRelease = {
    recording: state().recording,
    clipSec: state().clips[1] ? state().clips[1].durationSec : 0,
    stops: window.__voMicSpy.stops,
    status: ((document.getElementById('voRecordStatus') || {}).textContent || '').trim()
  };
  const btn2 = btnAt(2);
  btn2.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 22, pointerType: 'touch', isPrimary: true}));
  for (let i = 0; i < 40 && !state().recording; i += 1) await sleep(50);
  window.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 22, pointerType: 'touch', isPrimary: true}));
  await sleep(900);
  out.shortTap = {
    recording: state().recording,
    clip: state().clips[2],
    status: ((document.getElementById('voRecordStatus') || {}).textContent || '').trim()
  };
  // Lepas tepat di tombol: event naik ke window juga (jalur stop ganda).
  const btn3 = btnAt(3);
  btn3.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 23, pointerType: 'touch', isPrimary: true}));
  for (let i = 0; i < 40 && !state().recording; i += 1) await sleep(100);
  await sleep(1100);
  btn3.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 23, pointerType: 'touch', isPrimary: true}));
  for (let i = 0; i < 100 && !state().clips[3]; i += 1) await sleep(100);
  out.buttonRelease = {
    recording: state().recording,
    clipSec: state().clips[3] ? state().clips[3].durationSec : 0,
    status: ((document.getElementById('voRecordStatus') || {}).textContent || '').trim()
  };
  return JSON.stringify(out);
})()`;

// Probe "Tulis naskah sendiri": kotak naskah bebas → 6 adegan, pesan jujur,
// kata terlarang ditolak tanpa mengubah teks lama, draf tersimpan lokal.
const OWN_SCRIPT_PROBE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {checks: {}, steps: {}};
  const setText = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); };
  const scenes = () => [...document.querySelectorAll('[data-scene-input]')].map((i) => i.value);
  const icons = () => [...document.querySelectorAll('[data-scene-icon-select]')].map((s) => s.value);
  const fb = () => ((document.getElementById('ownScriptFeedback') || {}).textContent || '').trim();
  try { localStorage.removeItem('mg_script_draft_v1'); } catch (e) {}
  const btn = document.getElementById('ownScriptBtn');
  const panel = document.getElementById('ownScriptPanel');
  if (!btn || !panel) { out.error = 'tombol/kotak naskah tidak ada'; return JSON.stringify(out); }
  out.checks.panelHiddenAtStart = panel.hidden;
  btn.click();
  await sleep(150);
  out.checks.panelOpenAfterClick = !panel.hidden;
  out.checks.ariaExpanded = btn.getAttribute('aria-expanded');
  const ta = document.getElementById('ownScriptInput');
  const label = document.querySelector('label[for="ownScriptInput"]');
  out.checks.textarea = {max: ta ? ta.getAttribute('maxlength') : null, label: label ? label.textContent.trim() : '', placeholder: ta ? ta.getAttribute('placeholder') : ''};
  const applyBtn = document.getElementById('ownScriptApplyBtn');
  out.checks.applyLabel = applyBtn ? applyBtn.textContent.trim() : '';
  out.checks.toggleHeight = Math.round(btn.getBoundingClientRect().height);
  out.checks.applyHeight = Math.round(applyBtn.getBoundingClientRect().height);
  out.checks.overflow360 = document.documentElement.scrollWidth - window.innerWidth;
  out.checks.buttonLabel = btn.textContent.trim();

  // 1) Enam baris pas.
  const six = ['Stok barang sering selisih?', 'Catat setiap barang keluar', 'Pakai satu buku saja', 'Hitung ulang tiap Senin', 'Pisahkan yang paling laris', 'Coba mulai pekan ini.'].join('\\n');
  setText(ta, six);
  await sleep(120);
  out.steps.draftSaved = (function () { try { return localStorage.getItem('mg_script_draft_v1') === six; } catch (e) { return false; } })();
  applyBtn.click();
  await sleep(450);
  out.steps.six = {
    scenes: scenes(),
    icons: icons(),
    feedback: fb(),
    title: ((document.getElementById('activeThemeTitle') || {}).textContent || '').trim(),
    meta: ((document.getElementById('activeThemeMeta') || {}).textContent || '').trim(),
    foldOpen: !!document.getElementById('dailyTextFold').open
  };

  // 2) Tiga baris: adegan 3-5 kosong, Ubah teks terbuka di kolom kosong pertama.
  setText(ta, ['Satu baris pembuka', 'Dua baris isi', 'Tiga baris penutup'].join('\\n'));
  applyBtn.click();
  await sleep(400);
  out.steps.three = {
    scenes: scenes(),
    feedback: fb(),
    foldOpen: !!document.getElementById('dailyTextFold').open,
    activeId: (document.activeElement && document.activeElement.id) || ''
  };

  // 3) Kata terlarang ditolak, teks lama utuh.
  const beforeBad = scenes();
  setText(ta, ['Rayakan ulang tahun di kantor', 'Titik dua', 'Titik tiga'].join('\\n'));
  applyBtn.click();
  await sleep(350);
  out.steps.blocked = {
    feedback: fb(),
    sameText: JSON.stringify(scenes()) === JSON.stringify(beforeBad),
    guideOpen: !!(document.getElementById('ownScriptGuide') || {}).open,
    guideTitle: ((document.querySelector('#ownScriptGuide summary') || {}).textContent || '').trim()
  };

  // 4) Baris lebih dari 6 kata.
  setText(ta, ['Stok barang sering selisih?', 'Catat semua barang keluar masuk gudang setiap hari', 'Pakai satu buku saja', 'Hitung ulang tiap Senin', 'Pisahkan yang paling laris', 'Coba mulai pekan ini.'].join('\\n'));
  applyBtn.click();
  await sleep(400);
  out.steps.long = {feedback: fb()};

  // 5) Kelebihan kalimat tidak muat.
  setText(ta, ['Satu dua tiga', 'Empat lima enam', 'Tujuh delapan sembilan', 'Sepuluh sebelas dua belas', 'Tiga belas empat belas', 'Lima belas enam belas', 'Tujuh belas delapan belas', 'Sembilan belas dua puluh'].join('\\n'));
  applyBtn.click();
  await sleep(400);
  out.steps.leftover = {feedback: fb(), scenes: scenes()};

  // 6) Label EN lengkap.
  const enBtn = document.getElementById('langBtnEn');
  if (enBtn) { enBtn.click(); await sleep(400); }
  out.checks.en = {
    button: btn.textContent.trim(),
    apply: applyBtn.textContent.trim(),
    label: (document.querySelector('label[for="ownScriptInput"]') || {}).textContent.trim(),
    placeholder: ta.getAttribute('placeholder')
  };
  const idBtn = document.getElementById('langBtnId');
  if (idBtn) { idBtn.click(); await sleep(300); }
  return JSON.stringify(out);
})()`;

// Probe tombol "Bagikan video": canShare/share tiruan, berkas MP4, caption,
// AbortError tanpa pesan, gagal lain berpesan, blob dilepas saat kartu ditutup.
const SHARE_PROBE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = { checks: {} };
  const state = () => window.__debugResultShareState();
  const revoked = [];
  const asliRevoke = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = function (u) { revoked.push(String(u)); return asliRevoke(u); };
  let copied = [];
  let clipboardFail = false;
  try {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (txt) => { if (clipboardFail) return Promise.reject(new Error('ditolak')); copied.push(String(txt)); return Promise.resolve(); } } });
  } catch (e) { out.clipboardError = String(e); }
  let canShareValue = true;
  const canShareArgs = [];
  const shareCalls = [];
  let shareMode = 'ok';
  try {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: (data) => {
      const fl = data && data.files ? data.files[0] : null;
      canShareArgs.push({ keys: data ? Object.keys(data).sort().join(',') : '', count: data && data.files ? data.files.length : 0, type: fl ? fl.type : '', size: fl ? fl.size : 0, name: fl ? fl.name : '' });
      return canShareValue;
    } });
    Object.defineProperty(navigator, 'share', { configurable: true, value: (data) => {
      const fl = data && data.files ? data.files[0] : null;
      shareCalls.push({ keys: data ? Object.keys(data).sort().join(',') : '', count: data && data.files ? data.files.length : 0, type: fl ? fl.type : '', size: fl ? fl.size : 0, name: fl ? fl.name : '', isFile: typeof File === 'function' ? fl instanceof File : false });
      if (shareMode === 'abort') { const err = new Error('dibatalkan'); err.name = 'AbortError'; return Promise.reject(err); }
      if (shareMode === 'fail') return Promise.reject(new Error('share ditolak'));
      return Promise.resolve();
    } });
  } catch (e) { out.shareError = String(e); }

  canShareValue = true;
  out.checks.shown = window.__debugShowResultCard({ fileName: 'reel-uji.mp4' });
  await sleep(60);
  out.checks.supported = state();
  out.checks.urlBefore = document.getElementById('videoManualDownloadLink').getAttribute('href');
  document.getElementById('shareVideoBtn').click();
  await sleep(90);
  out.checks.afterShare = state();
  out.checks.shareCall = shareCalls[0] || null;
  out.checks.shareCallCount = shareCalls.length;
  out.checks.canShareArg = canShareArgs[0] || null;
  out.checks.copiedLen = copied[0] ? copied[0].length : 0;
  out.checks.copiedHead = copied[0] ? copied[0].slice(0, 40) : '';

  shareMode = 'abort'; clipboardFail = true; copied = [];
  const beforeAbort = shareCalls.length;
  document.getElementById('shareVideoBtn').click();
  await sleep(90);
  out.checks.abort = state();
  out.checks.abortCopied = copied.length;
  out.checks.abortShared = shareCalls.length - beforeAbort;

  shareMode = 'fail'; clipboardFail = false;
  document.getElementById('shareVideoBtn').click();
  await sleep(90);
  out.checks.fail = state();

  window.__debugHideResultCard();
  await sleep(50);
  out.checks.afterHide = state();
  out.checks.revoked = revoked.slice();

  canShareValue = true;
  window.__debugShowResultCard({ ext: 'webm', fileName: 'reel-uji.webm' });
  await sleep(60);
  out.checks.webm = state();
  window.__debugHideResultCard();

  canShareValue = false;
  window.__debugShowResultCard({ fileName: 'reel-uji.mp4' });
  await sleep(60);
  out.checks.unsupported = state();
  window.__debugHideResultCard();
  canShareValue = true;
  window.__debugShowResultCard({ fileName: 'reel-uji.mp4' });
  await sleep(60);
  return JSON.stringify(out);
})()`;

const WAKE_LOCK_PROBE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {checks: {}, errors: []};
  let requests = 0;
  let released = 0;
  let vis = 'visible';
  try {
    Object.defineProperty(navigator, 'wakeLock', {configurable: true, value: {
      request: (type) => {
        requests += 1;
        if (type !== 'screen') out.errors.push('bukan screen: ' + type);
        return Promise.resolve({release: () => { released += 1; return Promise.resolve(); }, addEventListener: () => {}});
      }
    }});
    Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => vis});
  } catch (e) { out.errors.push('mock gagal: ' + String(e)); }
  window.__debugShowExportProgress('Merender video MP4 (1080×1920)...', 42);
  await sleep(60);
  out.checks.hint = window.__debugWakeLockState();
  window.__debugWakeLockStart();
  await sleep(60);
  out.checks.afterStart = {requests: requests, released: released, state: window.__debugWakeLockState()};
  window.__debugWakeLockStop();
  await sleep(50);
  out.checks.afterCancel = {requests: requests, released: released, state: window.__debugWakeLockState()};
  window.__debugWakeLockStart();
  await sleep(60);
  vis = 'hidden';
  document.dispatchEvent(new Event('visibilitychange'));
  await sleep(40);
  out.checks.afterHidden = window.__debugWakeLockState();
  vis = 'visible';
  document.dispatchEvent(new Event('visibilitychange'));
  await sleep(70);
  out.checks.afterVisible = {requests: requests, released: released, state: window.__debugWakeLockState()};
  window.__debugWakeLockStop();
  await sleep(50);
  out.checks.afterStop = {requests: requests, released: released};
  try { Object.defineProperty(navigator, 'wakeLock', {configurable: true, value: undefined}); }
  catch (e) { out.errors.push('hapus mock gagal: ' + String(e)); }
  window.__debugWakeLockStart();
  window.__debugWakeLockStop();
  await sleep(40);
  out.checks.withoutSupport = {ok: true};
  window.__debugHideExportProgress();
  window.__debugShowResultCard({ext: 'mp4', fileName: 'reel-uji.mp4', warnInterrupted: true});
  await sleep(60);
  out.checks.warn = window.__debugResultShareState();
  window.__debugHideResultCard();
  window.__debugShowResultCard({ext: 'mp4', fileName: 'reel-uji.mp4'});
  await sleep(60);
  out.checks.noWarn = window.__debugResultShareState();
  window.__debugHideResultCard();
  return JSON.stringify(out);
})()`;

// Fase area ketuk & teks kecil (RS-05): di 360 px semua tombol/tautan minimal
// 44x44 px dan semua teks minimal 12 px. Pengecualian ditulis satu per satu
// dengan alasannya, bukan dilewati diam-diam.
const TAP_EXCEPTIONS = {
  stageToggleBtn: 'tombol "Fokus" ada di dalam kanvas pratinjau 1080x1920 yang diperkecil transform: scale (ukuran CSS 393x92 px, tampak 54x17 px)',
  narrationFileInput: 'input file tersembunyi 1x1 px; ketukannya lewat tombol "Unggah file suara"',
};
const TAP_PROBE_EXPRESSION = `(() => {
  const EXCEPTIONS = ${JSON.stringify(TAP_EXCEPTIONS)};
  const EXC = new Set(Object.keys(EXCEPTIONS));
  const tampak = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const els = [...document.querySelectorAll('button,select,a[href],input,textarea,summary')].filter(tampak);
  const boxes = els.map((el) => ({el, r: el.getBoundingClientRect()}));
  const small = [];
  for (const b of boxes) {
    if (EXC.has(b.el.id)) continue;
    if (b.r.width < 43.5 || b.r.height < 43.5) {
      small.push({teks: (b.el.getAttribute('aria-label') || b.el.textContent || b.el.id || b.el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40), id: b.el.id, l: Math.round(b.r.width), t: Math.round(b.r.height)});
    }
  }
  const overlaps = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i]; const b = boxes[j];
      if (EXC.has(a.el.id) || EXC.has(b.el.id)) continue;
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      // Hanya pasangan seinduk (satu baris/tumpukan) yang dinilai; elemen di
      // bawah bilah sticky atau di bawah kanvas pratinjau memang tertutup.
      if (a.el.parentElement !== b.el.parentElement) continue;
      const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ox > 1 && oy > 1) overlaps.push({a: a.el.id || a.el.tagName, b: b.el.id || b.el.tagName, ox: Math.round(ox), oy: Math.round(oy)});
    }
  }
  const mini = new Set();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    const isi = walk.currentNode.textContent.trim();
    if (!isi || !el || !tampak(el)) continue;
    const f = parseFloat(getComputedStyle(el).fontSize);
    if (f < 11.95) mini.add(f.toFixed(1) + 'px: ' + isi.slice(0, 40));
  }
  return JSON.stringify({
    small: small, overlaps: overlaps, mini: [...mini],
    jumlahKecil: small.length, jumlahMini: mini.size, jumlahOverlap: overlaps.length,
    exception: Object.keys(EXCEPTIONS).length,
    lebarLebih: document.documentElement.scrollWidth - innerWidth,
    tinggi: document.documentElement.scrollHeight
  });
})()`;

function newProfile() {
  // Profil unik menghindari Chrome meneruskan URL ke instance lain yang sudah jalan.
  return fs.mkdtempSync(path.join(os.tmpdir(), 'reels-smoke-'));
}

function removeProfile(profileDir) {
  try { fs.rmSync(profileDir, {recursive: true, force: true}); } catch { /* best effort */ }
}

function runBrowserChecks() {
  return new Promise((resolve) => {
    const profileDir = newProfile();
    const args = [
      '--headless=new',
      // Default off untuk CI/root; pakai SMOKE_SANDBOX=1 untuk menyalakan sandbox di lokal.
      ...(process.env.SMOKE_SANDBOX === '1' ? [] : ['--no-sandbox']),
      '--disable-gpu',
      '--disable-dev-shm-usage',
      // Mikrofon palsu untuk fase uji "Tahan untuk Rekam" (klip tidak pernah
      // dikirim ke mana pun; hanya dipakai untuk memverifikasi stop/track.stop).
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--user-data-dir=${profileDir}`,
      '--remote-debugging-pipe',
      'about:blank',
    ];
    const child = spawn(chrome, args, {cwd: root, stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe']});
    const toChrome = child.stdio[3]; // browser membaca fd 3
    const fromChrome = child.stdio[4]; // browser menulis fd 4
    let buffer = '';
    let stderr = '';
    let nextId = 1;
    const pending = new Map();
    const pageErrors = [];
    const eventWaiters = new Map();
    let settled = false;
    let stage = 'spawn';
    const debug = process.env.SMOKE_DEBUG === '1';
    const mark = (next) => { stage = next; if (debug) console.error('[smoke] ' + next); };

    const finish = (report) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
      setTimeout(() => { removeProfile(profileDir); resolve(report); }, 50);
    };
    const hardTimer = setTimeout(() => {
      finish({errors: [`smoke: waktu habis 150 dtk di tahap ${stage}`], optionCount: 0, frameCount: 0});
    }, 150000);

    child.stderr.on('data', (chunk) => { stderr += chunk; });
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
        if (message.method) {
          if (message.method === 'Inspector.targetCrashed') {
            pageErrors.push('renderer crash');
          }
          if (message.method === 'Runtime.exceptionThrown') {
            const detail = message.params && message.params.exceptionDetails;
            const text = detail && detail.exception ? (detail.exception.description || detail.text) : 'exception';
            pageErrors.push(String(text).split('\n')[0]);
          }
          if (message.method === 'Runtime.consoleAPICalled') {
            const params = message.params || {};
            if (params.type === 'error' || params.type === 'assert') {
              const text = (params.args || []).map((arg) => (arg && (arg.value || arg.description)) || '').join(' ').slice(0, 300);
              pageErrors.push('console.' + params.type + ': ' + text);
            }
          }
          const waiter = eventWaiters.get(message.method);
          if (waiter) {
            eventWaiters.delete(message.method);
            waiter();
          }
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

    const send = (method, params = {}, sessionId, timeoutMs = 0) => {
      const id = nextId++;
      const payload = JSON.stringify(sessionId ? {id, method, params, sessionId} : {id, method, params});
      if (debug) console.error(`[smoke] -> ${id} ${method}`);
      return new Promise((res, rej) => {
        let timer = null;
        if (timeoutMs > 0) {
          timer = setTimeout(() => {
            if (pending.has(id)) {
              pending.delete(id);
              rej(new Error(`tidak dijawab dalam ${timeoutMs} ms`));
            }
          }, timeoutMs);
        }
        pending.set(id, {
          resolve: (value) => { if (timer) clearTimeout(timer); res(value); },
          reject: (error) => { if (timer) clearTimeout(timer); rej(error); },
        });
        toChrome.write(payload + '\0');
      });
    };
    const waitEvent = (method, timeoutMs) => new Promise((resolveWait) => {
      const timer = setTimeout(() => { eventWaiters.delete(method); resolveWait(false); }, timeoutMs);
      eventWaiters.set(method, () => { clearTimeout(timer); resolveWait(true); });
    });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    (async () => {
      const errors = [];
      let optionCount = 0;
      let frameCount = 0;
      let voUx = null;
      let voHold = null;
      let onboarding = null;
      let paceTicks = null;
      let ownScriptProbe = null;
      let shareProbe = null;
      let share360 = null;
      let wakeProbe = null;
      let tap360 = null;
      try {
        mark('attach');
        const created = await send('Target.createTarget', {url: 'about:blank'});
        const attached = await send('Target.attachToTarget', {targetId: created.targetId, flatten: true});
        const sessionId = attached.sessionId;
        await send('Page.enable', {}, sessionId);
        await send('Runtime.enable', {}, sessionId);
        try { await send('Inspector.enable', {}, sessionId); } catch { /* opsional */ }
        // Profil baru memasang service worker lalu memicu controllerchange ->
        // location.reload() di tengah pemeriksaan. Matikan registrasinya untuk
        // sesi uji ini saja; yang diuji DOM dan render ekspornya.
        await send('Page.addScriptToEvaluateOnNewDocument', {
          source: INIT_SCRIPT,
        }, sessionId);

        // --- Fase 1: halaman utama ---
        mark('navigate');
        const loadedHome = waitEvent('Page.loadEventFired', 30000);
        await send('Page.navigate', {url: baseUrl}, sessionId);
        await loadedHome;
        mark('dom');
        let dom = null;
        for (let i = 0; i < 80 && !dom; i += 1) {
          const probe = await send('Runtime.evaluate', {expression: DOM_PROBE_EXPRESSION, returnByValue: true}, sessionId, 15000);
          let parsed = null;
          try { parsed = JSON.parse(probe.result && probe.result.value); } catch { /* belum siap */ }
          if (parsed && parsed.hasSelect && parsed.options > 0) dom = parsed;
          else await sleep(250);
        }
        if (!dom) {
          errors.push('UI tidak siap: judul/DOM aplikasi tidak render');
        } else {
          if (!String(dom.title).includes('Reel Studio')) errors.push('judul aplikasi tidak render');
          if (!dom.hasSelect) errors.push('UI tema tidak render');
          optionCount = dom.options;
          if (optionCount < 20) errors.push(`terlalu sedikit opsi tema (${optionCount})`);
          // Onboarding: kontrol sekunder harus terlipat saat muat awal, teks 3
          // langkah sudah versi ringkas, dan kartu hasil punya tautan lanjutan.
          if (dom.folds.dailyTextFold || dom.folds.dailyMoreOptions || dom.folds.voiceOverCard) {
            errors.push('onboarding: panel opsi sekunder terbuka saat muat awal (' + JSON.stringify(dom.folds) + ')');
          }
          if (!/^1\. Pilih ide → 2\. Cek pratinjau → 3\. Unduh MP4\.$/.test(dom.quickHint || '')) {
            errors.push(`onboarding: quickHint tidak sesuai ("${dom.quickHint}")`);
          }
          if (!/Acak Ide/.test(dom.surprise || '')) errors.push(`onboarding: tombol "Acak Ide" tidak muncul ("${dom.surprise}")`);
          if (!/Buka Atur Lanjutan/.test(dom.resultAdvanced || '')) {
            errors.push(`onboarding: tautan Atur Lanjutan di kartu hasil tidak ada ("${dom.resultAdvanced}")`);
          }
          if (dom.ticks !== 5) errors.push(`onboarding: garis progress ${dom.ticks}/5`);
          onboarding = dom;
        }

        // --- Fase 2: render frame ekspor di tiap adegan (?debug=frame) ---
        mark('navigate-debug');
        const loadedDebug = waitEvent('Page.loadEventFired', 30000);
        await send('Page.navigate', {url: `${baseUrl}?debug=frame`}, sessionId);
        await loadedDebug;
        let hookReady = false;
        for (let i = 0; i < 80 && !hookReady; i += 1) {
          const check = await send('Runtime.evaluate', {
            expression: "typeof window.__renderDebugFrame === 'function' && typeof window.__debugTimeline === 'function'",
            returnByValue: true,
          }, sessionId, 15000);
          hookReady = !!(check.result && check.result.value);
          if (!hookReady) await sleep(250);
        }
        if (!hookReady) {
          errors.push('hook ?debug=frame tidak tersedia');
        } else {
          mark('frames');
          const timelineProbe = await send('Runtime.evaluate', {expression: TIMELINE_EXPRESSION, returnByValue: true}, sessionId, 15000);
          let timeline = null;
          try { timeline = JSON.parse(timelineProbe.result && timelineProbe.result.value); } catch { /* ditangani di bawah */ }
          const scenes = (timeline && timeline.scenes) || [];
          if (!timeline || timeline.error) {
            errors.push('probe frame ekspor: ' + ((timeline && timeline.error) || 'timeline tidak terbaca'));
          } else if (!scenes.length) {
            errors.push('probe frame ekspor: tidak ada adegan di timeline');
          } else {
            // Satu titik per adegan: 700 ms setelah potong, tepat di jendela
            // efek (bloom stempel dll.). Cukup untuk menangkap error render,
            // dan hemat memori: cgroup VPS 2 GB sempat membunuh renderer kalau
            // 12 frame 1080x1920 dirender beruntun.
            try { await send('HeapProfiler.enable', {}, sessionId); } catch { /* opsional */ }
            for (const scene of scenes) {
              const span = Math.max(0, scene.endMs - scene.startMs);
              const offsets = [Math.min(span - 1, 700)];
              for (const off of offsets) {
                const ms = scene.startMs + Math.max(0, off);
                mark(`frame ${scene.id} @${ms}`);
                let rec = null;
                try {
                  const one = await send('Runtime.evaluate', {expression: frameExpression(ms), returnByValue: true}, sessionId, 20000);
                  rec = JSON.parse(one.result && one.result.value);
                } catch (error) {
                  rec = {ok: false, error: String(error.message || error)};
                }
                if (!rec || !rec.ok) {
                  errors.push(`frame ekspor adegan ${scene.id} @${ms} ms: ${(rec && rec.error) || 'tanpa pesan'}`);
                } else if (!rec.len) {
                  errors.push(`frame ekspor adegan ${scene.id} @${ms} ms: data URL kosong`);
                }
                frameCount += 1;
                try { await send('HeapProfiler.collectGarbage', {}, sessionId); } catch { /* opsional */ }
                if (errors.length > 8) break;
              }
              if (errors.length > 8) break;
            }
          }
        }
        // --- Gambar naskah: kanvas benar-benar terlihat di pratinjau, bukan hanya di ekspor ---
        for (const mode of ['gambar', 'off']) {
          mark(`gambar ${mode}`);
          const probe = await send('Runtime.evaluate', {returnByValue: true, expression: `(() => {
            document.querySelector('[data-picture-option="${mode}"]').click();
            const c = document.getElementById('pictureCanvas');
            const s = getComputedStyle(c);
            const px = c.getContext('2d').getImageData(270, 480, 1, 1).data;
            return s.display !== 'none' && s.visibility === 'visible' && px[3] === 255;
          })()`}, sessionId, 20000);
          const shown = probe.result && probe.result.value;
          if (shown !== (mode !== 'off')) errors.push(`gambar naskah "${mode}": pratinjau ${shown ? 'masih tampil' : 'tidak tampil'}`);
        }
        // --- Fase 3: UX Voice Over (auto-pacing + label dwibahasa) ---
        mark('navigate-vo');
        const loadedVo = waitEvent('Page.loadEventFired', 30000);
        await send('Page.navigate', {url: baseUrl}, sessionId);
        await loadedVo;
        let voReady = false;
        for (let i = 0; i < 80 && !voReady; i += 1) {
          const check = await send('Runtime.evaluate', {
            expression: "document.querySelectorAll('#voSlideList [data-vo-slide]').length === 6 && !!document.getElementById('voPaceCheckBtn')",
            returnByValue: true,
          }, sessionId, 15000);
          voReady = !!(check.result && check.result.value);
          if (!voReady) await sleep(250);
        }
        if (!voReady) {
          errors.push('UX VO: kartu slide / tombol Cek Tempo Baca tidak render');
        } else {
          mark('vo-ux');
          let probe = null;
          try {
            const res = await send('Runtime.evaluate', {expression: VO_UX_PROBE_EXPRESSION, returnByValue: true, awaitPromise: true}, sessionId, 30000);
            probe = JSON.parse(res.result && res.result.value);
          } catch (error) {
            errors.push('UX VO: probe gagal — ' + String(error.message || error));
          }
          if (probe) {
            voUx = {cards: probe.cards, langs: probe.langs, pacing: probe.pacing};
            const idL = probe.langs.find((l) => l.code === 'id') || {};
            const enL = probe.langs.find((l) => l.code === 'en') || {};
            if (probe.cards !== 6) errors.push(`UX VO: kartu slide ${probe.cards}/6`);
            if (!/Cek Tempo Baca/i.test(idL.pace || '')) errors.push('UX VO: label ID "Cek Tempo Baca" tidak muncul');
            if (!/tidak masuk ke file MP4/i.test(idL.note || '')) errors.push('UX VO: catatan pratinjau ID tidak muncul');
            if (!/Hold to Record/i.test(enL.hold || '')) errors.push('UX VO: tombol "Hold to Record" EN tidak muncul');
            if (!/Reading Pace Check/i.test(enL.pace || '')) errors.push('UX VO: label EN "Reading Pace Check" tidak muncul');
            if (!/not included in the MP4/i.test(enL.note || '')) errors.push('UX VO: catatan pratinjau EN tidak muncul');
            if (!/Tahan untuk Rekam/i.test(idL.hold || '')) errors.push('UX VO: tombol "Tahan untuk Rekam" ID tidak muncul');
            if (!/10\s*dtk/.test(probe.pacing.after || '')) {
              errors.push(`UX VO: auto-pacing 26 kata harus 10 dtk, dapat "${probe.pacing.after}"`);
            }
            if (!/^0[–-]10/.test(probe.pacing.sceneTime || '')) {
              errors.push(`UX VO: waktu slide pertama tidak ikut pacing ("${probe.pacing.sceneTime}")`);
            }
            if (probe.pacing.before === probe.pacing.after) {
              errors.push('UX VO: label durasi slide tidak berubah setelah teks diedit');
            }
            // Teks onboarding ID & EN harus sejajar.
            if (!/Pilih ide/.test(idL.hint || '') || !/Cek pratinjau/.test(idL.hint || '')) errors.push(`onboarding ID: quickHint "${idL.hint}"`);
            if (!/Opsional/i.test(idL.step || '')) errors.push(`onboarding ID: label ubah teks "${idL.step}"`);
            if (!/Buka Atur Lanjutan/.test(idL.resultAdvanced || '')) errors.push(`onboarding ID: tautan lanjutan "${idL.resultAdvanced}"`);
            if (!/Pick an idea/.test(enL.hint || '') || !/Preview/.test(enL.hint || '')) errors.push(`onboarding EN: quickHint "${enL.hint}"`);
            if (!/Optional/i.test(enL.step || '')) errors.push(`onboarding EN: label ubah teks "${enL.step}"`);
            if (!/Open Advanced Settings/.test(enL.resultAdvanced || '')) errors.push(`onboarding EN: tautan lanjutan "${enL.resultAdvanced}"`);
          }
        }
        // --- Fase 4: tombol "Tahan untuk Rekam" (stop lewat window + tap singkat) ---
        mark('navigate-hold');
        const loadedHold = waitEvent('Page.loadEventFired', 30000);
        await send('Page.navigate', {url: baseUrl + '?debug=frame'}, sessionId);
        await loadedHold;
        let holdReady = false;
        for (let i = 0; i < 80 && !holdReady; i += 1) {
          const chk = await send('Runtime.evaluate', {
            expression: "typeof window.__debugVoState === 'function' && document.querySelectorAll('#voSlideList .vo-hold-btn').length === 6",
            returnByValue: true,
          }, sessionId, 15000);
          holdReady = !!(chk.result && chk.result.value);
          if (!holdReady) await sleep(250);
        }
        if (!holdReady) {
          errors.push('UX VO rekam: halaman ?debug=frame tidak siap untuk uji tahan-rekam');
        } else {
          // (b) garis batas adegan harus dinamis mengikuti batas pacing.
          mark('pace-ticks');
          let ticks = null;
          try {
            const res = await send('Runtime.evaluate', {expression: PACE_TICKS_PROBE_EXPRESSION, returnByValue: true, awaitPromise: true}, sessionId, 30000);
            ticks = JSON.parse(res.result && res.result.value);
          } catch (error) {
            errors.push('pacing: probe garis progress gagal — ' + String(error.message || error));
          }
          if (ticks) {
            paceTicks = ticks;
            if (!Array.isArray(ticks.before) || ticks.before.length !== 5) {
              errors.push('pacing: garis progress tidak lengkap (' + JSON.stringify(ticks.before) + ')');
            } else if (!ticks.before.some((v, i) => Math.abs(v - ticks.after[i]) > 0.5)) {
              errors.push('pacing: garis progress tidak berubah saat durasi slide berubah (masih statis)');
            }
            for (let i = 0; i < 5; i += 1) {
              const got = ticks.after[i];
              if (!(got > 0 && got < 100)) errors.push(`pacing: tick ${i + 1} di luar 0..100 (${got})`);
              if (Math.abs(got - ticks.expected[i]) > 0.6) {
                errors.push(`pacing: tick ${i + 1} ${got}% tidak sama dengan batas pacing ${ticks.expected[i]}%`);
              }
            }
          }
          mark('hold');
          let hold = null;
          try {
            const res = await send('Runtime.evaluate', {expression: VO_HOLD_PROBE_EXPRESSION, returnByValue: true, awaitPromise: true}, sessionId, 45000);
            hold = JSON.parse(res.result && res.result.value);
          } catch (error) {
            errors.push('UX VO rekam: probe gagal — ' + String(error.message || error));
          }
          if (hold) {
            voHold = hold;
            if (hold.error) {
              errors.push('UX VO rekam: ' + hold.error);
            } else {
              if (!hold.during.recording) errors.push('UX VO rekam: recorder tidak mulai saat pointerdown');
              if (hold.afterWindowRelease.recording) errors.push('UX VO rekam: pointerup di window tidak menghentikan rekaman');
              if (!(hold.afterWindowRelease.clipSec > 0)) errors.push('UX VO rekam: klip tidak tersimpan setelah pointerup di window');
              if (!(hold.afterWindowRelease.stops >= 1)) errors.push('UX VO rekam: track mikrofon tidak di-stop (track.stop)');
              if (hold.shortTap.recording) errors.push('UX VO rekam: tap singkat masih merekam');
              if (hold.shortTap.clip) errors.push('UX VO rekam: tap singkat < 0,4 dtk menyimpan klip');
              if (!/Tahan tombol lebih lama/i.test(hold.shortTap.status || '')) errors.push('UX VO rekam: hint tap singkat tidak muncul ("' + hold.shortTap.status + '")');
              if (!hold.buttonRelease) errors.push('UX VO rekam: skenario stop di tombol tidak dijalankan');
              else if (hold.buttonRelease.recording) errors.push('UX VO rekam: lepas di tombol (jalur stop ganda) membuat rekaman tidak berhenti');
              else if (!(hold.buttonRelease.clipSec > 0)) errors.push('UX VO rekam: klip hilang saat stop lewat tombol (clipIdx ter-reset)');
            }
          }
        }
        // --- Fase 5: "Tulis naskah sendiri" (kotak naskah → 6 adegan) ---
        mark('navigate-script');
        const loadedScript = waitEvent('Page.loadEventFired', 30000);
        await send('Page.navigate', {url: baseUrl}, sessionId);
        await loadedScript;
        let ownReady = false;
        for (let i = 0; i < 80 && !ownReady; i += 1) {
          const chk = await send('Runtime.evaluate', {
            expression: "!!document.getElementById('ownScriptBtn') && !!document.getElementById('ownScriptApplyBtn') && document.querySelectorAll('[data-scene-input]').length === 6",
            returnByValue: true,
          }, sessionId, 15000);
          ownReady = !!(chk.result && chk.result.value);
          if (!ownReady) await sleep(250);
        }
        if (!ownReady) {
          errors.push('naskah sendiri: tombol/kotak naskah tidak render');
        } else {
          mark('own-script');
          let own = null;
          try {
            const res = await send('Runtime.evaluate', {expression: OWN_SCRIPT_PROBE_EXPRESSION, returnByValue: true, awaitPromise: true}, sessionId, 30000);
            own = JSON.parse(res.result && res.result.value);
          } catch (error) {
            errors.push('naskah sendiri: probe gagal — ' + String(error.message || error));
          }
          if (own && own.error) {
            errors.push('naskah sendiri: ' + own.error);
          } else if (own) {
            const c = own.checks || {};
            const six = own.steps.six || {};
            const three = own.steps.three || {};
            const blocked = own.steps.blocked || {};
            const longStep = own.steps.long || {};
            const leftover = own.steps.leftover || {};
            if (c.buttonLabel !== 'Tulis naskah sendiri') errors.push(`naskah sendiri: label tombol "${c.buttonLabel}"`);
            if (!c.panelHiddenAtStart) errors.push('naskah sendiri: kotak naskah terbuka saat muat awal');
            if (!c.panelOpenAfterClick) errors.push('naskah sendiri: kotak naskah tidak terbuka saat ditekan');
            if (c.ariaExpanded !== 'true') errors.push('naskah sendiri: aria-expanded tidak true');
            if (!c.textarea || c.textarea.max !== '600') errors.push('naskah sendiri: textarea tanpa maxlength 600');
            if (!c.textarea || c.textarea.label !== 'Tempel atau tulis naskahmu') errors.push(`naskah sendiri: label textarea "${c.textarea && c.textarea.label}"`);
            if (!c.textarea || !/Satu kalimat per baris/.test(c.textarea.placeholder || '')) errors.push('naskah sendiri: contoh isi placeholder tidak ada');
            if (c.applyLabel !== 'Jadikan video') errors.push(`naskah sendiri: label tombol "${c.applyLabel}"`);
            if (c.toggleHeight < 44) errors.push(`naskah sendiri: tombol naskah cuma ${c.toggleHeight}px`);
            if (c.applyHeight < 44) errors.push(`naskah sendiri: tombol Jadikan video cuma ${c.applyHeight}px`);
            if (c.overflow360 > 1) errors.push(`naskah sendiri: melebar keluar 360px (${c.overflow360}px)`);
            if (!own.steps.draftSaved) errors.push('naskah sendiri: draf tidak tersimpan di mg_script_draft_v1');
            const wantSix = ['Stok barang sering selisih?', 'Catat setiap barang keluar', 'Pakai satu buku saja', 'Hitung ulang tiap Senin', 'Pisahkan yang paling laris', 'Coba mulai pekan ini.'];
            if (JSON.stringify(six.scenes) !== JSON.stringify(wantSix)) errors.push('naskah sendiri: 6 kolom tidak sesuai naskah (' + JSON.stringify(six.scenes) + ')');
            if (six.feedback !== 'Naskahmu jadi 6 adegan.') errors.push(`naskah sendiri: pesan 6 adegan "${six.feedback}"`);
            if (six.title !== wantSix[0]) errors.push(`naskah sendiri: judul tema aktif "${six.title}"`);
            if (!six.icons || six.icons.length !== 6 || six.icons.some((v) => !v)) errors.push('naskah sendiri: ikon otomatis tidak terisi semua');
            if (six.foldOpen) errors.push('naskah sendiri: Ubah teks terbuka padahal 6 adegan lengkap');
            if (!/Adegan 3, 4, dan 5 masih kosong\. Isi di Ubah teks\./.test(three.feedback || '')) errors.push(`naskah sendiri: pesan adegan kosong "${three.feedback}"`);
            if (three.scenes && (three.scenes[2] || three.scenes[3] || three.scenes[4])) errors.push('naskah sendiri: adegan kosong diisi karangan');
            if (three.scenes && three.scenes[5] !== 'Tiga baris penutup') errors.push('naskah sendiri: baris terakhir bukan penutup');
            if (!three.foldOpen) errors.push('naskah sendiri: Ubah teks tidak terbuka saat ada yang kosong');
            if (three.activeId !== 'inputScene2') errors.push(`naskah sendiri: fokus tidak di kolom kosong pertama ("${three.activeId}")`);
            if (blocked.sameText !== true) errors.push('naskah sendiri: kata terlarang mengubah teks lama');
            if (!/Kata “ulang tahun” tidak bisa dipakai/.test(blocked.feedback || '')) errors.push(`naskah sendiri: pesan tidak menyebut kata terlarang "${blocked.feedback}"`);
            if (!/Panduan lengkap ada di bawah kotak naskah/.test(blocked.feedback || '')) errors.push(`naskah sendiri: pesan tidak menunjuk panduan "${blocked.feedback}"`);
            if (blocked.guideOpen !== true) errors.push('naskah sendiri: panduan kata terlarang tidak terbuka saat ditolak');
            if (!/Panduan: kata yang tidak bisa dipakai/.test(blocked.guideTitle || '')) errors.push(`naskah sendiri: judul panduan "${blocked.guideTitle}"`);
            if (!/Adegan 2 terlalu panjang untuk dibaca\. Ringkas di Ubah teks\./.test(longStep.feedback || '')) errors.push(`naskah sendiri: pesan terlalu panjang "${longStep.feedback}"`);
            if (!/2 kalimat tidak muat: /.test(leftover.feedback || '')) errors.push(`naskah sendiri: pesan sisa kalimat "${leftover.feedback}"`);
            const enLabels = c.en || {};
            if (enLabels.button !== 'Write your own script') errors.push(`naskah sendiri: label EN tombol "${enLabels.button}"`);
            if (enLabels.apply !== 'Make video') errors.push(`naskah sendiri: label EN tombol utama "${enLabels.apply}"`);
            if (enLabels.label !== 'Paste or write your script') errors.push(`naskah sendiri: label EN textarea "${enLabels.label}"`);
            if (!/One sentence per line/.test(enLabels.placeholder || '')) errors.push('naskah sendiri: contoh isi EN tidak ada');
            ownScriptProbe = own;
          }
        }

        // --- Fase 6: tombol "Bagikan video" (canShare/share tiruan) ---
        mark('navigate-share');
        const loadedShare = waitEvent('Page.loadEventFired', 30000);
        await send('Page.navigate', {url: `${baseUrl}?debug=frame`}, sessionId);
        await loadedShare;
        let shareReady = false;
        for (let i = 0; i < 80 && !shareReady; i += 1) {
          const chk = await send('Runtime.evaluate', {
            expression: "typeof window.__debugShowResultCard === 'function' && typeof window.__debugResultShareState === 'function' && typeof window.__debugHideResultCard === 'function'",
            returnByValue: true,
          }, sessionId, 15000);
          shareReady = !!(chk.result && chk.result.value);
          if (!shareReady) await sleep(250);
        }
        if (!shareReady) {
          errors.push('bagikan video: hook ?debug=frame untuk kartu hasil tidak tersedia');
        } else {
          mark('share');
          try {
            const res = await send('Runtime.evaluate', {expression: SHARE_PROBE_EXPRESSION, returnByValue: true, awaitPromise: true}, sessionId, 30000);
            shareProbe = JSON.parse(res.result && res.result.value);
          } catch (error) {
            errors.push('bagikan video: probe gagal — ' + String(error.message || error));
          }
          if (shareProbe && shareProbe.error) {
            errors.push('bagikan video: ' + shareProbe.error);
          } else if (shareProbe) {
            const c = shareProbe.checks || {};
            if (shareProbe.clipboardError || shareProbe.shareError) errors.push('bagikan video: stub navigator gagal (' + (shareProbe.clipboardError || shareProbe.shareError) + ')');
            if (!c.supported || !c.supported.shareVisible) errors.push('bagikan video: tombol tidak tampil saat canShare benar');
            if (c.supported && c.supported.shareLabel !== 'Bagikan video') errors.push(`bagikan video: label ID "${c.supported && c.supported.shareLabel}"`);
            if (c.supported && c.supported.copyPrimary) errors.push('bagikan video: Salin Caption masih tombol utama saat tombol bagikan tampil');
            if (c.supported && c.supported.blobType !== 'video/mp4') errors.push(`bagikan video: blob ${c.supported && c.supported.blobType}`);
            if (!c.shareCall) errors.push('bagikan video: navigator.share tidak dipanggil');
            else {
              if (c.shareCall.keys !== 'files') errors.push(`bagikan video: share membawa kunci lain (${c.shareCall.keys})`);
              if (c.shareCall.type !== 'video/mp4') errors.push(`bagikan video: berkas dibagikan bertipe ${c.shareCall.type}`);
              if (!(c.shareCall.size > 0)) errors.push('bagikan video: ukuran berkas dibagikan 0');
              if (c.shareCall.name !== 'reel-uji.mp4') errors.push(`bagikan video: nama berkas "${c.shareCall.name}"`);
              if (!c.shareCall.isFile) errors.push('bagikan video: yang dibagikan bukan File');
            }
            if (!(c.copiedLen > 0)) errors.push('bagikan video: caption tidak disalin sebelum berbagi');
            if (!c.afterShare || c.afterShare.note !== 'Caption disalin. Tempel setelah memilih aplikasi.') errors.push(`bagikan video: pesan caption "${c.afterShare && c.afterShare.note}"`);
            if (!c.abort || c.abort.note !== '' || c.abort.noteError) errors.push(`bagikan video: AbortError menampilkan pesan (${c.abort && c.abort.note})`);
            if (!(c.abortShared >= 1)) errors.push('bagikan video: salin gagal menghentikan berbagi');
            if (!c.fail || c.fail.note !== 'Belum bisa dibagikan. Pakai Unduh ulang.' || !c.fail.noteError) errors.push(`bagikan video: pesan gagal "(${c.fail && c.fail.note})"`);
            if (!c.afterHide || c.afterHide.hasBlob) errors.push('bagikan video: blob masih dipegang setelah kartu ditutup');
            if (c.urlBefore && Array.isArray(c.revoked) && !c.revoked.includes(c.urlBefore)) errors.push('bagikan video: object URL tidak di-revoke saat kartu ditutup');
            if (c.webm && c.webm.shareVisible) errors.push('bagikan video: tombol tampil untuk WebM');
            if (c.webm && c.webm.hasBlob) errors.push('bagikan video: Blob WebM ikut disimpan');
            if (!c.unsupported || c.unsupported.shareVisible) errors.push('bagikan video: tombol tetap tampil saat canShare salah');
            if (c.unsupported && !c.unsupported.copyPrimary) errors.push('bagikan video: susunan tombol berubah saat berbagi tidak didukung');
          }
          mark('share-360');
          try {
            await send('Emulation.setDeviceMetricsOverride', {width: 360, height: 800, deviceScaleFactor: 1, mobile: false}, sessionId);
            await sleep(200);
            const res360 = await send('Runtime.evaluate', {returnByValue: true, awaitPromise: true, expression: `(async () => {
              const s = window.__debugResultShareState();
              const b = document.getElementById('shareVideoBtn').getBoundingClientRect();
              const row = document.getElementById('videoFeedbackActions').getBoundingClientRect();
              const card = document.getElementById('videoFeedback').getBoundingClientRect();
              window.__debugHideResultCard();
              return JSON.stringify({shareVisible: s.shareVisible, shareHeight: s.shareHeight, shareLebar: Math.round(b.width), rowLebar: Math.round(row.width), cardLebar: Math.round(card.width), overflow: s.overflow});
            })()`}, sessionId, 15000);
            share360 = JSON.parse(res360.result && res360.result.value);
            await send('Emulation.clearDeviceMetricsOverride', {}, sessionId);
          } catch (error) {
            errors.push('bagikan video 360: probe gagal — ' + String(error.message || error));
          }
          if (share360) {
            if (!share360.shareVisible) errors.push('bagikan video 360: tombol tidak tampil dengan canShare tiruan');
            if (!(share360.shareHeight >= 44)) errors.push(`bagikan video 360: tinggi tombol ${share360.shareHeight}px`);
            if (share360.overflow > 1) errors.push(`bagikan video 360: melebar keluar 360px (${share360.overflow}px)`);
          }
        }
        // --- Fase 7: Wake Lock layar saat ekspor (wakeLock tiruan) ---
        mark('wake-lock');
        try {
          const res = await send('Runtime.evaluate', {returnByValue: true, awaitPromise: true, expression: WAKE_LOCK_PROBE_EXPRESSION}, sessionId, 30000);
          wakeProbe = JSON.parse(res.result && res.result.value);
        } catch (error) {
          errors.push('wake lock: probe gagal — ' + String(error.message || error));
        }
        if (wakeProbe) {
          const c = wakeProbe.checks || {};
          if (wakeProbe.errors && wakeProbe.errors.length) errors.push('wake lock: ' + wakeProbe.errors.join('; '));
          if (!c.hint || !/Biarkan halaman ini terbuka sampai selesai\./.test(c.hint.hint || '')) errors.push(`wake lock: baris tetap tidak muncul (\"${c.hint && c.hint.hint}\")`);
          if (c.hint && !c.hint.hintVisible) errors.push('wake lock: baris tetap tidak terlihat saat progres tampil');
          if (!c.afterStart || c.afterStart.requests !== 1) errors.push(`wake lock: tidak diminta sekali saat mulai (${c.afterStart && c.afterStart.requests})`);
          if (!c.afterStart || !c.afterStart.state.held) errors.push('wake lock: tidak dipegang setelah mulai');
          if (!c.afterCancel || c.afterCancel.released !== 1) errors.push(`wake lock: tidak dilepas saat batal (${c.afterCancel && c.afterCancel.released})`);
          if (!c.afterHidden || !c.afterHidden.paused) errors.push('wake lock: baris tidak berubah saat halaman tersembunyi');
          if (!c.afterHidden || !/Sempat berhenti karena pindah aplikasi\. Dilanjutkan lagi\./.test(c.afterHidden.hint || '')) errors.push(`wake lock: teks jeda salah (\"${c.afterHidden && c.afterHidden.hint}\")`);
          if (!c.afterVisible || c.afterVisible.requests !== 3) errors.push(`wake lock: tidak diminta lagi setelah visibilitychange (${c.afterVisible && c.afterVisible.requests})`);
          if (!c.afterVisible || !c.afterVisible.state.held) errors.push('wake lock: tidak dipegang lagi setelah kembali terlihat');
          if (!c.afterStop || c.afterStop.released !== 3) errors.push(`wake lock: tidak dilepas saat selesai (${c.afterStop && c.afterStop.released})`);
          if (!c.withoutSupport || !c.withoutSupport.ok) errors.push('wake lock: ekspor terganggu tanpa dukungan wakeLock');
          if (!c.warn || c.warn.wakeWarning !== 'Videonya mungkin terputus. Coba buat ulang.') errors.push(`wake lock: peringatan MediaRecorder tidak tampil (\"${c.warn && c.warn.wakeWarning}\")`);
          if (c.noWarn && c.noWarn.wakeWarning) errors.push('wake lock: peringatan muncul padahal tidak terputus');
        }
        // --- Fase 8: area ketuk 44 px & teks minimal 12 px di HP 360 px (RS-05) ---
        mark('tap-360');
        try {
          await send('Emulation.setDeviceMetricsOverride', {width: 360, height: 800, deviceScaleFactor: 1, mobile: false}, sessionId);
          const loadedTap = waitEvent('Page.loadEventFired', 30000);
          await send('Page.navigate', {url: `${baseUrl}?debug=frame`}, sessionId);
          await loadedTap;
          let tapReady = false;
          for (let i = 0; i < 80 && !tapReady; i += 1) {
            const chk = await send('Runtime.evaluate', {
              expression: "!!document.getElementById('surpriseThemeBtn') && typeof window.__debugShowResultCard === 'function'",
              returnByValue: true,
            }, sessionId, 15000);
            tapReady = !!(chk.result && chk.result.value);
            if (!tapReady) await sleep(250);
          }
          const ukurTap = async () => {
            const res = await send('Runtime.evaluate', {expression: TAP_PROBE_EXPRESSION, returnByValue: true}, sessionId, 20000);
            return JSON.parse(res.result && res.result.value);
          };
          const setFold = async (expr) => {
            await send('Runtime.evaluate', {expression: expr, returnByValue: true}, sessionId, 15000);
            await sleep(350);
          };
          tap360 = {};
          await sleep(400);
          tap360.beranda = await ukurTap();
          await setFold("(() => { const d = document.getElementById('dailyTextFold'); if (d) d.open = true; })()");
          tap360.teks = await ukurTap();
          await setFold("(() => { const t = document.getElementById('dailyTextFold'); if (t) t.open = false; const m = document.getElementById('dailyMoreOptions'); if (m) m.open = true; const v = document.getElementById('voiceOverCard'); if (v) v.open = true; })()");
          tap360.suara = await ukurTap();
          await setFold("(() => { const m = document.getElementById('dailyMoreOptions'); if (m) m.open = false; window.__debugShowResultCard({ext: 'mp4', fileName: 'reel-uji.mp4'}); })()");
          tap360['kartu-hasil'] = await ukurTap();
          await setFold("(() => { window.__debugHideResultCard(); })()");
          await send('Emulation.clearDeviceMetricsOverride', {}, sessionId);
          for (const [nama, m] of Object.entries(tap360)) {
            if (!m) { errors.push(`area ketuk ${nama}: probe tidak mengembalikan data`); continue; }
            if (m.jumlahKecil) {
              errors.push(`area ketuk ${nama}: ${m.jumlahKecil} tombol/tautan di bawah 44 px (${m.small.slice(0, 5).map((x) => `${x.id || x.teks} ${x.l}x${x.t}`).join('; ')})`);
            }
            if (m.jumlahOverlap) {
              errors.push(`area ketuk ${nama}: ${m.jumlahOverlap} pasang area ketuk saling menimpa (${m.overlaps.slice(0, 3).map((x) => `${x.a}~${x.b}`).join('; ')})`);
            }
            if (m.jumlahMini) {
              errors.push(`teks ${nama}: ${m.jumlahMini} teks di bawah 12 px (${m.mini.slice(0, 5).join('; ')})`);
            }
            if (m.lebarLebih > 1) errors.push(`gulir menyamping ${nama}: ${m.lebarLebih} px`);
          }
        } catch (error) {
          errors.push('area ketuk 360: probe gagal — ' + String(error.message || error));
          try { await send('Emulation.clearDeviceMetricsOverride', {}, sessionId); } catch { /* opsional */ }
        }
        if (pageErrors.length) {
          for (const text of pageErrors.slice(0, 5)) errors.push('error JS: ' + text);
        }
      } catch (error) {
        errors.push('smoke: ' + String(error.message || error));
      }
      finish({errors, optionCount, frameCount, voUx, voHold, onboarding, paceTicks, ownScriptProbe, shareProbe, share360, wakeProbe, tap360});
    })();
  });
}

try {
  if (!(await waitForServer())) throw new Error('preview server tidak merespons di ' + baseUrl);
  let result = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const checked = await runBrowserChecks();
    if (checked.errors.length === 0) {
      result = checked;
      break;
    }
    if (attempt < 2) {
      console.error(`smoke-test: percobaan ${attempt} gagal, mencoba ulang:`);
      for (const error of checked.errors) console.error(' -', error);
    }
    if (attempt === 2) {
      console.error('smoke-test: GAGAL');
      for (const error of checked.errors) console.error(' -', error);
      process.exitCode = 1;
    }
  }
  if (result) {
    const voNote = result.voUx && result.voUx.pacing && result.voUx.pacing.after
      ? `, UX VO ${result.voUx.cards} kartu · pacing ${result.voUx.pacing.after}`
      : '';
    const holdNote = result.voHold && result.voHold.afterWindowRelease && result.voHold.afterWindowRelease.clipSec > 0
      ? `, tahan-rekam stop ${String(result.voHold.afterWindowRelease.clipSec.toFixed(1))} dtk · track.stop ${result.voHold.afterWindowRelease.stops}x · tap singkat ditolak`
      : '';
    const tickNote = result.paceTicks && result.paceTicks.after && result.paceTicks.before
      ? `, garis adegan ${result.paceTicks.before.map((v) => Math.round(v)).join('/')}% → ${result.paceTicks.after.map((v) => Math.round(v)).join('/')}%`
      : '';
    const tapNote = result.tap360 && result.tap360.beranda
      ? `, area ketuk 360px: ${Object.entries(result.tap360).map(([nama, m]) => `${nama} ${m.jumlahKecil}/${m.jumlahMini}`).join(' ')} (tombol<44/teks<12), tinggi ${result.tap360.beranda.tinggi}px, ${result.tap360.beranda.exception} pengecualian tertulis`
      : '';
    console.log(`smoke-test: OK (DOM render, ${result.optionCount} opsi, ${result.frameCount} frame ekspor${voNote}${holdNote}${tickNote}${tapNote}, tanpa error CSP/uncaught/console.error)`);
  }
} catch (error) {
  console.error('smoke-test: GAGAL —', error.message);
  process.exitCode = 1;
} finally {
  cleanup();
  finished = true;
}
