// Dua gaya visual tambahan (Neon Gelap, Bold Sticker) beserta efek kanvasnya.
// Data gaya digabung ke VISUAL_STYLES di studio.js; efek gambar ada di sini
// supaya studio.js tidak membengkak.

export const VISUAL_STYLES_EXTRA = {
  neon: {
    id: 'neon',
    name: 'Neon Gelap',
    desc: 'Gelap · mesh bergerak · aksen neon',
    swatches: ['#060A18', '#5EF2FF', '#FF63D8'],
    canvasBg: '#060A18',
    canvasGradStart: '#0B1030',
    canvasGradEnd: '#0A0E24',
    layoutAlign: 'center',
    ambientShape: 'none',
    ambientTop: 'transparent',
    ambientBottom: 'transparent',
    frameLine: 'rgba(94, 242, 255, 0.24)',
    frameRadius: 28,
    frameStyle: 'solid',
    textureType: 'none',
    textureColor: 'transparent',
    progressTrack: 'rgba(242, 247, 255, 0.16)',
    progressFill: '#5EF2FF',
    progressHeight: 5,
    progressRadius: 3,
    progressTick: 'rgba(6, 10, 24, 0.9)',
    headlineFont: 'sans',
    headlineScale: 1,
    ink: '#F2F7FF',
    primary: '#5EF2FF',
    secondary: '#FF63D8',
    ctaPanel: {
      panel: '#101A3A',
      ink: '#F2F7FF',
      secondary: '#5EF2FF',
      accent: '#5EF2FF',
      cardFill: 'rgba(94, 242, 255, 0.08)',
      cardStroke: 'rgba(94, 242, 255, 0.40)',
      iconPrimary: '#7DF9FF',
      iconSecondary: '#FF8BE5',
      panelStroke: 'rgba(94, 242, 255, 0.55)',
      panelStrokeWidth: 3,
      panelGlow: 'rgba(94, 242, 255, 0.45)',
      panelGlowBlur: 24
    },
    iconWrapSize: 236,
    iconSvgSize: 146,
    iconWrapGap: 96,
    iconPrimary: '#7DF9FF',
    iconSecondary: '#FF8BE5',
    iconFillPrimary: 'rgba(94, 242, 255, 0.07)',
    iconFillSecondary: 'rgba(255, 99, 216, 0.08)',
    iconCap: 'round',
    strokeScale: 0.95,
    haloPrimaryBg: 'rgba(94, 242, 255, 0.07)',
    haloPrimaryBorder: 'rgba(94, 242, 255, 0.5)',
    haloWarmBg: 'rgba(255, 99, 216, 0.07)',
    haloWarmBorder: 'rgba(255, 99, 216, 0.5)',
    haloShape: 'double-circle',
    haloOuterRing: 'rgba(94, 242, 255, 0.08)',
    highlightRingColor: null,
    highlightRingDashed: false,
    highlightDotColor: null,
    kwStyle: 'marker',
    kwPrimaryColor: 'rgba(94, 242, 255, 0.28)',
    kwSecondaryColor: 'rgba(255, 99, 216, 0.28)',
    particleA: 'rgba(94, 242, 255, 0.4)',
    particleB: 'rgba(255, 99, 216, 0.36)',
    particleShape: 'circle',
    particleCount: 6,
    ruleColor: '#5EF2FF',
    ruleWidth: 78,
    ruleHeight: 4,
    stepStyle: 'dots',
    stepDone: '#5EF2FF',
    stepIdle: 'rgba(242, 247, 255, 0.18)',
    stepHeight: 10,
    stepRadius: 5
  },
  'bold-sticker': {
    id: 'bold-sticker',
    name: 'Bold Sticker',
    desc: 'Cerah kontras · teks outline · ikon stiker',
    swatches: ['#FFD43B', '#1B3BFF', '#111111'],
    canvasBg: '#FFD43B',
    canvasGradStart: '#FFE066',
    canvasGradEnd: '#FFC61A',
    layoutAlign: 'center',
    ambientShape: 'playful-circles',
    ambientTop: 'rgba(27, 59, 255, 0.18)',
    ambientBottom: 'rgba(193, 18, 75, 0.16)',
    frameLine: '#111111',
    frameRadius: 36,
    frameStyle: 'solid',
    textureType: 'dots',
    textureColor: 'rgba(17, 17, 17, 0.10)',
    progressTrack: 'rgba(17, 17, 17, 0.2)',
    progressFill: '#1B3BFF',
    progressHeight: 10,
    progressRadius: 5,
    progressTick: 'rgba(255, 255, 255, 0.96)',
    headlineFont: 'sans',
    headlineScale: 1,
    ink: '#111111',
    primary: '#1B3BFF',
    secondary: '#A30D3F',
    ctaPanel: {
      panel: '#1B3BFF',
      ink: '#FFFFFF',
      secondary: '#FFD43B',
      accent: '#FFD43B',
      cardFill: 'rgba(255, 255, 255, 0.16)',
      cardStroke: 'rgba(255, 255, 255, 0.55)',
      iconPrimary: '#FFFFFF',
      iconSecondary: '#FFD43B',
      panelOutline: '#111111',
      panelOutlineWidth: 14,
      panelShadow: '#111111',
      panelShadowOffset: 12
    },
    iconWrapSize: 252,
    iconSvgSize: 156,
    iconWrapGap: 96,
    iconPrimary: '#111111',
    iconSecondary: '#1B3BFF',
    iconFillPrimary: 'rgba(255, 255, 255, 0.95)',
    iconFillSecondary: 'rgba(255, 255, 255, 0.95)',
    iconCap: 'round',
    strokeScale: 1.08,
    haloPrimaryBg: '#FFFFFF',
    haloPrimaryBorder: '#111111',
    haloWarmBg: '#FFFFFF',
    haloWarmBorder: '#111111',
    haloShape: 'squircle',
    haloOuterRing: 'none',
    highlightRingColor: 'rgba(17, 17, 17, 0.3)',
    highlightRingDashed: false,
    highlightDotColor: '#111111',
    kwStyle: 'marker',
    kwPrimaryColor: 'rgba(255, 255, 255, 0.88)',
    kwSecondaryColor: 'rgba(255, 255, 255, 0.88)',
    particleA: 'rgba(27, 59, 255, 0.45)',
    particleB: 'rgba(163, 13, 63, 0.4)',
    particleShape: 'circle',
    particleCount: 6,
    ruleColor: '#111111',
    ruleWidth: 84,
    ruleHeight: 8,
    stepStyle: 'dots',
    stepDone: '#A30D3F',
    stepIdle: 'rgba(17, 17, 17, 0.22)',
    stepHeight: 14,
    stepRadius: 7
  }
};

