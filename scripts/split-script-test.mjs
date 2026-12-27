// Tes pemecah naskah (tanpa browser). Jalankan: npm run script-test
import assert from 'node:assert/strict';
import {splitScriptToScenes} from '../src/lib/split-script.js';

let n = 0;
const uji = (nama, fn) => { fn(); n += 1; console.log('ok  - ' + nama); };

uji('enam baris masuk apa adanya, nomor dan bulatan dibuang', () => {
  const r = splitScriptToScenes('1. Jualan sepi?\n2) Cek foto produkmu\n- Pakai cahaya pagi\n• Satu latar polos\nAdegan 5: Tulis harga jelas\nSimpan untuk besok.');
  assert.deepEqual(r.scenes, ['Jualan sepi?', 'Cek foto produkmu', 'Pakai cahaya pagi', 'Satu latar polos', 'Tulis harga jelas', 'Simpan untuk besok.']);
  assert.deepEqual([r.leftover, r.empty, r.long], [[], [], []]);
});
uji('satu paragraf dipecah per kalimat', () => {
  const r = splitScriptToScenes('Rapat lama? Tulis tujuannya dulu. Batasi 30 menit. Catat keputusan. Kirim ringkasan. Coba besok pagi!');
  assert.equal(r.scenes[0], 'Rapat lama?');
  assert.equal(r.scenes[5], 'Coba besok pagi!');
  assert.equal(r.empty.length, 0);
});
uji('kalimat lebih dari enam: penutup tetap kalimat terakhir, sisanya dilaporkan', () => {
  const r = splitScriptToScenes('A satu.\nB dua.\nC tiga.\nD empat.\nE lima.\nF enam.\nG tujuh.\nH delapan.');
  assert.equal(r.scenes[5], 'H delapan.');
  assert.deepEqual(r.leftover, ['F enam.', 'G tujuh.']);
});
uji('kalimat panjang dipotong di koma atau kata sambung', () => {
  const r = splitScriptToScenes('Bekal anak sering tidak habis karena menunya itu-itu saja setiap hari. Siapkan tiga pilihan di malam hari, lalu biarkan anak memilih sendiri. Simpan daftar ini.');
  assert.ok(r.scenes.filter(Boolean).length >= 5, JSON.stringify(r.scenes));
  assert.equal(r.scenes[5], 'Simpan daftar ini.');
});
uji('naskah pendek: adegan kosong dilaporkan, tidak dikarang', () => {
  const r = splitScriptToScenes('Mulai dari satu laci.');
  assert.deepEqual(r.scenes, ['Mulai dari satu laci.', '', '', '', '', '']);
  assert.deepEqual(r.empty, [1, 2, 3, 4, 5]);
});
uji('kosong, spasi, dan bukan teks aman', () => {
  for (const x of ['', '   \n ', null, undefined]) assert.equal(splitScriptToScenes(x).empty.length, 6);
});
uji('adegan lebih dari 6 kata ditandai', () => {
  const r = splitScriptToScenes('a\nsatu dua tiga empat lima enam tujuh\nc\nd\ne\nf');
  assert.deepEqual(r.long, [1]);
});
uji('tidak ada kata yang hilang selain tanda potong', () => {
  const asal = 'Stok barang berantakan, pesanan jadi telat. Hitung stok tiap Senin, lalu tulis di satu buku. Pisahkan yang laris dan yang lambat. Coba pekan ini.';
  const r = splitScriptToScenes(asal);
  const kata = (s) => s.toLowerCase().replace(/[.,!?;:]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
  assert.equal(kata(r.scenes.concat(r.leftover).join(' ')), kata(asal));
});
console.log(`script-test: ${n} kasus lolos`);
