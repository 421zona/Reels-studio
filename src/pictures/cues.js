// Cue suara mengikuti gambar tiap adegan. Format sama dengan
// buildDynamicSfxTimeline, jadi pratinjau dan ekspor memakai jalur audio lama.
import {isWhooshSfx, MAX_WHOOSH_PER_VIDEO} from '../audio/cue-rules.js';
import {seeded, stageFor} from './stage.js';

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
  steps: [[0.5, 'pic_drop', 1, 0.9], [1.3, 'pic_check', 3, 0.8]],
  route: [[0.4, 'pic_write', 1, 0.8]],
  weekline: [[0.5, 'pic_rustle', 1, 0.9]],
  balance: [[1.4, 'pic_thump', 1, 0.8]],
  duty: [[0.5, 'pic_paper', 1, 0.9], [1.3, 'pic_paper', 3, 0.7]],
  slots: [[0.5, 'pic_tick', 1, 0.7, true]],
  review: [[1.3, 'pic_check', 1, 0.9]],
  podium: [[1.1, 'pic_drop', 1, 0.9]],
  spotlight: [[0.5, 'pic_paper', 1, 0.8]],
  pile: [[0.45, 'pic_paper', 1, 0.9], [1, 'pic_paper', 3, 0.8]],
  reminder: [[0.5, 'pic_check', 1, 0.8]],
  lamp: [[0.5, 'pic_crank', 1, 0.7]],
  moon: [[0.6, 'pic_air', 1, 0.6, true]],
  toybox: [[0.45, 'pic_thump', 1, 0.8], [1.2, 'pic_drop', 3, 0.8]],
  costume: [[0.5, 'pic_rustle', 1, 0.9]],
  idea: [[0.6, 'pic_check', 1, 0.9]],
  gradcap: [[1.1, 'pic_thump', 1, 0.8]],
  pages: [[0.45, 'pic_paper', 1, 0.9]],
  menu: [[0.45, 'pic_write', 1, 0.8]],
  plate: [[0.5, 'pic_clink', 1, 0.8]],
  cleanplate: [[0.6, 'pic_clink', 1, 0.8]],
  jars: [[0.6, 'pic_pour', 1, 0.8]],
  hob: [[0.5, 'pic_clink', 1, 0.7]],
  nook: [[0.5, 'pic_thump', 1, 0.7]],
  receipt: [[0.45, 'pic_paper', 1, 1], [1.4, 'pic_clink', 3, 0.7]],
  crossout: [[1, 'pic_write', 1, 0.9]],
  gauge: [[0.5, 'pic_crank', 1, 0.8]],
  split: [[0.7, 'pic_clink', 1, 0.8]],
  bills: [[0.5, 'pic_paper', 1, 0.9]],
  snack: [[0.5, 'pic_pop', 1, 0.8], [1.2, 'pic_clink', 3, 0.7]],
  wait: [[0.7, 'pic_tick', 1, 0.8, true]],
  bouquet: [[0.5, 'pic_rustle', 1, 0.8]],
  balloons: [[0.6, 'pic_pop', 1, 0.8]],
  album: [[0.5, 'pic_paper', 1, 0.9]],
  piles: [[0.5, 'pic_rustle', 1, 0.8]],
  key: [[0.8, 'pic_crank', 1, 0.8]],
  flood: [[0.45, 'pic_pop', 1, 0.9], [0.85, 'pic_pop', 3, 0.8]],
  clock: [[0.5, 'pic_tick', 1, 0.8, true]],
  alarm: [[0.45, 'pic_crank', 1, 0.8]],
  storm: [[0.45, 'pic_amb_rain', 1, 0.8, true]],
  pause: [[0.6, 'pic_tick', 1, 0.6, true]],
  volume: [[0.6, 'pic_crank', 1, 0.7]],
  candle: [[0.6, 'pic_air', 1, 0.5, true]],
  template: [[0.5, 'pic_write', 1, 0.8]],
  neutral: [[0.35, 'pic_pop', 1, 1], [0.8, 'pic_write', 3, 0.7]]
};
var DRY_VEG = [[0.35, 'pic_scrub', 1, 1], [1.1, 'pic_scrub', 2, 0.9]];

// Bunyi umum (muncul, centang, jatuh) diambil dari paket suara yang aktif,
// bunyi khas benda (air, wajan, pisau) tetap dari gambar.
var KIT_SLOT = { pic_pop: 'bubblePop', pic_check: 'counterLock', pic_drop: 'barLand', pic_thump: 'balanceSettle' };
// Dua warna untuk bunyi khas yang sering terdengar.
var SWAP = { pic_paper: 'pic_flip', pic_rustle: 'pic_cloth', pic_write: 'pic_chalk' };
var TAPS = { list: ['pic_write', 'pic_paper', 'pic_chalk'], timer: ['pic_tick', 'pic_sand', 'pic_beep'], calendar: ['pic_paper', 'pic_flip'] };
var AMBIENT = { cerah: 'pic_amb_birds', hujan: 'pic_amb_rain', angin: 'pic_amb_wind', sore: 'pic_amb_dusk', malam: 'pic_amb_night' };

