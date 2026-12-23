// Panggung: suasana satu video (warna, latar, komposisi, transisi, cuaca)
// diturunkan dari gaya visual, gaya gerak, dan satu angka acak. Murni, jadi
// pratinjau, ekspor, suara, dan tes selalu membaca panggung yang sama.
import {contrast, luminance, mix} from './color.js';
import {ALIKE, pictureKey, planPictures} from './read.js';

// Satu palet per gaya visual. walls = dinding tiap adegan, tops = meja/lantai.
var LOOKS = {
  warm: { cab: '#6F8A6C', acc: '#D9673B', hi: '#E8AE3C', blue: '#4C7896', walls: ['#FBF1DF', '#C9D6BC', '#F3CDB0', '#F6DDA0'], tops: ['#D29A66', '#8A5A3C', '#E6CDA6'], text: 'marker' },
  modern: { cab: '#2F5F9A', acc: '#E8A317', hi: '#FFD466', blue: '#14315B', walls: ['#FFFFFF', '#CFE0F4', '#14315B', '#FBE3A1'], tops: ['#14315B', '#B9CBE0', '#E8A317'], text: 'underline', align: 'left' },
  storybook: { cab: '#5FA3C7', acc: '#E4694B', hi: '#F5BE4B', blue: '#3879AD', walls: ['#FFF3DC', '#BFE3F0', '#FFD0BE', '#D2EBC0'], tops: ['#E7A56B', '#7DBE8A', '#F28F6B'], text: 'shadow', serif: true },
  editorial: { cab: '#4A4A46', acc: '#C8442F', hi: '#D8B26A', blue: '#5B6B73', walls: ['#F4F1EA', '#D6CDBF', '#1D1D1B', '#E8C3B4'], tops: ['#1D1D1B', '#B9A98F', '#C8442F'], text: 'underline', serif: true, align: 'left' },
  feminine: { cab: '#B57E9A', acc: '#C95F86', hi: '#F0B775', blue: '#8F74A6', walls: ['#FDEFF4', '#E3D5F0', '#F7CBD8', '#FCE0C9'], tops: ['#E7B0C0', '#9F7FB0', '#F0C7AE'], text: 'marker', serif: true },
  nature: { cab: '#4C7C5B', acc: '#C97B4A', hi: '#E3B04B', blue: '#4F8A8B', walls: ['#EAF3E4', '#B9D6B1', '#2F5540', '#F3E0BC'], tops: ['#A9754B', '#2F5540', '#8DB57A'], text: 'plain' },
  'warm-paper': { cab: '#8B6B55', acc: '#4F7B6A', hi: '#E0A03E', blue: '#B5532F', walls: ['#F8EEDC', '#E4CBA7', '#C6D2BB', '#EDB98F'], tops: ['#8A5A3C', '#C58B5A', '#4F7B6A'], text: 'marker', serif: true },
  'soft-retro': { cab: '#2C7A7B', acc: '#E0603F', hi: '#F2B33D', blue: '#3B5B8C', walls: ['#FEF3DA', '#F7C873', '#9FD0C7', '#F2A38B'], tops: ['#C25D45', '#2C6E71', '#E9A23B'], text: 'shadow' },
  'night-calm': { cab: '#3E6B8F', acc: '#F2A65A', hi: '#FFD685', blue: '#7CE0C3', walls: ['#16294A', '#22406B', '#2F3568', '#0F3B4A'], tops: ['#4A3B6B', '#1D5566', '#7A5442'], text: 'plain', dark: true },
  'playful-clean': { cab: '#1E6BF1', acc: '#F25C43', hi: '#FFC83D', blue: '#22B8A0', walls: ['#FFFFFF', '#C6DEFF', '#FFE08A', '#FFC4B8'], tops: ['#1E6BF1', '#FFC83D', '#22B8A0'], text: 'sticker' },
  bluepr: { cab: '#3F7CB5', acc: '#F2C14E', hi: '#FFE08A', blue: '#9CCBF0', walls: ['#12375C', '#0D2947', '#1D5080', '#23607F'], tops: ['#0A1E33', '#3F7CB5', '#8A6A2E'], text: 'underline', dark: true },
  neon: { cab: '#5B3FD6', acc: '#FF4FB8', hi: '#FFE15A', blue: '#5EF2FF', walls: ['#0F1238', '#2A1160', '#06324A', '#3B0F4C'], tops: ['#33249A', '#8C1F6B', '#0B6B7A'], text: 'glow', dark: true },
  'bold-sticker': { cab: '#1B3BFF', acc: '#FF3B5C', hi: '#FFD42E', blue: '#12B886', walls: ['#FFD42E', '#FF9DB2', '#8FBEFF', '#8FE3B8'], tops: ['#1B3BFF', '#FF3B5C', '#222222'], text: 'sticker' }
};
export var LOOK_IDS = Object.keys(LOOKS);

