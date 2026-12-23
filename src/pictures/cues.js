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

// params: sama dengan renderPictureFrame ditambah {density, kit, soundSeed}
export function buildPictureCues(params) {
  var scenes = params.scenes;
  var kit = params.kit;
  var level = DENSITY_LEVEL[params.density] || 2;
  var end = scenes[scenes.length - 1].endMs;
  var stage = stageFor(params);
  var rnd = seeded((params.seed || 1) * 131 + (params.soundSeed || 1) * 977 + kit.id.length * 13 + kit.id.charCodeAt(0));
  var swap = rnd() < 0.5;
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
  var raw = [];
  stage.plans.forEach(function (plan, i) {
    var sc = scenes[i];
    var set = stage.sets[i];
    var dur = (sc.endMs - sc.startMs) / 1000;
    var night = plan.night || plan.recipe === 'sleep';
    if (i) raw.push({ id: 'p-in-' + i, ms: sc.startMs, sfx: voice(i % 2 ? 'transWhip' : 'transFlip', i === 1 || i === 4), prio: 2, vol: 0.8, sec: 0, moment: 'Transisi ' + set.enter });
    else raw.push({ id: 'p-hook', ms: 60, sfx: voice('hookClick', false), prio: 1, vol: 0.9, sec: 0, moment: 'Pembuka' });
    // Suasana disambung antar adegan; sedikit tumpang tindih supaya tidak putus.
    raw.push({ id: 'p-amb-' + i, ms: sc.startMs + 190, sfx: night ? AMBIENT.malam : AMBIENT[set.weather], prio: 1, vol: 0.75, sec: dur + (i < scenes.length - 1 ? 0.5 : -0.25), moment: 'Suasana', bed: true });
    var list = plan.detail === 'dry' ? DRY_VEG : SOUNDS[plan.recipe] || SOUNDS.neutral;
    list.forEach(function (s, j) {
      // Adegan pendek: rapatkan jadwal supaya bunyi tidak lari ke adegan berikut.
      var at = Math.max(0.42, s[0] * Math.min(1, dur / 2.4));
      var alt = TAPS[plan.recipe] && s[1] !== 'pic_check' ? TAPS[plan.recipe][set.variant] : swap ? SWAP[s[1]] || s[1] : s[1];
      if (plan.recipe === 'timer' && s[1] === 'pic_crank') alt = 'pic_crank';
      raw.push({ id: 'p-' + i + '-' + j, ms: sc.startMs + at * 1000 + rnd() * 40, sfx: KIT_SLOT[s[1]] ? voice(KIT_SLOT[s[1]], false) : alt, prio: s[2], vol: s[3], sec: s[4] ? Math.max(0.4, dur - at - 0.15) : 0, moment: plan.recipe });
    });
  });
  raw.push({ id: 'p-cta', ms: Math.min(end - 500, scenes[scenes.length - 1].startMs + 1900), sfx: voice('ctaLock', false), prio: 1, vol: 1, sec: 0, moment: 'Penutup' });
  raw.sort(function (a, b) { return a.ms - b.ms; });
  var out = [];
  var last = -999;
  raw.forEach(function (c) {
    if (c.prio > level) return;
    // Pemutar pratinjau menolak cue yang berjarak < 155 ms.
    var ms = Math.max(0, Math.round(Math.max(c.ms, last + 175)));
    if (ms > end - 180) return;
    last = ms;
    out.push({
      id: c.id, ms: ms, sfx: c.sfx, moment: c.moment, kit: kit.id, volMul: Math.round(c.vol * (c.bed ? 1 : 1.2 + rnd() * 0.25) * 100) / 100,
      durMul: Math.round((0.92 + rnd() * 0.2) * 100) / 100, pitchMul: Math.round((0.86 + rnd() * 0.3) * 100) / 100, pan: c.bed ? 0 : Math.round((rnd() * 0.5 - 0.25) * 100) / 100, bedSec: c.sec
    });
  });
  return out;
}
