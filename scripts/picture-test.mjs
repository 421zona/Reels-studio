// Uji pembaca naskah: gambar yang dipilih harus nyambung dengan teksnya.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {THEME_BANK} from '../src/data/themes.js';
import {planPictures, readCount} from '../src/pictures/read.js';

let n = 0;
function test(name, fn) {
  fn();
  n += 1;
  console.log('ok  - ' + name);
}
const en = JSON.parse(fs.readFileSync(new URL('../src/i18n/en.json', import.meta.url))).themes;
const plan = (t) => planPictures([t.hook, t.mainMessage, ...t.steps, t.cta], t.title);
const theme = (id) => THEME_BANK.find((t) => t.id === id);
const recipes = (t) => plan(t).map((p) => p.recipe).join(' ');

const EXPECT = {
  'bank-06': 'place list house timer focus place',
  'bank-14': 'place calendar calendar sort fold place',
  'bank-15': 'door focus basket wipe drink place',
  'bank-21': 'place timer wash wipe shelf place',
  'bank-17': 'chop spice spice vegwash box place',
  'bank-28': 'veg box vegwash box box shop',
};
for (const [id, want] of Object.entries(EXPECT)) {
  test(`${id}: gambar sesuai naskah, ID dan EN sama`, () => {
    assert.equal(recipes(theme(id)), want);
    assert.equal(recipes(en[id]), want);
  });
}
test('naskah kotor → tempat kotor, adegan penutup selalu bersih', () => {
  const p = planPictures(['Dapur kotor? Beres 10 menit.', 'Fokus ke satu titik dulu.', 'Pasang timer 10 menit.', 'Cuci piring dulu.', 'Lap meja sampai bersih.', 'Dapur beres! Simpan untuk besok.'], '');
  assert.equal(p.map((x) => x.recipe).join(' '), 'place focus timer wash wipe place');
  assert.ok(p.every((x) => x.place === 'kitchen'));
  assert.equal(p[0].dirty, true);
  assert.equal(p[5].dirty, false);
  assert.equal(p[2].count, 10);
});
test('naskah di luar kosakata → netral, tidak pernah ruangan berantakan', () => {
  for (const id of ['bank-26', 'bank-16', 'bank-11', 'bank-20']) {
    for (const p of plan(theme(id))) {
      assert.notEqual(p.recipe, 'place', id);
      assert.equal(p.dirty, false, id);
    }
  }
});
test('teks kosong atau aneh tidak bikin gagal', () => {
  assert.equal(planPictures([], '').length, 6);
  assert.equal(planPictures(['', null, '???', '12', '😀', undefined], null).length, 6);
});
test('angka hanya diambil kalau memang tertulis', () => {
  assert.equal(readCount('timer', 'Pasang timer dulu'), 0);
  assert.equal(readCount('timer', 'Set a quick 20-minute timer'), 20);
  assert.equal(readCount('list', 'Masak 15 menit'), 0);
  assert.equal(readCount('list', 'Susun 5 menu'), 5);
});
console.log(`picture-test: ${n} kasus lolos`);