export const VISUAL_STYLE_EXTRA_ORDER = ['neon', 'bold-sticker'];

// Gradasi mesh pelan bergerak untuk Neon Gelap (diekspor per frame).
export function drawStyleBackdropFx(ctx, theme, timeMs) {
  if (!theme || theme.id !== 'neon') return;
  var t = timeMs || 0;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  var blobs = [
    { x: 270 + Math.sin(t / 7000) * 190, y: 380 + Math.cos(t / 9000) * 150, r: 640, c0: 'rgba(34, 110, 255, 0.24)' },
    { x: 830 + Math.cos(t / 6500) * 170, y: 1490 + Math.sin(t / 8000) * 170, r: 620, c0: 'rgba(255, 60, 200, 0.20)' },
    { x: 540 + Math.sin(t / 11000) * 230, y: 940 + Math.cos(t / 12000) * 210, r: 560, c0: 'rgba(94, 242, 255, 0.13)' }
  ];
  for (var i = 0; i < blobs.length; i++) {
    var b = blobs[i];
    var g = ctx.createRadialGradient(b.x, b.y, 20, b.x, b.y, b.r);
    g.addColorStop(0, b.c0);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Dekorasi di belakang halo ikon: glow neon atau bayangan keras stiker.
export function drawStyleIconDecor(ctx, theme, cx, cy, half, localMs) {
  if (!theme) return;
  if (theme.id === 'neon') {
    var pulse = 0.85 + 0.15 * Math.sin((localMs || 0) / 1400);
    var rad = half * 1.85 * pulse;
    var g = ctx.createRadialGradient(cx, cy, half * 0.4, cx, cy, rad);
    g.addColorStop(0, 'rgba(94, 242, 255, 0.20)');
    g.addColorStop(0.55, 'rgba(255, 99, 216, 0.08)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (theme.id === 'bold-sticker') {
    ctx.save();
    ctx.fillStyle = '#111111';
    var off = 13;
    if (theme.haloShape === 'squircle') {
      roundRectPath(ctx, cx - half + off, cy - half + off, half * 2, half * 2, 48);
    } else {
      ctx.beginPath();
      ctx.arc(cx + off, cy + off, half, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
}

// Gambar teks headline dengan perlakuan per gaya. Untuk gaya lama hasilnya
// persis ctx.fillText biasa.
export function drawStyleWordText(ctx, theme, text, x, y) {
  var id = theme && theme.id;
  if (id === 'bold-sticker') {
    var m = / (\\d+(?:\\.\\d+)?)px /.exec(String(ctx.font || ''));
    var size = m ? parseFloat(m[1]) : 72;
    var lw = Math.max(4, Math.round(size * 0.085));
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(text, x, y);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = '#111111';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = Math.round(size * 0.07);
    ctx.shadowOffsetY = Math.round(size * 0.07);
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }
  if (id === 'neon') {
    ctx.save();
    ctx.shadowColor = 'rgba(94, 242, 255, 0.55)';
    ctx.shadowBlur = 16;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }
  ctx.fillText(text, x, y);
}
