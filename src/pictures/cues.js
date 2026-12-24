// Cue suara mengikuti gambar tiap adegan. Format sama dengan
// buildDynamicSfxTimeline, jadi pratinjau dan ekspor memakai jalur audio lama.
import {isWhooshSfx, MAX_WHOOSH_PER_VIDEO} from '../audio/cue-rules.js';
import {seeded, stageFor} from './stage.js';

var DENSITY_LEVEL = { minimal: 1, balanced: 2, full: 3 };

// Bunyi = benda yang terlihat di gambar. Tidak ada latar yang tidak punya
// sumber di layar: burung hanya untuk pagi, jangkrik hanya untuk malam berbulan.
// Kunci boleh 'resep', 'resep/detail', atau 'resep/tempat'.
// Isi: [detik sejak adegan mulai, suara, volume, berkelanjutan?]
// Baris pertama selalu berbunyi; baris kedua hanya untuk pilihan Penuh.
var SOUNDS = {
  timer: [[0.5, 'pic_tick', 1, true], [0.35, 'pic_crank', 0.9]],
  wash: [[0.5, 'pic_water', 1, true], [1.2, 'pic_scrub', 0.9]],
  vegwash: [[0.5, 'pic_water', 1, true], [1.2, 'pic_leaf', 0.8]],
  'vegwash/dry': [[0.5, 'pic_scrub', 1], [1.3, 'pic_leaf', 0.8]],
  wipe: [[0.5, 'pic_scrub', 1], [1.3, 'pic_scrub', 0.8]],
  sweep: [[0.5, 'pic_broom', 1], [1.2, 'pic_broom', 0.9]],
  basket: [[0.55, 'pic_cloth', 1], [1.3, 'pic_rustle', 0.8]],
  'basket/toys': [[0.55, 'pic_blocks', 1], [1.4, 'pic_blocks', 0.8]],
  'basket/kitchen': [[0.55, 'pic_blocks', 1], [1.4, 'pic_leaf', 0.8]],
  list: [[0.5, 'pic_write', 1], [1.4, 'pic_write', 0.8]],
  calendar: [[0.5, 'pic_flip', 1], [1.2, 'pic_write', 0.8]],
  sort: [[0.5, 'pic_cloth', 1], [1.2, 'pic_rustle', 0.9]],
  fold: [[0.5, 'pic_rustle', 1], [1.2, 'pic_cloth', 0.9]],
  drink: [[0.7, 'pic_pour', 1], [2, 'pic_ceramic', 0.7]],
  shelf: [[0.5, 'pic_bottle', 1], [1.3, 'pic_ceramic', 0.8]],
  fridge: [[0.4, 'pic_fridge', 1], [1.3, 'pic_bottle', 0.7]],
  shop: [[0.5, 'pic_bag', 1], [1.3, 'pic_bottle', 0.7]],
  lunchbox: [[0.5, 'pic_lid', 1], [1.2, 'pic_lid', 0.8]],
  chop: [[0.5, 'pic_chop', 1, true]],
  cook: [[0.4, 'pic_sizzle', 1, true]],
  dish: [[0.5, 'pic_ceramic', 1], [1.3, 'pic_ceramic', 0.7]],
  veg: [[0.5, 'pic_leaf', 1], [1.2, 'pic_chop', 0.6, true]],
  spice: [[0.5, 'pic_grind', 1, true]],
  box: [[0.6, 'pic_lid', 1], [1.4, 'pic_lid', 0.8]],
  'box/label': [[0.6, 'pic_lid', 1], [1.4, 'pic_write', 0.8]],
  'box/tissue': [[0.6, 'pic_fold', 1], [1.4, 'pic_lid', 0.8]],
  money: [[0.5, 'pic_cash', 1], [1.3, 'pic_coins', 0.8]],
  'money/leak': [[0.5, 'pic_coins', 1], [1.3, 'pic_coins', 0.8]],
  'money/save': [[0.5, 'pic_coindrop', 1], [1.3, 'pic_coins', 0.8]],
  house: [[0.6, 'pic_door', 1], [1.4, 'pic_step', 0.7]],
  door: [[0.45, 'pic_door', 1], [1.3, 'pic_step', 0.8]],
  focus: [[0.5, 'pic_switch', 1]],
  place: [[0.5, 'pic_cloth', 0.9], [1.3, 'pic_blocks', 0.7]],
  'place/kitchen': [[0.5, 'pic_ceramic', 1], [1.3, 'pic_bottle', 0.7]],
  'place/laundry': [[0.5, 'pic_washer', 1, true], [1.4, 'pic_cloth', 0.7]],
  sunrise: [[0.4, 'pic_amb_birds', 0.8, true], [0.9, 'pic_cloth', 0.8]],
  sleep: [[0.5, 'pic_rustle', 0.8]],
  target: [[0.5, 'pic_arrow', 1]],
  school: [[0.5, 'pic_zip', 1], [1.3, 'pic_step', 0.8]],
  play: [[0.55, 'pic_blocks', 1], [1.4, 'pic_blocks', 0.8]],
  study: [[0.5, 'pic_write', 1], [1.4, 'pic_flip', 0.8]],
  praise: [[0.6, 'pic_metal', 1], [1.3, 'pic_paper', 0.7]],
  read: [[0.5, 'pic_flip', 1], [1.5, 'pic_flip', 0.8]],
  phone: [[0.5, 'pic_buzz', 1], [1.4, 'pic_tapscreen', 0.8]],
  'phone/off': [[0.5, 'pic_switch', 1]],
  'phone/mute': [[0.5, 'pic_switch', 1]],
  'phone/star': [[0.5, 'pic_tapscreen', 1]],
  'phone/check': [[0.5, 'pic_tapscreen', 1]],
  letter: [[0.5, 'pic_write', 1], [1.4, 'pic_paper', 0.8]],
  'letter/thanks': [[0.5, 'pic_fold', 1], [1.4, 'pic_write', 0.8]],
  voice: [[0.5, 'pic_tapscreen', 1]],
  photo: [[0.5, 'pic_shutter', 1], [1.2, 'pic_paper', 0.8]],
  'photo/delete': [[0.6, 'pic_crumple', 1]],
  folder: [[0.5, 'pic_paper', 1], [1.3, 'pic_paper', 0.8]],
  'folder/medicine': [[0.5, 'pic_pills', 1], [1.3, 'pic_paper', 0.8]],
  suitcase: [[0.5, 'pic_zip', 1], [1.4, 'pic_cloth', 0.8]],
  gift: [[0.5, 'pic_crumple', 1], [1.3, 'pic_paper', 0.8]],
  breath: [[0.4, 'pic_air', 1, true]],
  care: [[0.5, 'pic_leaf', 0.8]],
  rest: [[0.5, 'pic_rustle', 0.9], [1.5, 'pic_ceramic', 0.6]],
  'rest/skincare': [[0.5, 'pic_bottle', 0.9]],
  bookmark: [[0.5, 'pic_book', 1]],
  steps: [[0.5, 'pic_step', 1], [1.4, 'pic_step', 0.8]],
  route: [[0.5, 'pic_step', 1]],
  weekline: [[0.5, 'pic_cloth', 1]],
  balance: [[0.7, 'pic_metal', 0.8]],
  duty: [[0.5, 'pic_paper', 1], [1.3, 'pic_write', 0.8]],
  slots: [[0.5, 'pic_tick', 0.8, true]],
  review: [[0.6, 'pic_write', 1], [1.4, 'pic_paper', 0.8]],
  podium: [[0.6, 'pic_blocks', 0.9]],
  spotlight: [[0.5, 'pic_switch', 1], [1.2, 'pic_paper', 0.8]],
  pile: [[0.5, 'pic_paper', 1], [1.2, 'pic_book', 0.9]],
  reminder: [[0.5, 'pic_bell', 1]],
  lamp: [[0.5, 'pic_crank', 1]],
  moon: [[0.4, 'pic_amb_night', 0.9, true]],
  toybox: [[0.5, 'pic_blocks', 1], [1.4, 'pic_blocks', 0.8]],
  costume: [[0.5, 'pic_cloth', 1]],
  idea: [[0.5, 'pic_switch', 1]],
  gradcap: [[0.7, 'pic_book', 1]],
  pages: [[0.5, 'pic_flip', 1]],
  menu: [[0.5, 'pic_paper', 1], [1.3, 'pic_write', 0.8]],
  plate: [[0.5, 'pic_ceramic', 1], [1.3, 'pic_cutlery', 0.8]],
  cleanplate: [[0.6, 'pic_cutlery', 1]],
  jars: [[0.5, 'pic_bottle', 1], [1.3, 'pic_lid', 0.8]],
  hob: [[0.4, 'pic_boil', 1, true]],
  nook: [[0.5, 'pic_drawer', 1], [1.4, 'pic_book', 0.7]],
  receipt: [[0.5, 'pic_printer', 1], [1.5, 'pic_coins', 0.7]],
  crossout: [[0.7, 'pic_write', 1]],
  gauge: [[0.6, 'pic_coins', 0.9]],
  split: [[0.6, 'pic_coins', 1]],
  bills: [[0.5, 'pic_paper', 1], [1.3, 'pic_paper', 0.8]],
  snack: [[0.5, 'pic_bag', 1], [1.3, 'pic_coins', 0.7]],
  wait: [[0.5, 'pic_tick', 0.9, true], [1.4, 'pic_bag', 0.7]],
  bouquet: [[0.5, 'pic_leaf', 1], [1.2, 'pic_paper', 0.8]],
  balloons: [[0.6, 'pic_balloon', 1]],
  album: [[0.5, 'pic_flip', 1]],
  piles: [[0.5, 'pic_cloth', 1]],
  key: [[0.6, 'pic_key', 1], [1.6, 'pic_door', 0.7]],
  flood: [[0.5, 'pic_buzz', 1], [1.3, 'pic_buzz', 0.8]],
  clock: [[0.5, 'pic_tick', 1, true]],
  alarm: [[0.45, 'pic_alarm', 1]],
  storm: [[0.4, 'pic_amb_rain', 0.9, true]],
  pause: [[0.5, 'pic_tick', 0.7, true]],
  volume: [[0.6, 'pic_crank', 0.8]],
  candle: [[0.5, 'pic_match', 0.9]],
  template: [[0.5, 'pic_paper', 1], [1.2, 'pic_write', 0.8]],
  schoolgate: [[0.45, 'pic_metal', 0.9], [1.3, 'pic_step', 0.8]],
  kite: [[0.4, 'pic_amb_wind', 0.8, true], [0.9, 'pic_paper', 0.7]],
  tent: [[0.5, 'pic_zip', 1], [1.3, 'pic_cloth', 0.8]],
  blankets: [[0.45, 'pic_cloth', 1], [1.2, 'pic_rustle', 0.8]],
  flashlight: [[0.4, 'pic_switch', 1], [1.2, 'pic_bag', 0.7]],
  picnic: [[0.5, 'pic_rustle', 1], [1.3, 'pic_bottle', 0.7]],
  park: [[0.5, 'pic_leaf', 0.9], [1.3, 'pic_step', 0.8]],
  bottles: [[0.7, 'pic_pour', 1], [2, 'pic_bottle', 0.7]],
  trash: [[0.65, 'pic_crumple', 1], [1.4, 'pic_lid', 0.8]],
  watering: [[0.5, 'pic_water', 0.9, true]],
  garden: [[0.5, 'pic_sand', 0.9], [1.3, 'pic_leaf', 0.8]],
  pot: [[0.5, 'pic_ceramic', 0.9]],
  'pot/soil': [[0.6, 'pic_sand', 1], [1.4, 'pic_sand', 0.8]],
  'pot/seed': [[0.6, 'pic_shake', 1]],
  'pot/grow': [[0.6, 'pic_leaf', 0.9]],
  ramadhan: [[0.5, 'pic_match', 0.9]],
  mosque: [[0.6, 'pic_door', 0.7]],
  prayer: [[0.5, 'pic_cloth', 0.9], [1.3, 'pic_rustle', 0.7]],
  dates: [[0.5, 'pic_ceramic', 1], [1.1, 'pic_pour', 0.8]],
  market: [[0.5, 'pic_bag', 1], [1.3, 'pic_leaf', 0.8]],
  suhoor: [[0.6, 'pic_lid', 1], [1.5, 'pic_cutlery', 0.7]],
  ricecooker: [[0.5, 'pic_switch', 1], [1.2, 'pic_boil', 0.7, true]],
  iftar: [[0.6, 'pic_cutlery', 1], [1.4, 'pic_pour', 0.8]],
  halfday: [[0.5, 'pic_tick', 0.8, true]],
  mushaf: [[0.5, 'pic_book', 0.9]],
  'mushaf/open': [[0.5, 'pic_flip', 0.9]],
  charity: [[0.65, 'pic_coindrop', 1], [1.4, 'pic_coins', 0.7]],
  rantang: [[0.5, 'pic_metal', 1], [1.2, 'pic_lid', 0.8]],
  zakat: [[0.5, 'pic_sand', 1], [1.3, 'pic_bag', 0.7]],
  ricemeasure: [[0.6, 'pic_sand', 1], [1.6, 'pic_metal', 0.6]],
  shoes: [[0.5, 'pic_step', 1], [1.2, 'pic_step', 0.8]],
  ketupat: [[0.5, 'pic_leaf', 1], [1.3, 'pic_ceramic', 0.7]],
  cookies: [[0.5, 'pic_lid', 1], [1.3, 'pic_bottle', 0.7]],
  outfit: [[0.5, 'pic_cloth', 1], [1.2, 'pic_metal', 0.6]],
  iron: [[0.5, 'pic_air', 1, true], [1.3, 'pic_cloth', 0.7]],
  roadtrip: [[0.4, 'pic_engine', 1, true]],
  unplug: [[0.6, 'pic_switch', 1]],
  feast: [[0.5, 'pic_ceramic', 1], [1.3, 'pic_cutlery', 0.8]],
  boilpot: [[0.4, 'pic_boil', 1, true]],
  teatable: [[0.6, 'pic_pour', 1], [1.6, 'pic_ceramic', 0.8]],
  hamper: [[0.5, 'pic_crumple', 0.9], [1.3, 'pic_bottle', 0.7]],
  greet: [[0.45, 'pic_door', 1], [1.3, 'pic_step', 0.7]],
  donate: [[0.5, 'pic_blocks', 1], [1.3, 'pic_fold', 0.8]],
  'donate/books': [[0.5, 'pic_book', 1], [1.2, 'pic_fold', 0.8]],
  'donate/toys': [[0.5, 'pic_blocks', 1], [1.2, 'pic_fold', 0.8]],
  'donate/clothes': [[0.5, 'pic_cloth', 1], [1.2, 'pic_fold', 0.8]],
  deliver: [[0.55, 'pic_thump', 1], [1.3, 'pic_knock', 0.8]],
  toysort: [[0.6, 'pic_blocks', 1], [1.4, 'pic_blocks', 0.8]],
  toycheck: [[0.5, 'pic_roll', 1]],
  toywash: [[0.45, 'pic_water', 1, true], [1.2, 'pic_scrub', 0.8]],
  bookshelf: [[0.5, 'pic_drawer', 0.9], [1.3, 'pic_book', 0.8]],
  booksort: [[0.45, 'pic_book', 1], [1.2, 'pic_paper', 0.8]],
  favbooks: [[0.5, 'pic_thump', 1], [1.3, 'pic_flip', 0.7]],
  bookmend: [[0.5, 'pic_flip', 1], [1.3, 'pic_marker', 0.7]],
  smallshirt: [[0.5, 'pic_metal', 0.8], [1.2, 'pic_cloth', 0.8]],
  sizebox: [[0.5, 'pic_fold', 1], [1.2, 'pic_cloth', 0.8]],
  cardboard: [[0.5, 'pic_fold', 1], [1.2, 'pic_thump', 0.8]],
  boxhouse: [[0.6, 'pic_fold', 1], [1.3, 'pic_roll', 0.7]],
  drawcard: [[0.4, 'pic_marker', 1], [1.3, 'pic_write', 0.8]],
  scissors: [[0.5, 'pic_key', 0.8], [1.3, 'pic_paper', 0.8]],
  crayons: [[0.5, 'pic_marker', 1], [1.3, 'pic_write', 0.8]],
  apron: [[0.5, 'pic_cloth', 1], [1.3, 'pic_rustle', 0.8]],
  handwash: [[0.45, 'pic_water', 1, true]],
  mixbowl: [[0.45, 'pic_stir', 1], [1.3, 'pic_ceramic', 0.8]],
  oven: [[0.5, 'pic_crank', 0.9], [1.3, 'pic_tick', 0.7, true]],
  muffins: [[0.5, 'pic_ceramic', 1], [1.3, 'pic_paper', 0.7]],
  library: [[0.5, 'pic_book', 1], [1.3, 'pic_flip', 0.8]],
  totebag: [[0.5, 'pic_cloth', 1], [1.3, 'pic_bottle', 0.7]],
  journal: [[0.5, 'pic_book', 1], [1.3, 'pic_write', 0.8]],
  'journal/open': [[0.5, 'pic_paper', 1], [1.3, 'pic_leaf', 0.8]],
  bagwash: [[0.45, 'pic_scrub', 1], [1.3, 'pic_scrub', 0.8]],
  emptybag: [[0.5, 'pic_tumble', 1], [1.3, 'pic_paper', 0.8]],
  shoebrush: [[0.45, 'pic_broom', 1], [1.2, 'pic_scrub', 0.8]],
  drying: [[0.4, 'pic_amb_wind', 0.8, true], [0.9, 'pic_drop', 0.7]],
  puzzle: [[0.5, 'pic_blocks', 1], [1.3, 'pic_blocks', 0.8]],
  puzzlebox: [[0.5, 'pic_shake', 1], [1.2, 'pic_lid', 0.8]],
  swap: [[0.6, 'pic_roll', 1], [1.4, 'pic_blocks', 0.8]],
  nametag: [[0.6, 'pic_write', 1], [1.4, 'pic_paper', 0.8]],
  listen: [[0.5, 'pic_switch', 0.8]],
  neutral: [[0.5, 'pic_paper', 0.9]]
};
// Benda yang sama digambar dalam beberapa bentuk; bunyinya ikut bentuknya.
var BY_VARIANT = { list: ['pic_write', 'pic_paper', 'pic_chalk'], timer: ['pic_tick', 'pic_sand', 'pic_beep'] };
// Bahan yang sama boleh berganti gerakan supaya tidak terdengar berulang.
var FAMILY = [['pic_paper', 'pic_flip', 'pic_fold'], ['pic_rustle', 'pic_cloth', 'pic_shake'], ['pic_write', 'pic_marker'], ['pic_coins', 'pic_coindrop'], ['pic_blocks', 'pic_tumble', 'pic_roll'], ['pic_ceramic', 'pic_stir']];

