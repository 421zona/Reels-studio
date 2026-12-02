// Verifikasi artefak build Reel Studio — dijalankan di CI setelah `npm run build`.
// Ini pemeriksaan statis terhadap dist/, bukan pengganti smoke test browser.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const sourceHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const distHtml = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

// 1. CSP: tidak ada 'unsafe-inline' pada script-src, dan hash bootstrap masih sesuai sumber.
const csp = distHtml.match(/content-security-policy"\s+content="([^"]+)"/i)?.[1] ?? '';
const scriptSrc = csp.match(/script-src([^;]*)/)?.[1] ?? '';
check(csp.length > 0, 'CSP meta tidak ditemukan di dist/index.html');
check(!scriptSrc.includes("'unsafe-inline'"), "script-src masih mengandung 'unsafe-inline'");
const bootstrap = sourceHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1];
check(Boolean(bootstrap), 'bootstrap inline tidak ditemukan di index.html');
if (bootstrap) {
  const hash = crypto.createHash('sha256').update(bootstrap, 'utf8').digest('base64');
  check(scriptSrc.includes(`'sha256-${hash}'`), 'hash SHA-256 bootstrap tidak cocok dengan CSP di dist');
  const distBootstrap = distHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  check(Boolean(distBootstrap), 'bootstrap inline tidak ditemukan di dist/index.html');
  if (distBootstrap) {
    const distHash = crypto.createHash('sha256').update(distBootstrap, 'utf8').digest('base64');
    check(scriptSrc.includes(`'sha256-${distHash}'`), 'hash CSP tidak cocok dengan bootstrap setelah minifikasi HTML');
  }
}

// 2. SRI GoatCounter: hash resmi versi terpin, sama di sumber dan artefak.
const SRI = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
check(sourceHtml.includes(`integrity="${SRI}"`), 'SRI GoatCounter tidak ada di index.html');
check(distHtml.includes(`integrity="${SRI}"`), 'SRI GoatCounter tidak ada di dist/index.html');

// 3. Analitik harus https eksplisit, bukan URL protocol-relative.
check(!sourceHtml.includes('src="//gc.zgo.at/'), 'URL GoatCounter masih protocol-relative');
check(sourceHtml.includes('src="https://gc.zgo.at/count.v5.js"'), 'URL GoatCounter https tidak ditemukan');

// 4. Tidak boleh ada kredensial atau variabel lingkungan bocor ke artefak publik.
check(!/GEMINI_API_KEY|MY_APP_URL|MY_GEMINI_API_KEY/.test(distHtml), 'placeholder kredensial bocor ke dist');
const jsAssets = fs.readdirSync(path.join(root, 'dist/assets')).filter((f) => f.endsWith('.js'));
check(jsAssets.length > 0, 'tidak ada bundle JS di dist/assets');
for (const asset of jsAssets) {
  const code = fs.readFileSync(path.join(root, 'dist/assets', asset), 'utf8');
  check(!/GEMINI_API_KEY|MY_APP_URL/.test(code), `placeholder kredensial bocor ke ${asset}`);
}

// 5. Aplikasi harus dimuat dari file eksternal, bukan script inline raksasa.
check(sourceHtml.includes('src="./src/studio.js"'), 'src/studio.js tidak direferensikan dari index.html');
const inline = [...sourceHtml.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => m[2].length > 2000);
check(inline.length === 0, 'masih ada script inline besar di index.html');

if (errors.length) {
  console.error('verify-build: GAGAL');
  for (const error of errors) console.error(' -', error);
  process.exit(1);
}
console.log('verify-build: OK (CSP, SRI, https, tanpa kredensial, bundle eksternal)');
