// Data kit suara motion, aturan pemilihan mood suara, peta foley ikon,
// dan label umpan balik suara. Dipakai mesin audio dan panel suara.

import {SOUND_MOTION_KITS_EXTRA} from './kits.js';
import {LEGACY_ICON_MAP} from '../data/icons.js';

export var SOUND_KIT_FEEDBACK_DISPLAY = {
  snappy: 'Snappy',
  calm: 'Cozy',
  planner: 'Planner',
  playful: 'Playful',
  clean: 'Clean',
  dramatic: 'Dramatic',
  techui: 'Tech UI',
  cinematic: 'Cinematic'
};


export var SOUND_MOTION_KITS = {
  snappy: {
    id: 'snappy',
    label: 'Snappy',
    fullName: 'Snappy / Urgent',
    desc: 'Klik mekanis renyah, whoosh udara pendek, tick cepat, shutter ganda',
    previewSfx: 'double_shutter',
    ambience: { hp: 118, lp: 760, gain: 0.032 },
    slots: {
      hookClick: ['mech_click', 'fast_tick'],
      bubblePop: ['fast_tick', 'mech_click'],
      textAppear: ['mech_click', 'fast_tick'],
      transWhip: ['short_whoosh', 'short_swish'],
      transFlip: ['short_whoosh', 'card_swish'],
      transSoft: ['fast_tick', 'mech_click'],
      strikeWipe: ['short_whoosh', 'mech_click'],
      balanceSettle: ['fast_tick', 'mech_click'],
      counterTick: ['fast_tick', 'mech_click'],
      counterLock: ['mech_click', 'fast_tick'],
      barTick: ['fast_tick', 'mech_click'],
      barLand: ['mech_click', 'double_shutter'],
      stampLead: ['fast_tick', 'mech_click'],
      stampSlam: ['stamp_thud', 'double_shutter'],
      ctaLock: ['double_shutter', 'mech_click']
    }
  },
  calm: {
    id: 'calm',
    label: 'Calm',
    fullName: 'Calm / Cozy',
    desc: 'Tap kayu lembut, pop bubble rendah, gesekan kertas halus, ambience ruangan pelan',
    previewSfx: 'wood_tap',
    ambience: { hp: 65, lp: 520, gain: 0.038 },
    slots: {
      hookClick: ['wood_tap', 'soft_tap'],
      bubblePop: ['low_pop', 'wood_tap'],
      textAppear: ['paper_brush', 'soft_tap'],
      transWhip: ['paper_brush', 'short_swish'],
      transFlip: ['paper_brush', 'soft_tap'],
      transSoft: ['soft_tap', 'wood_tap'],
      strikeWipe: ['paper_brush', 'wood_tap'],
      balanceSettle: ['low_pop', 'wood_tap'],
      counterTick: ['wood_tap', 'soft_tap'],
      counterLock: ['low_pop', 'wood_tap'],
      barTick: ['wood_tap', 'soft_tap'],
      barLand: ['low_pop', 'wood_tap'],
      stampLead: null,
      stampSlam: ['wood_tap', 'low_pop'],
      ctaLock: ['low_pop', 'wood_tap']
    }
  },
  planner: {
    id: 'planner',
    label: 'Planner',
    fullName: 'Tactile / Planner',
    desc: 'Toggle switch, pencil tick, stamp thud, counter tick',
    previewSfx: 'toggle_switch',
    ambience: { hp: 85, lp: 640, gain: 0.036 },
    slots: {
      hookClick: ['toggle_switch', 'counter_tick'],
      bubblePop: ['pencil_tick', 'toggle_switch'],
      textAppear: ['pencil_tick', 'counter_tick'],
      transWhip: ['paper_brush', 'short_swish'],
      transFlip: ['card_swish', 'paper_brush'],
      transSoft: ['pencil_tick', 'counter_tick'],
      strikeWipe: ['pencil_tick', 'paper_brush'],
      balanceSettle: ['toggle_switch', 'counter_tick'],
      counterTick: ['counter_tick', 'pencil_tick'],
      counterLock: ['toggle_switch', 'counter_tick'],
      barTick: ['counter_tick', 'pencil_tick'],
      barLand: ['toggle_switch', 'stamp_thud'],
      stampLead: ['pencil_tick', 'counter_tick'],
      stampSlam: ['stamp_thud', 'toggle_switch'],
      ctaLock: ['stamp_thud', 'toggle_switch']
    }
  },
  playful: {
    id: 'playful',
    label: 'Playful',
    fullName: 'Playful / Fun',
    desc: 'Pop ringan, bounce pendek, klik plastik ringan, swish kartu',
    previewSfx: 'light_pop',
    ambience: { hp: 100, lp: 720, gain: 0.034 },
    slots: {
      hookClick: ['plastic_click', 'light_pop'],
      bubblePop: ['light_pop', 'short_bounce'],
      textAppear: ['plastic_click', 'short_bounce'],
      transWhip: ['card_swish', 'short_whoosh'],
      transFlip: ['card_swish', 'light_pop'],
      transSoft: ['light_pop', 'short_bounce', 'soft_tap'],
      strikeWipe: ['card_swish', 'plastic_click'],
      balanceSettle: ['short_bounce', 'light_pop'],
      counterTick: ['plastic_click', 'light_pop'],
      counterLock: ['short_bounce', 'light_pop'],
      barTick: ['plastic_click', 'light_pop'],
      barLand: ['short_bounce', 'light_pop'],
      stampLead: null,
      stampSlam: ['short_bounce', 'light_pop', 'soft_tap'],
      ctaLock: ['light_pop', 'short_bounce', 'soft_tap']
    }
  },
  clean: {
    id: 'clean',
    label: 'Clean',
    fullName: 'Clean / Minimal',
    desc: 'Klik halus, swish pendek, tap lembut, ambience minimal',
    previewSfx: 'soft_click',
    ambience: { hp: 96, lp: 590, gain: 0.029 },
    slots: {
      hookClick: ['soft_click', 'gentle_tap'],
      bubblePop: ['gentle_tap', 'soft_click'],
      textAppear: ['soft_click', 'gentle_tap'],
      transWhip: ['short_swish', 'paper_brush'],
      transFlip: ['short_swish', 'soft_click'],
      transSoft: ['gentle_tap', 'soft_click', 'soft_tap'],
      strikeWipe: ['short_swish', 'gentle_tap'],
      balanceSettle: ['gentle_tap', 'soft_click'],
      counterTick: ['soft_click', 'gentle_tap'],
      counterLock: ['gentle_tap', 'soft_click'],
      barTick: ['soft_click', 'gentle_tap'],
      barLand: ['gentle_tap', 'clean_lock'],
      stampLead: null,
      stampSlam: ['gentle_tap', 'clean_lock'],
      ctaLock: ['clean_lock', 'gentle_tap']
    }
  },
  dramatic: {
    id: 'dramatic',
    label: 'Dramatic',
    fullName: 'Dramatic / Impact',
    desc: 'Stamp berat, whoosh dalam, riser noise pendek, thud final',
    previewSfx: 'heavy_stamp',
    ambience: { hp: 58, lp: 460, gain: 0.041 },
    slots: {
      hookClick: ['mech_click', 'heavy_stamp'],
      bubblePop: ['final_thud', 'stamp_thud'],
      textAppear: ['noise_riser', 'mech_click'],
      transWhip: ['deep_whoosh', 'short_whoosh'],
      transFlip: ['deep_whoosh', 'noise_riser'],
      transSoft: ['stamp_thud', 'final_thud'],
      strikeWipe: ['deep_whoosh', 'heavy_stamp'],
      balanceSettle: ['stamp_thud', 'final_thud'],
      counterTick: ['fast_tick', 'counter_tick'],
      counterLock: ['heavy_stamp', 'final_thud'],
      barTick: ['counter_tick', 'fast_tick'],
      barLand: ['heavy_stamp', 'final_thud'],
      stampLead: ['noise_riser', 'deep_whoosh'],
      stampSlam: ['heavy_stamp', 'final_thud'],
      ctaLock: ['final_thud', 'heavy_stamp']
    }
  }
};

