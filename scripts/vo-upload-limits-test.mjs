// Tes batas unggah VO di browser nyata: file palsu .mp3 (teks), file 30 MB,
// dan audio 150 dtk harus ditolak dengan pesan; state VO lama tetap utuh.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findBrowser } from './find-browser.mjs';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '..', 'dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function writeWav(file, seconds, sampleRate = 8000) {
  const samples = Math.round(seconds * sampleRate);
  const dataBytes = samples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  fs.writeFileSync(file, buf);
}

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
  } catch (_) {
    res.writeHead(500);
    res.end('error');
  }
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vo-limits-'));
const validPath = path.join(tmp, 'lama.wav');
const bigPath = path.join(tmp, 'besar-30mb.mp3');
const longPath = path.join(tmp, 'panjang-150dtk.wav');
writeWav(validPath, 8);
writeWav(longPath, 150);
fs.writeFileSync(bigPath, Buffer.alloc(30 * 1024 * 1024));

let browser = null;
let passed = 0;
const expectedName = 'lama.wav';

function listen() {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

async function main() {
  const port = await listen();
  const baseUrl = `http://127.0.0.1:${port}/`;
  // Browser: CHROME_BIN → Chrome/Chromium sistem → chromium Playwright,
  // memakai deteksi yang sama dengan scripts/smoke-test.mjs.
  const chrome = findBrowser();
  if (!chrome) {
    console.error('vo-upload-test: browser tidak ditemukan. Set CHROME_BIN ke path Chrome/Chromium.');
    process.exit(1);
  }
  browser = await chromium.launch({ executablePath: chrome });
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width: 390, height: 844 },
    acceptDownloads: true
  });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(baseUrl)) return route.continue();
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* blocked */' });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  await page.goto(baseUrl + '?debug=frame', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.__debugTimeline === 'function', null, { timeout: 20000 });
  const beforeTotal = await page.evaluate(() => window.__debugTimeline().totalMs);

  // State VO lama: unggah WAV 8 dtk yang valid.
  await page.setInputFiles('#narrationFileInput', validPath);
  await page.waitForFunction(
    (prev) => {
      const n = document.getElementById('narrationStatusName');
      return n && n.textContent.startsWith('lama.wav') && window.__debugTimeline().totalMs !== prev;
    },
    beforeTotal,
    { timeout: 30000 }
  );
  const oldTotal = await page.evaluate(() => window.__debugTimeline().totalMs);
  const oldName = await page.evaluate(() => document.getElementById('narrationStatusName').textContent);
  assert.ok(oldName.startsWith(expectedName), `nama VO lama: ${oldName}`);
  console.log(`ok 1 – VO lama siap: ${oldName} (total ${oldTotal} ms)`);
  passed++;

  async function expectReject(payload, expectedText, label) {
    await page.setInputFiles('#narrationFileInput', payload);
    await page.waitForFunction(
      (needle) => {
        const s = document.getElementById('voRecordStatus');
        return s && s.textContent.includes(needle);
      },
      expectedText,
      { timeout: 30000 }
    );
    const state = await page.evaluate(() => {
      const status = document.getElementById('voRecordStatus');
      const replay = document.getElementById('voReplayBtn');
      const name = document.getElementById('narrationStatusName');
      return {
        status: status ? status.textContent : '',
        statusClass: status ? status.className : '',
        name: name ? name.textContent : '',
        total: window.__debugTimeline().totalMs,
        replayHidden: replay ? !!replay.hidden : true,
        replayDisabled: replay ? !!replay.disabled : true
      };
    });
    assert.ok(state.status.includes(expectedText), `${label}: pesan "${state.status}"`);
    assert.ok(state.statusClass.includes('is-error'), `${label}: kelas error`);
    assert.ok(state.name.startsWith(expectedName), `${label}: nama VO lama berubah jadi "${state.name}"`);
    assert.equal(state.total, oldTotal, `${label}: total durasi berubah`);
    assert.equal(state.replayHidden, false, `${label}: tombol Dengar hilang`);
    assert.equal(state.replayDisabled, false, `${label}: tombol Dengar nonaktif`);
    console.log(`ok – ${label}: "${state.status.trim()}" · VO lama utuh (${state.name})`);
    passed++;
  }

  await expectReject(
    { name: 'palsu.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ini teks biasa, bukan audio') },
    'File audio tidak bisa dibaca.',
    'file palsu .mp3 berisi teks'
  );
  await expectReject(bigPath, 'Ukuran file lebih dari 25 MB.', 'file 30 MB');
  await expectReject(longPath, 'Durasi audio lebih dari 120 detik.', 'audio 150 dtk');
  await expectReject(
    { name: 'teks.mp3', mimeType: 'text/plain', buffer: Buffer.from('bukan audio') },
    'Format tidak didukung.',
    'tipe bukan audio/*'
  );

  // Pesan bahasa Inggris.
  await page.locator('[data-lang-btn="en"]:visible').first().click();
  await page.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 10000 });
  await expectReject(
    { name: 'palsu.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('text only') },
    'Could not read the audio file.',
    'pesan en file palsu'
  );

  assert.deepEqual(errors, [], 'pageerror: ' + errors.join(' | '));
  console.log(`\nvo-upload-limits-test: ${passed} kasus lolos`);
}

try {
  await main();
} catch (err) {
  console.error('vo-upload-limits-test: GAGAL');
  console.error(err && err.stack ? err.stack : String(err));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tmp, { recursive: true, force: true });
}