export function soundsFor(plan) {
  return SOUNDS[plan.recipe + '/' + plan.detail] || SOUNDS[plan.recipe + '/' + plan.place] || SOUNDS[plan.recipe] || SOUNDS.neutral;
}
// Bunyi yang masuk akal untuk satu gambar (dipakai tes dan aransemen).
export function materialOf(sfx) {
  return FAMILY.filter(function (f) { return f.indexOf(sfx) !== -1; })[0] || [sfx];
}

// Gambar yang pantas diiringi hening.
var CALM = { breath: 3, pause: 3, moon: 3, sleep: 3, candle: 3, volume: 3, lamp: 2, rest: 2, spotlight: 2, care: 2, focus: 2, wait: 2, voice: 1, target: 1, gauge: 1, bookmark: 1, ramadhan: 3, mushaf: 3, prayer: 3, mosque: 2, listen: 3, halfday: 1 };
// Bunyi pendek paling panjang (detik); dipakai menjaga hening tetap bersih.
export var HIT_SEC = 0.85;
// Jeda tanpa suara sama sekali sebelum adegan penutup.
export var BREATH_MS = 550;

// Aransemen: satu bunyi benda per adegan tepat saat gambarnya muncul, transisi
// hanya di dua titik, dan dua hening sungguhan (sisa satu adegan tengah, lalu
// sesaat sebelum penutup). Di antaranya memang tidak ada latar tambahan.
// params: sama dengan renderPictureFrame ditambah {density, kit, soundSeed}
export function buildPictureCues(params) {
  return arrange(params).cues;
}
export function arrange(params) {
  var scenes = params.scenes;
  var kit = params.kit;
  var level = DENSITY_LEVEL[params.density] || 2;
  var lastIdx = scenes.length - 1;
  var end = scenes[lastIdx].endMs;
  var stage = stageFor(params);
  var rnd = seeded((params.seed || 1) * 131 + (params.soundSeed || 1) * 977 + kit.id.length * 13 + kit.id.charCodeAt(0));
  var whoosh = 0;
  var lastVoice = '';
  function voice(slot, allowWhoosh) {
    var ok = (kit.slots[slot] || []).concat(kit.slots.transSoft || []).filter(function (v) { return !isWhooshSfx(v) || (allowWhoosh && whoosh < MAX_WHOOSH_PER_VIDEO); });
    var main = ok.slice(0, 2).filter(function (v) { return v !== lastVoice; });
    var v = main[Math.floor(rnd() * main.length)] || ok[0] || 'soft_tap';
    if (isWhooshSfx(v)) whoosh += 1;
    lastVoice = v;
    return v;
  }
  // Adegan hening: yang gambarnya paling tenang, kalau seri dipilih acak.
  var quiet = 2;
  var best = -1;
  for (var q = 2; q < lastIdx; q++) {
    var score = (CALM[stage.plans[q].recipe] || 0) + rnd() * 0.9;
    if (score > best) {
      best = score;
      quiet = q;
    }
  }
  var span = scenes[quiet].endMs - scenes[quiet].startMs;
  var silences = [
    { from: scenes[quiet].startMs + Math.min(1450, span * 0.5), to: scenes[quiet].endMs },
    { from: scenes[lastIdx].startMs - BREATH_MS, to: scenes[lastIdx].startMs }
  ];
  var raw = [];
  function add(id, ms, sfx, prio, vol, sec, moment) {
    raw.push({ id: id, ms: ms, sfx: sfx, prio: prio, vol: vol, sec: sec, moment: moment });
  }
  var used = {};
  var before = '';
  // Pilih gerakan yang paling jarang dipakai dari bahan yang sama.
  function pick(sfx) {
    var best = materialOf(sfx).map(function (v) { return [v, (used[v] || 0) * 2 + (v === before ? 99 : 0) + rnd() * 0.9 + (v === sfx ? 0 : 0.5)]; }).sort(function (a, b) { return a[1] - b[1]; })[0][0];
    used[best] = (used[best] || 0) + 1;
    before = best;
    return best;
  }
  add('p-hook', 60, voice('hookClick', false), 1, 0.45, 0, 'Pembuka');
  var middle = quiet === 3 ? 3 : 4;
  stage.plans.forEach(function (plan, i) {
    var sc = scenes[i];
    var set = stage.sets[i];
    var dur = (sc.endMs - sc.startMs) / 1000;
    // Batas akhir bunyi adegan ini: hening yang menyusul atau pergantian adegan.
    var limit = i === quiet ? (silences[0].from - sc.startMs) / 1000 : i === lastIdx - 1 ? dur - BREATH_MS / 1000 : dur;
    if (i) add('p-in-' + i, sc.startMs, voice(i % 2 ? 'transWhip' : 'transFlip', true), i === 1 || i === middle ? 2 : 3, 0.4, 0, 'Transisi ' + set.enter);
    soundsFor(plan).forEach(function (s, j) {
      var at = Math.min(s[0], Math.max(0.2, limit - HIT_SEC));
      if (j && (level < 3 || at < s[0])) return;
      var sfx = pick(!j && BY_VARIANT[plan.recipe] ? BY_VARIANT[plan.recipe][set.variant] || s[1] : s[1]);
      add('p-' + i + '-' + j, sc.startMs + at * 1000 + rnd() * 30, sfx, j ? 3 : 1, s[2] * (j ? 0.6 : 0.85), s[3] ? Math.max(0.5, Math.min(2.2, limit - at - 0.1)) : 0, plan.recipe);
    });
  });
  add('p-cta', Math.min(end - 700, scenes[lastIdx].startMs + 1700), voice('ctaLock', false), 1, 0.7, 0, 'Penutup');
  raw.sort(function (a, b) { return a.ms - b.ms; });
  var out = [];
  var last = -999;
  raw.forEach(function (c) {
    if (c.prio > level) return;
    // Pemutar pratinjau menolak cue yang berjarak < 155 ms.
    var ms = Math.max(0, Math.round(Math.max(c.ms, last + 175)));
    if (ms > end - 180) return;
    // Tidak ada bunyi yang boleh bocor ke hening.
    var tail = c.id.slice(0, 4) === 'p-in' ? 260 : c.sec ? c.sec * 1000 : HIT_SEC * 1000;
    if (silences.some(function (s) { return ms + tail > s.from + 40 && ms < s.to; })) return;
    last = ms;
    out.push({
      id: c.id, ms: ms, sfx: c.sfx, moment: c.moment, kit: kit.id, volMul: Math.round(c.vol * (0.92 + rnd() * 0.16) * 100) / 100,
      durMul: Math.round((0.96 + rnd() * 0.16) * 100) / 100, pitchMul: Math.round((0.84 + rnd() * 0.2) * 100) / 100, pan: Math.round((rnd() * 0.4 - 0.2) * 100) / 100, bedSec: c.sec, soft: true
    });
  });
  return { cues: out, silences: silences };
}