Object.keys(SOUND_MOTION_KITS_EXTRA).forEach(function (kitKey) {
  SOUND_MOTION_KITS[kitKey] = SOUND_MOTION_KITS_EXTRA[kitKey];
});


export var SOUND_KIT_RULES = [
  {
    id: 'calm',
    primaryWeight: 9,
    primary: ['tidur', 'malam', 'tenang', 'emosi', 'sabar', 'bedtime', 'sleep', 'calm', 'evening', 'breathe'],
    secondary: ['rewel', 'lelah', 'napas', 'istirahat', 'cozy', 'santai', 'pelan', 'menenangkan', 'tired', 'pause', 'rest', 'gentle', 'unwind']
  },
  {
    id: 'snappy',
    primaryWeight: 8,
    primary: ['15 menit', 'kilat', 'buru-buru', 'buru buru', 'pagi', '15-minute', '10-minute', 'morning', 'quick', 'rushed'],
    secondary: ['cepat', 'darurat', 'satset', 'sat-set', 'ngebut', 'terburu', '5 menit', '10 menit', 'fast', 'sudden', 'guests', 'reset']
  },
  {
    id: 'planner',
    primaryWeight: 8,
    primary: ['menu', 'keuangan', 'checklist', 'belanja', 'bekal', 'budget', 'grocery', 'lunchbox', 'meal prep', 'schedule'],
    secondary: ['jadwal', 'daftar', 'anggaran', 'stok', 'rencana', 'mingguan', 'catatan', 'weekly', 'packing', 'priorities', 'list']
  },
  {
    id: 'dramatic',
    primaryWeight: 8,
    primary: ['perubahan', 'kebiasaan', 'before-after', 'before after', 'momen penting', 'habit', 'leftover', 'leftovers'],
    secondary: ['transformasi', 'berubah', 'mulai ulang', 'titik balik', 'keputusan besar', 'transform', 'fresh']
  },
  {
    id: 'playful',
    primaryWeight: 6,
    primary: ['mainan', 'anak', 'lucu', 'keluarga', 'screen-free', 'play', 'kids', 'family'],
    secondary: ['bermain', 'ceria', 'seru', 'kreatif', 'balita', 'kamar main', 'toys', 'toddler', 'gift']
  },
  {
    id: 'clean',
    primaryWeight: 6,
    primary: ['rumah', 'tips', 'produktivitas', 'minimalis', 'tidy', 'house', 'home', 'minimal'],
    secondary: ['rapi', 'beres', 'fokus', 'rutinitas', 'meja', 'dapur', 'harian', 'clean', 'routine', 'kitchen', 'laundry']
  }
];


