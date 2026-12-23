// Cue suara mengikuti gambar tiap adegan. Format sama dengan
// buildDynamicSfxTimeline, jadi pratinjau dan ekspor memakai jalur audio lama.
import {plansFor} from './render.js';

var DENSITY_LEVEL = { minimal: 1, balanced: 2, full: 3 };

// [detik sejak adegan mulai, suara, prioritas, volume, latar?]
// Prioritas 1 = selalu ada, 2 = Seimbang, 3 = hanya Penuh.
// latar = suara berkelanjutan sepanjang adegan.
var SOUNDS = {
  timer: [[0.35, 'pic_crank', 2, 0.9], [1.1, 'pic_tick', 1, 1, true]],
  wash: [[0.3, 'pic_water', 1, 1, true], [0.9, 'pic_scrub', 2, 1], [1.6, 'pic_scrub', 3, 0.9]],
  vegwash: [[0.3, 'pic_water', 1, 1, true], [1, 'pic_rustle', 3, 0.7]],
  wipe: [[0.35, 'pic_scrub', 1, 1], [1, 'pic_scrub', 2, 0.9], [1.6, 'pic_scrub', 3, 0.9]],
  sweep: [[0.35, 'pic_broom', 1, 1], [1.05, 'pic_broom', 2, 0.9], [1.75, 'pic_broom', 3, 0.9]],
  basket: [[0.6, 'pic_drop', 1, 1], [1.05, 'pic_drop', 2, 0.9], [1.5, 'pic_drop', 2, 0.9]],
  list: [[0.4, 'pic_write', 1, 1], [1, 'pic_check', 2, 1], [1.7, 'pic_check', 3, 1]],
  calendar: [[0.3, 'pic_paper', 2, 1], [0.7, 'pic_check', 1, 1], [1.05, 'pic_check', 2, 0.9]],
  sort: [[0.5, 'pic_rustle', 1, 1], [1.1, 'pic_rustle', 2, 0.9]],
  fold: [[0.4, 'pic_rustle', 1, 1], [1.1, 'pic_rustle', 2, 0.9]],
  drink: [[0.9, 'pic_pour', 1, 1]],
  shelf: [[0.35, 'pic_clink', 1, 0.9], [0.75, 'pic_clink', 2, 0.8], [1.2, 'pic_clink', 3, 0.8]],
  fridge: [[0.15, 'pic_thump', 1, 0.9], [0.7, 'pic_pop', 2, 0.9]],
  shop: [[0.4, 'pic_paper', 1, 1], [0.9, 'pic_drop', 2, 0.9]],
  lunchbox: [[0.35, 'pic_pop', 1, 1], [0.8, 'pic_pop', 2, 0.9]],
  chop: [[0.45, 'pic_chop', 1, 1, true]],
  cook: [[0.2, 'pic_sizzle', 1, 1, true], [1.1, 'pic_thump', 3, 0.5]],
  dish: [[0.35, 'pic_drop', 1, 0.9], [0.8, 'pic_pop', 2, 0.9]],
  veg: [[0.35, 'pic_pop', 1, 1], [0.75, 'pic_rustle', 2, 0.8]],
  spice: [[0.4, 'pic_grind', 1, 1, true]],
  box: [[0.7, 'pic_thump', 1, 0.8], [1.4, 'pic_paper', 2, 0.8]],
  money: [[0.4, 'pic_paper', 1, 1], [0.95, 'pic_clink', 2, 0.9], [1.4, 'pic_clink', 3, 0.8]],
  house: [[0.95, 'pic_pop', 1, 1]],
  door: [[0.35, 'pic_knock', 1, 1]],
  focus: [[0.3, 'pic_pop', 1, 0.8]],
  place: [[0.4, 'pic_pop', 1, 0.8], [1, 'pic_rustle', 3, 0.7]],
  sunrise: [[0.2, 'pic_rustle', 1, 0.9], [1, 'pic_clink', 3, 0.6]],
  sleep: [[0.4, 'pic_rustle', 1, 0.8]],
  target: [[0.4, 'pic_whoosh', 2, 0.9], [0.74, 'pic_thump', 1, 1]],
  school: [[0.35, 'pic_rustle', 2, 0.9], [0.7, 'pic_drop', 1, 1], [1.1, 'pic_drop', 3, 0.7]],
  play: [[0.55, 'pic_drop', 1, 0.9], [0.95, 'pic_drop', 2, 0.9], [1.4, 'pic_drop', 2, 0.9]],
  study: [[0.35, 'pic_write', 1, 1], [1.1, 'pic_write', 2, 0.9], [1.8, 'pic_check', 2, 1]],
  praise: [[0.35, 'pic_thump', 1, 0.7], [0.8, 'pic_pop', 1, 1], [1.2, 'pic_paper', 2, 0.8]],
  read: [[0.35, 'pic_paper', 1, 1], [1.4, 'pic_paper', 2, 0.8]],
  phone: [[0.3, 'pic_pop', 1, 1], [0.75, 'pic_pop', 2, 0.9], [1.2, 'pic_pop', 3, 0.8]],
  letter: [[0.35, 'pic_write', 1, 1], [1.1, 'pic_write', 2, 0.9], [1.7, 'pic_paper', 3, 0.8]],
  voice: [[0.35, 'pic_pop', 1, 1], [1, 'pic_rustle', 3, 0.6]],
  photo: [[0.35, 'pic_paper', 1, 1], [0.85, 'pic_paper', 2, 0.8], [1.3, 'pic_pop', 3, 0.8]],
  folder: [[0.4, 'pic_paper', 1, 1], [0.9, 'pic_paper', 2, 0.9], [1.55, 'pic_check', 2, 1]],
  suitcase: [[0.5, 'pic_rustle', 1, 1], [1, 'pic_rustle', 2, 0.9], [1.5, 'pic_thump', 2, 0.7]],
  gift: [[0.6, 'pic_paper', 1, 1], [0.95, 'pic_pop', 2, 1]],
  breath: [[0.2, 'pic_air', 1, 1, true]],
  care: [[0.3, 'pic_rustle', 2, 0.7], [0.85, 'pic_pop', 1, 1], [1.1, 'pic_pop', 2, 0.9]],
  rest: [[0.4, 'pic_rustle', 1, 0.9]],
  bookmark: [[0.45, 'pic_paper', 1, 1], [0.95, 'pic_pop', 2, 1]],
  neutral: [[0.35, 'pic_pop', 1, 1], [0.8, 'pic_write', 3, 0.7]]
};
var DRY_VEG = [[0.35, 'pic_scrub', 1, 1], [1.1, 'pic_scrub', 2, 0.9]];

