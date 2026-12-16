// Preset gerak (motion) untuk Reel Studio.
// Semua perhitungan gerak ada di sini; studio.js hanya memanggil fungsi dan
// memilih cabang ketika preset bukan 'classic', sehingga perilaku Klasik
// (default) tetap byte-identik dengan sebelumnya.

export const MOTION_PRESET_ORDER = ['classic', 'kinetic-pop', 'smooth-zoom', 'mask-reveal', 'glitch-halus'];

export const MOTION_PRESETS = {
  classic: {
    id: 'classic',
    name: 'Klasik',
    desc: 'Perilaku bawaan studio, tanpa efek tambahan'
  },
  'kinetic-pop': {
    id: 'kinetic-pop',
    name: 'Kinetic Pop',
    desc: 'Kata muncul satu per satu, skala dan blur ke tajam'
  },
  'smooth-zoom': {
    id: 'smooth-zoom',
    name: 'Smooth Zoom',
    desc: 'Kamera mendorong pelan, latar bergerak paralaks'
  },
  'mask-reveal': {
    id: 'mask-reveal',
    name: 'Mask Reveal',
    desc: 'Teks dan ikon terbuka lewat sapuan topeng'
  },
  'glitch-halus': {
    id: 'glitch-halus',
    name: 'Glitch Halus',
    desc: 'Pergeseran RGB 2-3 frame di pergantian adegan'
  }
};

export function getMotionPreset(id) {
  return MOTION_PRESETS[id] || MOTION_PRESETS.classic;
}

export function isClassicMotion(id) {
  return !id || id === 'classic' || !MOTION_PRESETS[id];
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(p) {
  var q = 1 - p;
  return 1 - q * q * q;
}

function easeOutBack(p) {
  var c1 = 1.70158;
  var c3 = c1 + 1;
  var q = p - 1;
  return 1 + c3 * q * q * q + c1 * q * q;
}

// Kinetic Pop: kembalikan state per kata atau null bila sudah selesai /
// preset lain. Waktu sama dengan --word-in-delay di pratinjau (index * 60 * beat)
// ditambah jeda awal 140 ms.
export function kineticWordState(presetId, wordIndex, localMs, beat, sceneIdx) {
  if (presetId !== 'kinetic-pop') return null;
  var b = beat > 0 ? beat : 1;
  var delay = 140 * b + wordIndex * 60 * b;
  var dur = 360 * b;
  var p = clamp01((localMs - delay) / dur);
  if (p >= 1) return null;
  var eased = easeOutCubic(p);
  return {
    alpha: p <= 0 ? 0 : eased,
    scale: 0.6 + 0.4 * easeOutBack(p),
    blur: (1 - eased) * 9
  };
}

// Smooth Zoom: kamera dorong pelan sepanjang video + parallax latar lebih dalam.
export function smoothCameraState(safeMs, totalMs) {
  var total = totalMs > 0 ? totalMs : 20000;
  var p = clamp01(safeMs / total);
  var e = p * p * (3 - 2 * p);
  return {
    zoom: 1.02 + 0.065 * e,
    dx: Math.sin(safeMs / 6100) * 5,
    dy: Math.cos(safeMs / 7000) * 4,
    bgZoom: 1.04 + 0.035 * e,
    bgDx: Math.sin(safeMs / 3100) * 14,
    bgDy: Math.cos(safeMs / 3600) * 11
  };
}

// Mask Reveal: fraksi lebar topeng 0..1, atau null bila preset lain / selesai.
export function maskRevealProgress(presetId, localMs, beat) {
  if (presetId !== 'mask-reveal') return null;
  var b = beat > 0 ? beat : 1;
  var dur = 620 * b;
  var p = clamp01(localMs / dur);
  if (p >= 1) return null;
  return easeOutCubic(p);
}

// Glitch Halus: aktif hanya 3 frame pertama (asumsi 30 fps, ~96 ms) setelah
// pergantian adegan, intensitas rendah.
export function glitchState(presetId, sceneIdx, localMs) {
  if (presetId !== 'glitch-halus') return null;
  if (sceneIdx <= 0) return null;
  if (localMs < 110 || localMs >= 206) return null;
  var frame = Math.floor((localMs - 110) / 32);
  var dxs = [3, -3, 2];
  return { dx: dxs[frame] || 2, alpha: frame === 1 ? 0.42 : 0.32 };
}

// Terapkan pergeseran RGB pada frame yang sudah selesai digambar.
// Hanya dipanggil pada 2-3 frame di pergantian adegan.
var glitchScratch = null;
var glitchTint = null;

export function applyGlitchPost(ctx, state) {
  if (!ctx || !state || typeof document === 'undefined') return;
  var w = ctx.canvas.width || 1080;
  var h = ctx.canvas.height || 1920;
  if (!glitchScratch) {
    glitchScratch = document.createElement('canvas');
    glitchTint = document.createElement('canvas');
  }
  if (glitchScratch.width !== w || glitchScratch.height !== h) {
    glitchScratch.width = w;
    glitchScratch.height = h;
    glitchTint.width = w;
    glitchTint.height = h;
  }
  var sctx = glitchScratch.getContext('2d');
  var tctx = glitchTint.getContext('2d');
  if (!sctx || !tctx) return;
  sctx.clearRect(0, 0, w, h);
  sctx.drawImage(ctx.canvas, 0, 0);
  var dx = state.dx || 0;
  var alpha = state.alpha || 0.3;

  function tinted(color) {
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, w, h);
    tctx.drawImage(glitchScratch, 0, 0);
    tctx.globalCompositeOperation = 'multiply';
    tctx.fillStyle = color;
    tctx.fillRect(0, 0, w, h);
    tctx.globalCompositeOperation = 'source-over';
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  tinted('#ff2d2d');
  ctx.drawImage(glitchTint, dx, 0);
  tinted('#2d6bff');
  ctx.drawImage(glitchTint, -dx, 0);
  ctx.restore();
}