export var ICON_FOLEY_MAP = {
  'bottle': { sfx: 'icon_bottle', label: 'Botol', durSec: 1.60 },
  'book': { sfx: 'icon_book', label: 'Buku', durSec: 1.80 },
  'bookmark': { sfx: 'icon_book', label: 'Buku', durSec: 1.80 },
  'glass': { sfx: 'icon_glass', label: 'Gelas', durSec: 1.70 },
  'cup': { sfx: 'icon_glass', label: 'Gelas', durSec: 1.70 },
  'basket': { sfx: 'icon_basket', label: 'Keranjang', durSec: 1.75 },
  'shopping-bag': { sfx: 'icon_basket', label: 'Keranjang', durSec: 1.75 },
  'key': { sfx: 'icon_key', label: 'Kunci', durSec: 1.55 },
  'clock': { sfx: 'icon_clock', label: 'Jam', durSec: 1.95 },
  'timer': { sfx: 'icon_clock', label: 'Jam', durSec: 1.95 },
  'coins': { sfx: 'icon_coin', label: 'Koin/uang', durSec: 1.80 },
  'list-checks': { sfx: 'icon_paper', label: 'Kertas/checklist', durSec: 1.90 },
  'clipboard': { sfx: 'icon_paper', label: 'Kertas/checklist', durSec: 1.90 },
  'receipt': { sfx: 'icon_paper', label: 'Kertas/checklist', durSec: 1.90 },
  'calendar': { sfx: 'icon_paper', label: 'Kertas/checklist', durSec: 1.90 },
  'hanger': { sfx: 'icon_cloth', label: 'Pakaian', durSec: 1.70 },
  'plate': { sfx: 'icon_plate', label: 'Piring', durSec: 1.65 },
  'bowl': { sfx: 'icon_plate', label: 'Piring', durSec: 1.65 },
  'switch': { sfx: 'icon_switch', label: 'Saklar', durSec: 1.25 },
  'box': { sfx: 'icon_box', label: 'Kotak', durSec: 1.85 },
  'lunchbox': { sfx: 'icon_box', label: 'Kotak', durSec: 1.85 }
};