export function buildPictureCues(scenes, title, density, kitId) {
  var level = DENSITY_LEVEL[density] || 2;
  var end = scenes[scenes.length - 1].endMs;
  var raw = [];
  plansFor(scenes, title).forEach(function (plan, i) {
    var sc = scenes[i];
    var dur = (sc.endMs - sc.startMs) / 1000;
    if (i) raw.push({ id: 'p-slide-' + i, ms: sc.startMs, sfx: 'pic_whoosh', prio: 2, vol: 0.7, sec: 0 });
    (plan.detail === 'dry' ? DRY_VEG : SOUNDS[plan.recipe] || SOUNDS.neutral).forEach(function (s, j) {
      // Adegan pendek: rapatkan jadwal supaya bunyi tidak lari ke adegan berikut.
      var at = s[0] * Math.min(1, dur / 2.4);
      raw.push({ id: 'p-' + i + '-' + j, ms: sc.startMs + at * 1000, sfx: s[1], prio: s[2], vol: s[3], sec: s[4] ? Math.max(0.4, dur - at - 0.15) : 0, moment: plan.recipe });
    });
  });
  raw.sort(function (a, b) { return a.ms - b.ms; });
  var out = [];
  var last = -999;
  raw.forEach(function (c) {
    if (c.prio > level) return;
    // Pemutar pratinjau menolak cue yang berjarak < 155 ms.
    var ms = Math.max(0, Math.round(Math.max(c.ms, last + 175)));
    if (ms > end - 180) return;
    last = ms;
    out.push({ id: c.id, ms: ms, sfx: c.sfx, moment: c.moment || 'Ganti gambar', kit: kitId, volMul: c.vol * 1.35, durMul: 1, pitchMul: 1, pan: 0, bedSec: c.sec });
  });
  return out;
}
