// Uji pembaca naskah: gambar yang dipilih harus nyambung dengan teksnya.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {activeSeasons, isPast, isSeasonal, seasonalOrder} from '../src/data/seasons.js';
import {findShariaForbiddenTerms} from '../src/qc/sharia.js';
import {THEME_BANK} from '../src/data/themes.js';
import {SOUND_MOTION_KITS} from '../src/audio/sound-kits.js';
import {isWhooshSfx} from '../src/audio/cue-rules.js';
import {MOTION_PRESET_ORDER} from '../src/motion/presets.js';
import {contrast} from '../src/pictures/color.js';
import {arrange, buildPictureCues, HIT_SEC, materialOf, soundsFor} from '../src/pictures/cues.js';
import {pictureKey, planPictures, readCount} from '../src/pictures/read.js';
import {LOOK_IDS, seeded, stageFor, TRANSITIONS} from '../src/pictures/stage.js';

// Nama resep dibaca dari sumber: modul gambarnya butuh Canvas.
const src = (f) => fs.readFileSync(new URL('../src/pictures/' + f, import.meta.url), 'utf8');
const names = (text, from) => new Set([...text.slice(text.indexOf(from)).matchAll(/\b([a-z]+): /g)].map((m) => m[1]));
const RECIPE_NAMES = new Set([...names(src('recipes.js'), 'export var RECIPES'), ...names(src('recipes-life.js'), 'export var LIFE_RECIPES'), ...names(src('recipes-scene.js'), 'export var SCENE_RECIPES'), ...names(src('recipes-season.js'), 'export var SEASON_RECIPES'), ...names(src('recipes-holiday.js'), 'export var HOLIDAY_RECIPES')]);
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
  'bank-06': 'place steps house timer focus place',
  'bank-14': 'place weekline calendar sort fold place',
  'bank-15': 'door focus basket wipe drink place',
  'bank-21': 'place timer wash wipe shelf sunrise',
  'bank-17': 'chop spice jars vegwash box fridge',
  'bank-28': 'veg box vegwash box box shop',
  'bank-26': 'storm pause breath volume voice care',
  'bank-13': 'balance duty list slots review phone',
  'bank-31': 'picnic park lunchbox bottles trash calendar',
  'bank-34': 'garden pot pot pot watering pot',
  'bank-48': 'toybox toysort toycheck toywash donate deliver',
  'bank-49': 'bookshelf booksort favbooks bookmend donate deliver',
  'bank-50': 'smallshirt donate piles fold sizebox deliver',
  'bank-51': 'cardboard boxhouse drawcard scissors crayons photo',
  'bank-52': 'apron menu handwash mixbowl oven muffins',
  'bank-53': 'library read clock favbooks totebag calendar',
  'bank-54': 'album journal journal crayons list schoolgate',
  'bank-55': 'bagwash calendar emptybag shoebrush drying school',
  'bank-56': 'phone puzzle puzzlebox puzzle drink moon',
  'bank-57': 'mushaf mushaf listen sunrise prayer steps',
  'bank-58': 'swap calendar play nametag phone care',
  'bank-38': 'iftar plate dates prayer dish cleanplate',
  'bank-40': 'mushaf calendar pages phone letter mushaf',
  'bank-42': 'zakat mosque shoes ricemeasure charity phone',
  'bank-45': 'roadtrip suitcase folder lunchbox unplug route'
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
test('satu video tidak pernah memakai gambar yang sama dua kali, ID dan EN', () => {
  for (const t of THEME_BANK) for (const x of [t, en[t.id]]) {
    const keys = plan(x).map(pictureKey);
    assert.equal(new Set(keys).size, 6, `${t.id}: ${keys.join(' ')}`);
  }
});
test('isi kardus donasi mengikuti naskah', () => {
  const box = (id) => plan(theme(id)).find((p) => p.recipe === 'donate').detail;
  assert.deepEqual(['bank-48', 'bank-49', 'bank-50'].map(box), ['toys', 'books', 'clothes']);
  const own = planPictures(['Rumah penuh barang?', 'Donasikan yang jarang dipakai.', '', '', '', ''], '');
  assert.deepEqual([own[1].recipe, own[1].detail], ['donate', '']);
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
// ---- Variasi: latar, komposisi, dan suara ----
const params = (id, style, motion, seed) => {
  const t = theme(id);
  const texts = [t.hook, t.mainMessage, ...t.steps, t.cta];
  return { title: t.title, style, motion, seed, scenes: texts.map((text, i) => ({ text, startMs: i * 3000, endMs: (i + 1) * 3000 })) };
};
const walls = (p) => stageFor(p).sets.map((s) => [s.wall, s.top, s.pattern, s.layout, s.enter].join(','));
test('latar tidak pernah sama di dua adegan berurutan, dan teks selalu terbaca', () => {
  for (const style of LOOK_IDS) for (let seed = 1; seed <= 60; seed++) {
    const sets = stageFor(params('bank-06', style, 'classic', seed)).sets;
    sets.forEach((s, i) => {
      if (i) assert.notEqual(s.wall, sets[i - 1].wall, style);
      assert.ok(contrast(s.txt, s.bg) >= 3, `${style} teks ${s.txt} di ${s.bg}`);
      assert.ok(s.em === s.txt || contrast(s.em, s.bg) >= 4.5, `${style} aksen ${s.em} di ${s.bg}`);
    });
  }
});
test('angka acak dan gaya mengubah panggung; angka yang sama mengulangnya persis', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) seen.add(walls(params('bank-06', 'warm', 'classic', seed)).join('|'));
  assert.ok(seen.size >= 39, String(seen.size));
  const first = new Set(LOOK_IDS.map((s) => walls(params('bank-06', s, 'classic', 5)).join('|')));
  assert.equal(first.size, LOOK_IDS.length);
  const a = walls(params('bank-06', 'neon', 'classic', 9));
  walls(params('bank-07', 'warm', 'classic', 2));
  assert.deepEqual(walls(params('bank-06', 'neon', 'classic', 9)), a);
});
test('semua gaya gerak punya transisi sendiri', () => {
  assert.deepEqual(Object.keys(TRANSITIONS).sort(), [...MOTION_PRESET_ORDER].sort());
});
test('gambar berulang di naskah pengguna memakai versi berbeda', () => {
  const texts = ['Catat dulu.', 'Tulis daftar isi dompet.', 'Pasang timer 5 menit.', 'Centang yang selesai.', 'Minum teh.', 'Bagikan ke teman.'];
  const p = { title: '', style: 'warm', motion: 'classic', seed: 3, scenes: texts.map((text, i) => ({ text, startMs: i * 3000, endMs: (i + 1) * 3000 })) };
  const lists = stageFor(p).plans.map((x, i) => [x.recipe, stageFor(p).sets[i].variant]).filter((x) => x[0] === 'list').map((x) => x[1]);
  assert.ok(lists.length >= 2);
  assert.equal(new Set(lists).size, lists.length);
});
test('suara lega: maksimal 10 bunyi, dua hening sungguhan tanpa bocor', () => {
  for (const kit of Object.values(SOUND_MOTION_KITS)) for (const t of THEME_BANK) for (let seed = 1; seed <= 6; seed++) {
    const { cues, silences } = arrange({ ...params(t.id, 'warm', 'classic', seed), density: 'balanced', kit, soundSeed: seed });
    assert.ok(cues.length <= 10, `${t.id} ${cues.length} bunyi`);
    assert.ok(silences[0].to - silences[0].from >= 1300 && silences[1].to - silences[1].from >= 500);
    for (const s of silences) for (const c of cues) {
      const to = c.ms + (c.bedSec ? c.bedSec * 1000 : c.id.startsWith('p-in') ? 260 : HIT_SEC * 1000);
      assert.ok(to <= s.from + 41 || c.ms >= s.to, `${t.id} ${kit.id} ${c.id} ${c.sfx} ${c.ms}-${to} masuk hening ${s.from}-${s.to}`);
    }
  }
});
test('bunyi = benda di gambar: tiap adegan berbunyi, tidak ada latar tanpa sumber', () => {
  const home = { pic_amb_birds: 'sunrise', pic_amb_rain: 'storm', pic_amb_night: 'moon', pic_amb_wind: 'kite drying' };
  for (const kit of Object.values(SOUND_MOTION_KITS)) for (const t of THEME_BANK) for (let seed = 1; seed <= 4; seed++) {
    const p = params(t.id, 'warm', 'classic', seed);
    const { plans } = stageFor(p);
    const cues = buildPictureCues({ ...p, density: 'balanced', kit, soundSeed: seed });
    const own = plans.map((x, i) => cues.find((c) => c.id === `p-${i}-0`));
    own.forEach((c, i) => {
      assert.ok(c, `${t.id} adegan ${i + 1} ${plans[i].recipe} bisu`);
      assert.ok(c.ms - p.scenes[i].startMs <= 750, `${t.id} ${c.sfx} telat`);
      if (!['list', 'timer'].includes(plans[i].recipe)) assert.ok(materialOf(soundsFor(plans[i])[0][1]).includes(c.sfx), `${plans[i].recipe} ${c.sfx}`);
      if (i) assert.notEqual(c.sfx, own[i - 1].sfx, `${t.id} ${c.sfx} dua kali berturut`);
    });
    cues.filter((c) => c.sfx.startsWith('pic_amb')).forEach((c) => assert.ok(home[c.sfx].split(' ').includes(c.moment), c.moment));
  }
});
test('paket suara dan acak suara mengubah bunyi, jarak antarbunyi aman', () => {
  const kits = Object.values(SOUND_MOTION_KITS);
  assert.ok(kits.length >= 9, String(kits.length));
  const foley = src('foley.js');
  const lists = new Set();
  for (const kit of kits) for (let soundSeed = 1; soundSeed <= 8; soundSeed++) for (const id of ['bank-06', 'bank-14', 'bank-17']) {
    const cues = buildPictureCues({ ...params(id, 'warm', 'classic', soundSeed), density: 'full', kit, soundSeed });
    if (id === 'bank-06') lists.add(cues.map((c) => c.sfx).join(' '));
    assert.ok(cues.filter((c) => isWhooshSfx(c.sfx)).length <= 2);
    cues.forEach((c, i) => {
      if (i) assert.ok(c.ms - cues[i - 1].ms >= 175, `${kit.id} ${c.id}`);
      if (c.sfx.startsWith('pic_')) assert.ok(foley.includes(`case '${c.sfx}'`), c.sfx);
    });
  }
  assert.ok(lists.size >= 60, String(lists.size));
});
test('tema musiman muncul sesuai tanggal, tanpa mengulang', () => {
  const at = (d) => new Date(`${d}T12:00:00`);
  assert.deepEqual(activeSeasons(at('2026-12-23')), ['libur', 'ramadhan', 'lebaran']);
  assert.deepEqual(activeSeasons(at('2027-01-20')), ['ramadhan', 'lebaran']);
  assert.deepEqual(activeSeasons(at('2027-02-12')), ['ramadhan', 'lebaran']);
  assert.equal(activeSeasons(at('2027-03-02'))[0], 'lebaran');
  assert.deepEqual(activeSeasons(at('2027-03-15')), ['lebaran']);
  assert.deepEqual(activeSeasons(at('2027-04-20')), []);
  assert.deepEqual(activeSeasons(at('2027-06-25')), ['libur']);
  for (const d of ['2026-12-23', '2027-03-15', '2027-04-20']) for (let seed = 1; seed <= 20; seed++) {
    const active = activeSeasons(at(d));
    const order = seasonalOrder(THEME_BANK, at(d), seeded(seed));
    assert.equal(new Set(order).size, order.length);
    assert.equal(order.length, THEME_BANK.filter((t) => !isSeasonal(t) || (active.includes(t.group) && !isPast(t, at(d)))).length);
    const first = order.slice(0, 8).filter((i) => isSeasonal(THEME_BANK[i])).length;
    assert.equal(first, { '2026-12-23': 4, '2027-03-15': 1, '2027-04-20': 0 }[d]);
    if (d === '2027-03-15') assert.ok(!order.some((i) => THEME_BANK[i].id === 'bank-42'), 'zakat fitrah setelah Lebaran');
  }
});
test('tidak ada unsur Natal atau tahun baru Masehi; tema bawaan lolos panduan', () => {
  for (const x of ['Selamat tahun baru', 'Happy New Year', 'Kado Natal', 'Christmas gift', 'Kembang api malam ini']) assert.ok(findShariaForbiddenTerms(x).length, x);
  for (const x of ['Tahun ajaran baru', 'Tahun baru Islam 1449', 'Santan untuk opor']) assert.deepEqual(findShariaForbiddenTerms(x), [], x);
  for (const t of THEME_BANK) for (const x of [t, en[t.id]]) assert.deepEqual(findShariaForbiddenTerms([x.title, x.hook, x.mainMessage, ...x.steps, x.cta].join(' ')), [], t.id);
});
console.log(`picture-test: ${n} kasus lolos`);