export var ICON_FOLEY_BY_SFX = {
  'icon_bottle': { label: 'Botol', durSec: 1.60 },
  'icon_book': { label: 'Buku', durSec: 1.80 },
  'icon_glass': { label: 'Gelas', durSec: 1.70 },
  'icon_basket': { label: 'Keranjang', durSec: 1.75 },
  'icon_key': { label: 'Kunci', durSec: 1.55 },
  'icon_clock': { label: 'Jam', durSec: 1.95 },
  'icon_coin': { label: 'Koin/uang', durSec: 1.80 },
  'icon_paper': { label: 'Kertas/checklist', durSec: 1.90 },
  'icon_cloth': { label: 'Pakaian', durSec: 1.70 },
  'icon_plate': { label: 'Piring', durSec: 1.65 },
  'icon_switch': { label: 'Saklar', durSec: 1.25 },
  'icon_box': { label: 'Kotak', durSec: 1.85 }
};


export function scoreSoundKitText(normText) {
  var bestId = null;
  var bestScore = 0;
  var bestEarliestPos = 99999;

  for (var r = 0; r < SOUND_KIT_RULES.length; r++) {
    var rule = SOUND_KIT_RULES[r];
    var pWeight = rule.primaryWeight || 6;
    var score = 0;
    var earliestPos = 99999;

    for (var p = 0; p < rule.primary.length; p++) {
      var kw = rule.primary[p];
      var pos = normText.indexOf(kw);
      if (pos !== -1) {
        score += pWeight;
        if (pos < earliestPos) earliestPos = pos;
      }
    }

    for (var s = 0; s < rule.secondary.length; s++) {
      var skw = rule.secondary[s];
      var posS = normText.indexOf(skw);
      if (posS !== -1) {
        score += 2;
        if (posS < earliestPos) earliestPos = posS;
      }
    }

    if (score > bestScore || (score > 0 && score === bestScore && earliestPos < bestEarliestPos)) {
      bestScore = score;
      bestEarliestPos = earliestPos;
      bestId = rule.id;
    }
  }

  return bestScore > 0 ? bestId : null;
}


export function detectSoundKitFromTheme(themeTitle, extraText) {
  var titleNorm = String(themeTitle || '').toLowerCase();
  var fromTitle = scoreSoundKitText(titleNorm);
  if (fromTitle) return fromTitle;

  var bodyNorm = String(extraText || '').toLowerCase();
  if (bodyNorm) {
    var fromBody = scoreSoundKitText(bodyNorm);
    if (fromBody) return fromBody;
  }

  return 'clean';
}


export function resolveIconFoley(iconId) {
  var key = LEGACY_ICON_MAP[iconId] || iconId;
  return ICON_FOLEY_MAP[key] || null;
}

