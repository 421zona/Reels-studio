// Uji pembaca naskah: gambar yang dipilih harus nyambung dengan teksnya.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {THEME_BANK} from '../src/data/themes.js';
import {planPictures, readCount} from '../src/pictures/read.js';

// Nama resep dibaca dari sumber: modul gambarnya butuh Canvas.
const src = (f) => fs.readFileSync(new URL('../src/pictures/' + f, import.meta.url), 'utf8');
const names = (text, from) => new Set([...text.slice(text.indexOf(from)).matchAll(/\b([a-z]+): /g)].map((m) => m[1]));
const RECIPE_NAMES = new Set([...names(src('recipes.js'), 'export var RECIPES'), ...names(src('recipes-life.js'), 'export var LIFE_RECIPES')]);
const CUE_NAMES = names(src('cues.js'), 'var SOUNDS');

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
test('semua adegan tema bawaan punya gambar sendiri, ID dan EN', () => {
  for (const t of THEME_BANK) for (const x of [t, en[t.id]]) {
    plan(x).forEach((p, i) => {
      assert.notEqual(p.recipe, 'neutral', `${t.id} adegan ${i + 1}`);
      assert.ok(RECIPE_NAMES.has(p.recipe), `${p.recipe} tidak ada gambarnya`);
      assert.ok(CUE_NAMES.has(p.recipe), `${p.recipe} tidak ada suaranya`);
    });
  }
});
test('naskah buatan pengguna tanpa judul tema', () => {
  const p = planPictures(['Dompet bocor terus?', 'Catat semua jajan.', 'Isi celengan tiap pagi.', 'Matikan notifikasi promo.', 'Tarik napas dulu sebelum checkout.', 'Bagikan ke teman.'], '');
  assert.equal(p.map((x) => x.recipe).join(' '), 'money list money phone breath phone');
  assert.deepEqual([p[0].detail, p[2].detail, p[3].detail, p[5].detail], ['leak', 'save', 'mute', 'share']);
});
test('naskah yang tidak dikenal → netral, bukan gambar karangan', () => {
  const p = planPictures(['Motor susah hidup?', 'Periksa businya.', 'Ganti oli mesin.', 'Panaskan mesin sebentar.', 'Kencangkan rantai roda.', 'Siap jalan lagi.'], '');
  assert.ok(p.every((x) => x.recipe === 'neutral'), p.map((x) => x.recipe).join(' '));
});
test('kata mirip tidak salah gambar', () => {
  const one = (s) => planPictures(['', s, '', '', '', ''], '')[1].recipe;
  assert.notEqual(one('Pilih menu utama minggu ini'), 'play');
  assert.equal(one('Save more on your next market trip'), 'shop');
  assert.notEqual(one('Group clothes by color'), 'phone');
});
test('naskah non-beres-beres tidak pernah memunculkan ruangan berantakan', () => {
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