// Gambar yang pantas diiringi hening.
var CALM = { breath: 3, pause: 3, moon: 3, sleep: 3, candle: 3, volume: 3, lamp: 2, rest: 2, spotlight: 2, care: 2, focus: 2, wait: 2, voice: 1, target: 1, gauge: 1, bookmark: 1 };
var MAX_SFX_BEDS = 2;
// Jeda tanpa suara sama sekali sebelum adegan penutup.
export var BREATH_MS = 550;

// Aransemen: satu bunyi khas per adegan, transisi hanya di dua titik, suasana
// tipis yang datang dan pergi, dan dua hening sungguhan (satu adegan tengah,
// lalu sesaat sebelum penutup) supaya bunyi berikutnya terasa.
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
  var swap = rnd() < 0.5;
  var whoosh = 0;
  var beds = 0;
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
    { from: scenes[quiet].startMs, to: scenes[quiet].startMs + Math.min(1900, span * 0.6) },
    { from: scenes[lastIdx].startMs - BREATH_MS, to: scenes[lastIdx].startMs }
  ];
  var raw = [];
  function add(id, ms, sfx, prio, vol, sec, moment, amb) {
    raw.push({ id: id, ms: ms, sfx: sfx, prio: prio, vol: vol, sec: sec, moment: moment, amb: !!amb });
  }
  function ambience(id, from, to, i) {
    var night = stage.plans[i].night || stage.plans[i].recipe === 'sleep';
    if (to - from > 900) add(id, from, night ? AMBIENT.malam : AMBIENT[stage.sets[i].weather], 1, 0.4, (to - from) / 1000, 'Suasana', true);
  }
  ambience('p-amb-a', 240, silences[0].from - 80, 0);
  // Setelah hening, suasana kembali hanya sampai jeda sebelum penutup.
  ambience('p-amb-b', silences[0].to + 500, silences[1].from - 60, quiet);
  // Penutup terasa hangat lagi, lalu memudar sebelum video selesai.
  ambience('p-amb-c', scenes[lastIdx].startMs + 240, end - 350, lastIdx);
  add('p-hook', 60, voice('hookClick', false), 1, 0.6, 0, 'Pembuka');
  var middle = quiet === 4 ? 2 : 4;
  stage.plans.forEach(function (plan, i) {
    var sc = scenes[i];
    var set = stage.sets[i];
    var dur = (sc.endMs - sc.startMs) / 1000;
    if (i && i !== quiet) add('p-in-' + i, sc.startMs, voice(i % 2 ? 'transWhip' : 'transFlip', true), i === 1 || i === middle ? 2 : 3, 0.5, 0, 'Transisi ' + set.enter);
    var list = plan.detail === 'dry' ? DRY_VEG : SOUNDS[plan.recipe] || SOUNDS.neutral;
    // Bunyi khas utama saja; lapisan kedua hanya untuk pilihan Penuh.
    var main = list.filter(function (s) { return s[2] === 1; })[0] || list[0];
    [main].concat(list.filter(function (s) { return s !== main; }).slice(0, 1)).forEach(function (s, j) {
      // Adegan pendek: rapatkan jadwal supaya bunyi tidak lari ke adegan berikut.
      var at = Math.max(0.5, s[0] * Math.min(1, dur / 2.4));
      if (i === quiet) at = Math.max(at, (silences[0].to - sc.startMs) / 1000 + 0.05 + j * 0.5);
      var room = dur - at - (i === lastIdx - 1 ? BREATH_MS / 1000 + 0.05 : 0.2);
      if (room < 0.15) return;
      var alt = TAPS[plan.recipe] && s[1] !== 'pic_check' ? TAPS[plan.recipe][set.variant] : swap ? SWAP[s[1]] || s[1] : s[1];
      if (plan.recipe === 'timer' && s[1] === 'pic_crank') alt = 'pic_crank';
      var bed = !!s[4];
      if (bed && !j && beds >= MAX_SFX_BEDS) {
        bed = false;
        alt = 'pic_pop';
      }
      if (bed && !j) beds += 1;
      add('p-' + i + '-' + j, sc.startMs + at * 1000 + rnd() * 40, KIT_SLOT[alt] ? voice(KIT_SLOT[alt], false) : alt, j ? 3 : 1, s[3] * (j ? 0.55 : 0.75), bed ? Math.max(0.4, Math.min(1.9, room)) : 0, plan.recipe);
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
    // Bunyi pendek ikut menjaga hening: 260 ms terakhirnya tidak boleh bocor.
    if (!c.amb && silences.some(function (s) { return ms > s.from - 260 && ms < s.to; })) return;
    last = ms;
    out.push({
      id: c.id, ms: ms, sfx: c.sfx, moment: c.moment, kit: kit.id, volMul: Math.round(c.vol * (c.amb ? 1 : 0.92 + rnd() * 0.16) * 100) / 100,
      durMul: Math.round((0.96 + rnd() * 0.16) * 100) / 100, pitchMul: Math.round((0.84 + rnd() * 0.2) * 100) / 100, pan: c.amb ? 0 : Math.round((rnd() * 0.4 - 0.2) * 100) / 100, bedSec: c.sec, soft: true
    });
  });
  return { cues: out, silences: silences };
}
