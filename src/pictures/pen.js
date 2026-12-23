import {luminance, mix} from './color.js';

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

var SHARED = { ink: '#3A2E26', cer: '#FDFBF6', cerS: '#E2D9C8', steel: '#A9B9BD', steelD: '#74878D', leaf: '#6F9A5F', leafD: '#4F7A43', leafL: '#8DB57A', wood: '#D29A66', woodL: '#E4B585', woodD: '#B0764A', water: '#9AD3E3', grime: '#8A6A3C', grimeD: '#6B4F2A', red: '#D9573B', skin: '#E9C7A4', white: '#FFFFFF' };

// Palet satu adegan: warna benda dari gaya, dinding dan meja dari panggung.
export function paletteFor(look, set) {
  var dark = luminance(set.wall) < 0.25;
  var top = set.top;
  return Object.assign({}, SHARED, {
    cab: look.cab, cabD: mix(look.cab, '#000000', 0.22), cabL: mix(look.cab, '#FFFFFF', 0.22),
    acc: look.acc, accD: mix(look.acc, '#000000', 0.22), hi: look.hi, hiD: mix(look.hi, '#000000', 0.16), hiL: mix(look.hi, '#FFFFFF', 0.45), blue: look.blue,
    wall: set.wall, line: dark ? mix(set.wall, '#FFFFFF', 0.09) : mix(set.wall, '#7A4A20', 0.1), tone: dark ? mix(set.wall, '#FFFFFF', 0.14) : mix(set.wall, look.hi, 0.42),
    wallD: mix(set.wall, dark ? '#000000' : '#8A7A60', 0.2), lineD: mix(set.wall, dark ? '#FFFFFF' : '#6B5535', dark ? 0.06 : 0.3),
    top: top, topL: mix(top, '#FFFFFF', 0.24), topD: mix(top, '#000000', 0.18), dark: dark
  });
}

export function createPen(ctx, pal, set, t) {
  var k = {
    ctx: ctx,
    C: pal,
    set: set,
    t: t,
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