var PATTERNS = ['burst', 'arch', 'stripes', 'dots', 'moon', 'checker', 'confetti', 'waves'];
var DARK_PATTERNS = ['stars', 'moon', 'burst', 'grid', 'arch', 'waves'];
var TOPS = ['wood', 'cloth', 'counter', 'curve'];
var BACKS = ['window', 'art', 'clock', 'lamp', 'bunting', 'shelf'];
var CAMERAS = ['in', 'panR', 'out', 'panL'];
export var TRANSITIONS = {
  classic: ['slideL', 'slideUp', 'iris', 'bars', 'slideR'],
  'kinetic-pop': ['zoom', 'slideUp', 'bars', 'slideR', 'iris'],
  'smooth-zoom': ['zoom', 'fade', 'iris', 'zoom', 'fade'],
  'mask-reveal': ['iris', 'diagonal', 'blinds', 'slideUp', 'diagonal'],
  'glitch-halus': ['glitch', 'slideL', 'glitch', 'bars', 'glitch']
};
export var WEATHERS = ['cerah', 'hujan', 'angin', 'sore'];
// Gambar yang ruangannya sendiri sudah jadi pesan: jendelanya tidak diganti.
var ROOMS = { place: 1, focus: 1, house: 1, door: 1, sleep: 1, sunrise: 1, basket: 1, sweep: 1, alarm: 1 };
var VARIANTS = { list: 3, timer: 3, calendar: 2 };

