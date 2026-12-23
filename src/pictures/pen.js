// Pena vektor tipis di atas Canvas 2D: bentuk memakai path SVG yang di-cache.
var cache = {};
function path2d(d) {
  return cache[d] || (cache[d] = new Path2D(d));
}

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
export function ease(v) {
  var p = clamp01(v);
  return 1 - Math.pow(1 - p, 3);
}
export function pop(v) {
  var p = clamp01(v) - 1;
  return 1 + 2.5 * p * p * p + 1.5 * p * p;
}

export var PALETTES = {
  sage: { cab: '#6F8A6C', cabD: '#587156', cabL: '#86A082', wall: '#FBF1DF', line: '#F0E1C6', wallD: '#E9DBC2', lineD: '#DCCBAD', acc: '#D9673B', accD: '#B44E27', hi: '#E8AE3C', hiD: '#C98C22', hiL: '#F6CF7C', blue: '#4C7896' },
  teal: { cab: '#4F8587', cabD: '#386568', cabL: '#6BA0A0', wall: '#FCEFE0', line: '#F3DEC6', wallD: '#EAD9C3', lineD: '#DCC8AE', acc: '#DB6A4C', accD: '#AF4A30', hi: '#EDB54A', hiD: '#C98D25', hiL: '#F8D58C', blue: '#3F6F92' },
  biru: { cab: '#5E7FA6', cabD: '#456289', cabL: '#7C9ABD', wall: '#F3F4EE', line: '#E1E5DD', wallD: '#DEDFD5', lineD: '#CDD0C4', acc: '#D8703F', accD: '#AE4F25', hi: '#EBB13F', hiD: '#C68B22', hiL: '#F7D285', blue: '#2F5F8C' },
  mawar: { cab: '#B9808C', cabD: '#96606D', cabL: '#CD9BA5', wall: '#FBF0EC', line: '#F2DDD8', wallD: '#EAD8D1', lineD: '#DCC5BD', acc: '#A05A8A', accD: '#80416D', hi: '#E9B061', hiD: '#C78A3B', hiL: '#F5D2A0', blue: '#6D77A8' },
  kopi: { cab: '#8B6B55', cabD: '#6C503E', cabL: '#A5846D', wall: '#F8EEDC', line: '#ECDCC1', wallD: '#E4D5BB', lineD: '#D5C3A4', acc: '#4F7B6A', accD: '#355C4D', hi: '#E0A03E', hiD: '#B97C22', hiL: '#F0C67E', blue: '#4F7590' }
};
var SHARED = { ink: '#3A2E26', cer: '#FDFBF6', cerS: '#E2D9C8', steel: '#A9B9BD', steelD: '#74878D', leaf: '#6F9A5F', leafD: '#4F7A43', leafL: '#8DB57A', wood: '#D29A66', woodL: '#E4B585', woodD: '#B0764A', water: '#9AD3E3', grime: '#8A6A3C', grimeD: '#6B4F2A', red: '#D9573B', skin: '#E9C7A4', white: '#FFFFFF' };
var STYLE_PALETTE = { warm: 'sage', nature: 'sage', 'warm-paper': 'kopi', editorial: 'kopi', 'soft-retro': 'teal', bluepr: 'teal', neon: 'teal', modern: 'biru', 'night-calm': 'biru', 'playful-clean': 'biru', feminine: 'mawar', storybook: 'mawar', 'bold-sticker': 'sage' };

export function paletteFor(styleId) {
  return Object.assign({}, SHARED, PALETTES[STYLE_PALETTE[styleId] || 'sage']);
}

export function createPen(ctx, pal) {
  var k = {
    ctx: ctx,
    C: pal,
    // Grup: pindah, putar (derajat), skala, transparansi.
    g: function (x, y, o, fn) {
      var opt = o || {};
      var s = opt.s == null ? 1 : opt.s;
      if (s <= 0.001 || opt.a <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      if (opt.r) ctx.rotate(opt.r * Math.PI / 180);
      ctx.scale(s * (opt.sx == null ? 1 : opt.sx), s * (opt.sy == null ? 1 : opt.sy));
      if (opt.a != null) ctx.globalAlpha *= clamp01(opt.a);
      fn();
      ctx.restore();
    },
    R: function (x, y, w, h, r, fill) {
      var q = Math.min(r, w / 2, h / 2);
      ctx.fillStyle = fill;
      if (q <= 0) {
        ctx.fillRect(x, y, w, h);
        return;
      }
      ctx.beginPath();
      ctx.moveTo(x + q, y);
      ctx.arcTo(x + w, y, x + w, y + h, q);
      ctx.arcTo(x + w, y + h, x, y + h, q);
      ctx.arcTo(x, y + h, x, y, q);
      ctx.arcTo(x, y, x + w, y, q);
      ctx.fill();
    },
    E: function (x, y, rx, ry, fill) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    },
    O: function (x, y, r, color, w) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    },
    P: function (d, fill) {
      ctx.fillStyle = fill;
      ctx.fill(path2d(d));
    },
    L: function (d, color, w) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.stroke(path2d(d));
    }
  };
  return k;
}
