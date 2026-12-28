// Tes penyaring kata terlarang (tanpa browser). Jalankan: npm run sharia-test
import assert from 'node:assert/strict';
import {findShariaForbiddenTerms} from '../src/qc/sharia.js';

let n = 0;
const uji = (nama, fn) => { fn(); n += 1; console.log('ok  - ' + nama); };

uji('naskah contoh pengguna dengan "tanpa musik" lolos', () => {
  const r = findShariaForbiddenTerms('Bisa bikin video otomatis? luar biasa. Faceless dan tanpa musik! Ini yang aku cari.');
  assert.deepEqual(r, []);
});

uji('bentuk penolakan tidak dianggap pelanggaran', () => {
  for (const s of [
    'video tanpa musik',
    'no music, no alcohol',
    'bebas rokok dan bebas judi',
    'bukan pesta',
    'bukan ulang tahun',
    'tidak ada musik',
    'tidak pakai lagu',
  ]) assert.deepEqual(findShariaForbiddenTerms(s), [], s);
});

uji('istilah terlarang tetap diblokir saat dipakai biasa', () => {
  assert.deepEqual(findShariaForbiddenTerms('video pakai musik'), ['musik']);
  assert.deepEqual(findShariaForbiddenTerms('promo minuman alkohol'), ['alkohol']);
  assert.deepEqual(findShariaForbiddenTerms('menang judi'), ['judi']);
  assert.deepEqual(findShariaForbiddenTerms('pesta ulang tahun'), ['ulang tahun', 'pesta']);
});

uji('kata terlarang tetap terdeteksi walau kalimat juga memuat penolakan', () => {
  assert.deepEqual(findShariaForbiddenTerms('tanpa rokok tapi pakai musik'), ['musik']);
});

uji('tahun baru Hijriah tetap dikecualikan', () => {
  assert.deepEqual(findShariaForbiddenTerms('tahun baru islam'), []);
});

console.log(`sharia-test: ${n} kasus lolos`);
