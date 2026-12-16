// Aturan kepadatan cue, anti-pengulangan, dan kategori suara transisi.
// Dipisah dari studio.js supaya buildDynamicSfxTimeline cukup memanggil.

export const SOUND_DENSITY_ORDER = ['minimal', 'balanced', 'full'];

export const SOUND_DENSITIES = {
  minimal: { id: 'minimal', label: 'Minimal', desc: 'Sekitar 6 cue' },
  balanced: { id: 'balanced', label: 'Seimbang', desc: 'Sekitar 13 cue' },
  full: { id: 'full', label: 'Penuh', desc: 'Sekitar 16 cue' }
};

export const DEFAULT_SOUND_DENSITY = 'balanced';

// Cue yang dipertahankan per tingkat kepadatan (id dari plan utama).
export const DENSITY_KEEP_IDS = {
  minimal: ['s1-click', 's1-text', 's2-balance', 's3-count-2', 's5-stamp', 's6-cta'],
  balanced: ['s1-bubble', 'tr-0-1', 's2-balance', 'tr-1-2', 's3-count-2', 'tr-2-3', 's4-bar-2', 'tr-3-4', 's5-stamp', 's5-settle', 's6-cta'],
  full: null
};

// Transisi yang boleh memakai whoosh/swish/riser/swell (Scene 1->2 dan 4->5).
// Stempel CTA oleh riser/swell kuaya tetap dibatasi total maksimal 2 per video.
export const WHOOSH_ALLOWED_IDS = {
  'tr-0-1': true,
  'tr-3-4': true,
  's5-lead': true
};

// Suara jenis whoosh/swish/riser/swell yang dibatasi dan dihaluskan.
export const WHOOSH_SFX = {
  short_whoosh: true,
  short_swish: true,
  card_swish: true,
  deep_whoosh: true,
  noise_riser: true,
  swish: true,
  whoosh: true,
  thin_swipe: true,
  riser_swell: true,
  reverse_swell: true
};

export const MAX_WHOOSH_PER_VIDEO = 2;
export const MAX_VOICE_REPEAT = 3;

export function isWhooshSfx(type) {
  return !!WHOOSH_SFX[type];
}

// Pilih voice dari daftar slot tanpa mengulang voice terakhir dan maksimal
// 3 kali per video. Bila slot penuh suara whoosh dan kuota habis, coba
// fallbackList (biasanya slot transSoft).
export function pickCueVoice(list, fallbackList, opts) {
  var state = opts.state;
  var allowWhoosh = !!opts.allowWhoosh;
  var prng = opts.prng;

  function filterCandidates(src) {
    if (!src || !src.length) return [];
    var out = [];
    for (var i = 0; i < src.length; i++) {
      var v = src[i];
      if (!v) continue;
      if (v === state.lastVoice) continue;
      if ((state.voiceCounts[v] || 0) >= MAX_VOICE_REPEAT) continue;
      if (isWhooshSfx(v)) {
        if (!allowWhoosh) continue;
        if (state.whooshCount >= MAX_WHOOSH_PER_VIDEO) continue;
      }
      out.push(v);
    }
    return out;
  }

  var candidates = filterCandidates(list);
  if (!candidates.length && fallbackList && fallbackList !== list) {
    candidates = filterCandidates(fallbackList);
  }
  if (!candidates.length) {
    // Kalau semua kandidat mentok aturan, coba slot apa adanya tapi tetap
    // tanpa whoosh dan tanpa voice terakhir bila memungkinkan.
    var relaxed = [];
    var src = (list || []).concat(fallbackList || []);
    for (var k = 0; k < src.length; k++) {
      var rv = src[k];
      if (!rv) continue;
      if ((state.voiceCounts[rv] || 0) >= MAX_VOICE_REPEAT) continue;
      if (isWhooshSfx(rv) && (!allowWhoosh || state.whooshCount >= MAX_WHOOSH_PER_VIDEO)) continue;
      relaxed.push(rv);
    }
    if (!relaxed.length) return null;
    candidates = relaxed;
  }
  var idx = Math.floor(prng() * candidates.length);
  var chosen = candidates[idx] || candidates[0];
  state.lastVoice = chosen;
  state.voiceCounts[chosen] = (state.voiceCounts[chosen] || 0) + 1;
  if (isWhooshSfx(chosen)) state.whooshCount += 1;
  return chosen;
}