export function seeded(n) {
  var s = (Math.abs(Math.floor(n)) * 2654435761 + 1013904223) >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled(list, rnd) {
  var a = list.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a;
}
function textHash(s) {
  var h = 7;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 100000;
}
// n item dari daftar acak; yang bersebelahan tidak pernah sama.
function run(list, n, rnd) {
  var out = [];
  while (out.length < n) {
    var bag = shuffled(list, rnd);
    if (bag.length > 1 && bag[0] === out[out.length - 1]) bag.push(bag.shift());
    out = out.concat(bag);
  }
  return out.slice(0, n);
}
function accentOn(bg, options, fallback) {
  return options.filter(function (c) { return contrast(c, bg) >= 4.5; })[0] || fallback;
}

var planKey = '';
var planCache = null;
export function plansFor(scenes, title) {
  var texts = scenes.map(function (s) { return s.text || ''; });
  var key = title + '\n' + texts.join('\n');
  if (key !== planKey || !planCache) {
    planCache = planPictures(texts, title);
    planKey = key;
  }
  return planCache;
}

// Gambar yang bisa saling menggantikan tanpa mengubah arti kalimatnya: dipilih
// per video, supaya tema yang sama pun tidak selalu memakai gambar yang sama.
var SWAPS = { bookmark: 1, sleep: 1, rest: 1, 'basket:toys': 1, 'place:kitchen': 1, 'place:living': 1, target: 1 };
function swapSome(plans, rnd) {
  var used = {};
  plans.forEach(function (p) { used[p.recipe] = 1; });
  return plans.map(function (p) {
    var key = pictureKey(p);
    var other = SWAPS[key] && !p.count ? ALIKE[key][0] : '';
    if (!other || used[other] || rnd() < 0.5) return p;
    used[other] = 1;
    return Object.assign({}, p, { recipe: other, detail: '' });
  });
}

var stageKey = '';
var stageCache = null;
// params: {scenes, title, style, motion, seed}
export function stageFor(params) {
  var base = plansFor(params.scenes, params.title || '');
  var key = [planKey, params.style, params.motion, params.seed].join('|');
  if (key === stageKey && stageCache && stageCache.base === base) return stageCache;
  var look = LOOKS[params.style] || LOOKS.warm;
  var rnd = seeded((params.seed || 1) * 7919 + textHash(planKey) + textHash(String(params.style)));
  var plans = swapSome(base, seeded((params.seed || 1) * 613 + textHash(planKey)));
  var n = plans.length;
  var walls = run(look.walls, n, rnd);
  var tops = run(look.tops, n, rnd);
  var patterns = run(look.dark ? DARK_PATTERNS : PATTERNS, n, rnd);
  var surfaces = run(TOPS, n, rnd);
  var backs = run(BACKS, n, rnd);
  var cams = run(CAMERAS, n, rnd);
  var layouts = run(rnd() < 0.5 ? ['top', 'panel', 'card'] : ['panel', 'top', 'panel', 'card'], n, rnd);
  var trans = TRANSITIONS[params.motion] || TRANSITIONS.classic;
  var shift = Math.floor(rnd() * trans.length);
  var plant = Math.floor(rnd() * 4);
  var edge = ['wave', 'arc', 'flat', 'zigzag'][Math.floor(rnd() * 4)];
  var morning = plans.some(function (p) { return p.recipe === 'sunrise'; });
  var weather = look.dark ? 'malam' : morning ? 'cerah' : WEATHERS[Math.floor(rnd() * WEATHERS.length)];
  var flip = rnd() < 0.5;
  var seen = {};
  var sets = plans.map(function (plan, i) {
    var kinds = VARIANTS[plan.recipe] || 1;
    if (seen[plan.recipe] == null) seen[plan.recipe] = Math.floor(rnd() * kinds);
    else seen[plan.recipe] += 1;
    var wall = walls[i];
    var layout = plan.recipe === 'focus' ? 'top' : plan.recipe === 'breath' && layouts[i] === 'panel' ? 'card' : (plan.recipe === 'moon' || plan.recipe === 'lamp') && layouts[i] === 'top' && !look.dark ? 'card' : layouts[i];
    var panel = [look.acc, look.cab, look.blue, look.hi][(i + shift) % 4];
    // Lemari dapur sewarna dengan look.cab: panelnya harus beda supaya tepinya terlihat.
    if (plan.place === 'kitchen' && panel === look.cab) panel = look.acc;
    var back = ROOMS[plan.recipe] ? 'window' : backs[i];
    var bg = layout === 'panel' ? panel : layout === 'card' ? (look.dark ? '#FFFFFF' : i % 2 ? mix(look.cab, '#000000', 0.45) : '#FFFFFF') : wall;
    // Huruf judul besar dan tebal: putih cukup 3:1 di atas warna pekat.
    var txt = contrast('#FFFFFF', bg) >= 3 ? '#FFFFFF' : '#2B211A';
    var em = accentOn(bg, [look.acc, mix(look.acc, '#000000', 0.32), look.hi, mix(look.cab, '#000000', 0.45)], txt);
    var treat = look.text === 'glow' && luminance(bg) > 0.2 ? 'plain' : look.text;
    // Tidak ada warna aksen yang terbaca: kata kunci diberi kotak stabilo.
    if (em === txt) treat = treat === 'underline' ? treat : 'marker';
    if (back === 'lamp' && layout === 'top') back = 'clock';
    return {
      wall: wall, top: tops[i], pattern: patterns[i], surface: surfaces[i], plant: (plant + i) % 4,
      back: back, camera: cams[i], layout: layout, edge: edge,
      weather: plan.recipe === 'sunrise' ? 'cerah' : weather, variant: seen[plan.recipe] % kinds,
      enter: i ? trans[(i - 1 + shift) % trans.length] : '', panel: panel, bg: bg, txt: txt,
      em: em, treat: treat, serif: !!look.serif, left: look.align === 'left' && layout !== 'card'
    };
  });
  stageCache = { look: look, base: base, plans: plans, sets: sets, weather: weather, flip: flip };
  stageKey = key;
  return stageCache;
}
