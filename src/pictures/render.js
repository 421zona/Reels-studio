// Naskah → rencana → satu frame 1080x1920. Fungsi murni dari waktu, dipakai
// apa adanya oleh pratinjau, PNG, dan MP4.
import {resolveIconDef} from '../icons/mapping.js';
import {drawRoundedRect, traceSvgPathToCanvas} from '../lib/canvas-shapes.js';
import {breakWordToFit} from '../render/canvas.js';
import {luminance, mix} from './color.js';
import {clamp01, createPen, ease, paletteFor, pop} from './pen.js';
import {RECIPES} from './recipes.js';
import {stageFor} from './stage.js';
import {applyGlitchPost} from '../motion/presets.js';

var FONT = '"Poppins", "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
var SERIF = 'Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif';
var ENTER_MS = 440;
// Kotak teks per komposisi; gambar menempati sisanya.
var BOXES = {
  top: { top: 226, h: 340, w: 900 },
  card: { top: 232, h: 320, w: 790 },
  panel: { top: 1330, h: 280, w: 900 }
};
var PANEL_Y = 1276;
// Benda yang berdiri rendah diangkat lebih tinggi supaya tidak tertutup panel.
var LIFT = { donate: 460, deliver: 470, toysort: 460, toycheck: 460, toywash: 460, booksort: 460, favbooks: 455, bookmend: 460, sizebox: 460, cardboard: 455, boxhouse: 460, crayons: 465, handwash: 455, mixbowl: 460, muffins: 460, totebag: 465, journal: 465, bagwash: 465, emptybag: 465, shoebrush: 470, puzzle: 420, puzzlebox: 460, swap: 465, nametag: 460, listen: 460, scissors: 440, shoes: 485, feast: 515, park: 480, blankets: 460, flashlight: 450, cookies: 455, charity: 460, ricemeasure: 455, rantang: 465, hamper: 475, trash: 455, zakat: 455, pot: 450, iftar: 455, teatable: 455, ketupat: 455, picnic: 480, watering: 450, market: 450, bouquet: 465, balloons: 465, toybox: 470, route: 465, costume: 460, weekline: 470, album: 460, snack: 450, receipt: 440, suitcase: 520, gift: 470, basket: 470, shelf: 450, sort: 470, bookmark: 450 };
// Resep yang memuat angka/tulisan tidak boleh dicerminkan.
var NO_FLIP = { sizebox: 1, puzzlebox: 1, smallshirt: 1, schoolgate: 1, halfday: 1, ricemeasure: 1, market: 1, outfit: 1, gauge: 1, key: 1, cleanplate: 1, balance: 1, steps: 1, route: 1, weekline: 1, slots: 1, review: 1, podium: 1, spotlight: 1, menu: 1, piles: 1, flood: 1, clock: 1, alarm: 1, pause: 1, volume: 1, template: 1, pages: 1, wait: 1, duty: 1, receipt: 1, bills: 1, crossout: 1, idea: 1, timer: 1, list: 1, calendar: 1, neutral: 1, study: 1, letter: 1, folder: 1, voice: 1, phone: 1, breath: 1, toycheck: 1 };

function wrap(ctx, text, maxW) {
  var lines = [];
  var cur = '';
  String(text || '').trim().split(/\s+/).forEach(function (word) {
    breakWordToFit(ctx, word, maxW).forEach(function (w) {
      var next = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(next).width > maxW) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    });
  });
  if (cur) lines.push(cur);
  return lines;
}
// Dua bagian: kalimat pertama lalu kalimat kedua, atau dua baris yang
// panjangnya paling seimbang supaya tidak ada kata yang tercecer.
export function splitHeadline(text) {
  var clean = String(text || '').trim().replace(/\s+/g, ' ');
  var m = clean.match(/^(.+?[?!.])\s+(.+)$/);
  if (m) return [{ text: m[1] }, { text: m[2], accent: true }];
  var words = clean.split(' ');
  if (words.length < 2) return [{ text: clean || ' ', accent: true }];
  var best = 1;
  var bestLen = Infinity;
  for (var i = 1; i < words.length; i++) {
    var len = Math.max(words.slice(0, i).join(' ').length, words.slice(i).join(' ').length);
    if (len < bestLen) {
      bestLen = len;
      best = i;
    }
  }
  return [{ text: words.slice(0, best).join(' ') }, { text: words.slice(best).join(' '), accent: true }];
}
function setFont(ctx, size, serif) {
  ctx.font = (serif ? '700 ' : '800 ') + size + 'px ' + (serif ? SERIF : FONT);
}
// Teks selalu utuh: ukuran huruf mengecil sampai muat.
function fitText(ctx, segs, box, serif) {
  for (var size = 112; ; size -= 4) {
    setFont(ctx, size, serif);
    var tooWide = false;
    var lines = [];
    segs.forEach(function (seg) {
      tooWide = tooWide || String(seg.text).split(/\s+/).some(function (w) { return ctx.measureText(w).width > box.w; });
      wrap(ctx, seg.text, box.w).forEach(function (l) { lines.push({ text: l, accent: !!seg.accent }); });
    });
    if ((lines.length * size * 1.2 <= box.h && !tooWide) || size <= 32) return { size: size, lines: lines };
  }
}

function iconDrawer(iconId) {
  return function (ctx, px, color, p) {
    var def = resolveIconDef(iconId);
    if (!def || !def.shapes) return;
    ctx.save();
    ctx.translate(-px / 2, -px / 2);
    ctx.scale(px / 24, px / 24);
    ctx.lineWidth = 2;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    if (p < 1) ctx.setLineDash([Math.max(0.01, 70 * p), 200]);
    def.shapes.forEach(function (s) {
      ctx.beginPath();
      if (s.t === 'path') traceSvgPathToCanvas(ctx, s.d);
      else if (s.t === 'circle') ctx.arc(s.cx, s.cy, s.r, 0, Math.PI * 2);
      else if (s.t === 'line') { ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); }
      else if (s.t === 'rect') drawRoundedRect(ctx, s.x, s.y, s.w, s.h, s.rx || 0);
      ctx.stroke();
    });
    ctx.restore();
  };
}

// Panel warna di bawah dengan tepi berbeda-beda per video.
var EDGES = {
  wave: 'M0 1276Q135 1216 270 1276T540 1276T810 1276T1080 1276V1920H0Z',
  arc: 'M0 1296Q540 1190 1080 1296V1920H0Z',
  flat: 'M0 1262H1080V1920H0Z',
  zigzag: 'M0 1286L90 1232L180 1286L270 1232L360 1286L450 1232L540 1286L630 1232L720 1286L810 1232L900 1286L990 1232L1080 1286V1920H0Z'
};

function drawHeadline(k, scene, set, motion, local, focus, numbered) {
  var ctx = k.ctx;
  var box = BOXES[set.layout];
  if (numbered && set.layout === 'top') box = { top: 256, h: 324, w: box.w };
  var bg = focus ? '#3A3029' : set.bg;
  var txt = focus ? '#FFF8EA' : set.txt;
  var em = focus ? k.C.hi : set.em;
  var fit = fitText(ctx, splitHeadline(scene.text), box, set.serif);
  var lh = fit.size * 1.2;
  var y = box.top + (box.h - fit.lines.length * lh) / 2 + lh / 2;
  var x0 = set.left ? 540 - box.w / 2 : 540;
  var treat = set.treat;
  ctx.textBaseline = 'middle';
  var nth = 0;
  fit.lines.forEach(function (l, i) {
    var ly = y + i * lh;
    setFont(ctx, fit.size, set.serif);
    var w = ctx.measureText(l.text).width;
    var left = set.left ? x0 : 540 - w / 2;
    var at = local - 70 - i * 120;
    var show = ease(at / 340);
    if (l.accent && treat === 'marker' && at > 0) k.R(left - 22, ly - lh * 0.47, (w + 44) * ease((at - 60) / 320), lh * 0.94, 18, em);
    var fill = !l.accent ? txt : treat === 'marker' ? (luminance(em) < 0.3 ? '#FFFFFF' : '#2B211A') : em;
    function put(text, x, yy) {
      ctx.textAlign = 'left';
      if (treat === 'sticker') {
        ctx.lineJoin = 'round';
        ctx.lineWidth = fit.size * 0.24;
        ctx.strokeStyle = luminance(fill) < 0.4 ? '#FFFFFF' : '#1B1B1B';
        ctx.strokeText(text, x, yy);
      } else if (treat === 'shadow') {
        ctx.fillStyle = mix(bg, '#000000', 0.2);
        ctx.fillText(text, x + 6, yy + 7);
      } else if (treat === 'glow') {
        ctx.shadowColor = fill;
        ctx.shadowBlur = l.accent ? 34 : 14;
      }
      ctx.fillStyle = fill;
      ctx.fillText(text, x, yy);
      ctx.shadowBlur = 0;
    }
    if (motion === 'kinetic-pop') {
      var x = left;
      l.text.split(' ').forEach(function (word) {
        var ww = ctx.measureText(word).width;
        var q = pop((local - 70 - nth * 75) / 300);
        nth += 1;
        k.g(x + ww / 2, ly, { s: q, a: q * 2 }, function () { setFont(ctx, fit.size, set.serif); put(word, -ww / 2, 0); });
        x += ww + ctx.measureText(' ').width;
      });
    } else if (motion === 'mask-reveal') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ly - lh * 0.6, 1080, lh * 1.2);
      ctx.clip();
      if (at > 0) put(l.text, left, ly + (1 - show) * lh * 1.2);
      ctx.restore();
    } else if (motion === 'smooth-zoom') k.g(0, (1 - show) * 46, { a: at / 260 }, function () { put(l.text, left, ly); });
    else {
      var q2 = pop(at / 380);
      k.g(540, ly, { s: 0.84 + 0.16 * q2, a: at / 150 }, function () { put(l.text, left - 540, 0); });
    }
    if (l.accent && treat === 'underline' && at > 160) k.R(left, ly + fit.size * 0.5, w * ease((at - 160) / 380), Math.max(7, fit.size * 0.09), 5, focus ? k.C.hi : em);
  });
}

function drawScene(ctx, scenes, idx, ms, stage, params) {
  var scene = scenes[idx];
  var plan = stage.plans[idx];
  var set = stage.sets[idx];
  var local = Math.max(0, ms - scene.startMs);
  var t = local / 1000;
  var k = createPen(ctx, paletteFor(stage.look, set), set, t);
  var dur = Math.max(1, scene.endMs - scene.startMs);
  var focus = plan.recipe === 'focus';
  var e = Object.assign({}, plan, { t: t, p: clamp01(local / dur), font: FONT, drawIcon: iconDrawer(scene.icon) });
  var gain = params.motion === 'smooth-zoom' ? 1.9 : 1;
  var cam = set.camera;
  var zoom = cam === 'in' ? 1 + e.p * 0.05 * gain : cam === 'out' ? 1 + (1 - ease(e.p)) * 0.08 * gain : 1.05;
  var pan = cam === 'panL' ? 24 - e.p * 48 : cam === 'panR' ? e.p * 48 - 24 : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1080, 1920);
  ctx.clip();
  k.R(0, 0, 1080, 1920, 0, plan.dirty ? k.C.wallD : k.C.wall);
  ctx.save();
  if (set.layout === 'panel') ctx.translate(0, -(LIFT[plan.recipe] || 410));
  // Jangkar di atas gambar: saat membesar tidak pernah naik menutupi teks.
  ctx.translate(540 + pan, 640);
  ctx.scale(stage.flip && !NO_FLIP[plan.recipe] ? -zoom : zoom, zoom);
  ctx.translate(-540, -640);
  (RECIPES[plan.recipe] || RECIPES.neutral)(k, e);
  ctx.restore();

  if (set.layout === 'panel') {
    k.g(0, (1 - ease((local - 40) / 420)) * 660, null, function () {
      k.g(0, -26, null, function () { k.P(EDGES[set.edge], 'rgba(255,255,255,0.55)'); });
      k.P(EDGES[set.edge], set.panel);
    });
  } else if (set.layout === 'card') {
    k.g(540, 392, { s: pop(local / 420), r: idx % 2 ? 1.6 : -1.6 }, function () {
      k.R(-452, -186, 920, 390, 44, 'rgba(0,0,0,0.2)');
      k.R(-460, -200, 920, 390, 44, set.bg);
    });
  }
  // Nomor langkah dan garis progres, dibawa dari tampilan klasik.
  var numbered = idx > 1 && idx < 5;
  if (numbered) k.g(set.layout === 'card' ? 94 : set.layout === 'panel' ? 540 : set.left ? 144 : 540, set.layout === 'panel' ? PANEL_Y - 16 : set.layout === 'card' ? 200 : 192, { s: pop((local - 120) / 380) }, function () {
    k.E(0, 0, 50, 50, focus ? '#FFFFFF' : set.layout === 'panel' ? '#FFFFFF' : set.txt);
    setFont(ctx, 58, false);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = focus || set.layout === 'panel' ? '#2B211A' : set.bg;
    if (set.layout === 'card') {
      k.E(0, 0, 50, 50, k.C.acc);
      ctx.fillStyle = luminance(k.C.acc) < 0.3 ? '#FFFFFF' : '#2B211A';
    }
    ctx.fillText(String(idx - 1), 0, 4);
  });
  drawHeadline(k, scene, set, params.motion, local, focus, numbered);
  var bar = focus ? '#FFF8EA' : plan.night && plan.recipe === 'sleep' ? set.txt : luminance(set.wall) < 0.25 ? '#FFFFFF' : '#2B211A';
  for (var i = 0; i < scenes.length; i++) {
    var bw = 860 / scenes.length;
    k.g(110 + i * bw, 104, { a: 0.2 }, function () { k.R(0, 0, bw - 12, 9, 5, bar); });
    if (i <= idx) k.g(110 + i * bw, 104, { a: 0.75 }, function () { k.R(0, 0, Math.max(9, (bw - 12) * (i < idx ? 1 : e.p)), 9, 5, bar); });
  }
  ctx.restore();
}

// Pergantian adegan. q: 0..1; prev/next menggambar adegan penuh.
var ENTER = {
  slideL: function (ctx, q, prev, next) { shift(ctx, -1080 * q, 0, prev); shift(ctx, 1080 * (1 - q), 0, next); },
  slideR: function (ctx, q, prev, next) { shift(ctx, 1080 * q, 0, prev); shift(ctx, -1080 * (1 - q), 0, next); },
  slideUp: function (ctx, q, prev, next) { shift(ctx, 0, -1920 * q, prev); shift(ctx, 0, 1920 * (1 - q), next); },
  fade: function (ctx, q, prev, next) { next(); overlay(ctx, 1 - q, 1, prev); },
  zoom: function (ctx, q, prev, next) { next(); overlay(ctx, 1 - q * 1.3, 1 + q * 0.6, prev); },
  iris: function (ctx, q, prev, next) {
    prev();
    clipped(ctx, function () { ctx.arc(540, 960, q * 1130, 0, Math.PI * 2); }, next);
  },
  diagonal: function (ctx, q, prev, next) {
    prev();
    clipped(ctx, function () { var x = q * 1900; ctx.moveTo(-10, -10); ctx.lineTo(x, -10); ctx.lineTo(x - 800, 1930); ctx.lineTo(-10, 1930); ctx.closePath(); }, next);
  },
  blinds: function (ctx, q, prev, next) {
    prev();
    clipped(ctx, function () { for (var i = 0; i < 6; i++) ctx.rect(i * 180, 0, 181 * clamp01(q * 1.5 - i * 0.1), 1920); }, next);
  },
  bars: function (ctx, q, prev, next, look) {
    // Dua sapuan warna, lalu adegan baru.
    prev();
    [[look.acc, 0], [look.hi, 0.14]].forEach(function (b) {
      ctx.fillStyle = b[0];
      ctx.fillRect(0, 1920 * (1 - clamp01((q - b[1]) * 1.7)), 1080, 1920);
    });
    var p = clamp01((q - 0.34) / 0.66);
    if (p > 0) clipped(ctx, function () { ctx.rect(0, 1920 * (1 - p), 1080, 1920); }, next);
  },
  glitch: function (ctx, q, prev, next) {
    prev();
    for (var i = 0; i < 9; i++) (function (n) {
      if (q < 0.12 + ((n * 5) % 9) * 0.07) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, n * 214, 1080, 215);
      ctx.clip();
      shift(ctx, (n % 2 ? 1 : -1) * 90 * (1 - q), 0, next);
      ctx.restore();
    })(i);
    if (q > 0.2 && q < 0.75) applyGlitchPost(ctx, { dx: 9 * (1 - q) + 3, alpha: 0.32 });
  }
};
function shift(ctx, x, y, fn) {
  ctx.save();
  ctx.translate(x, y);
  fn();
  ctx.restore();
}
// Adegan lama memudar sebagai satu lembar; kalau tiap bentuk dipudarkan
// sendiri-sendiri, benda di belakangnya ikut tembus.
var sheet = null;
function overlay(ctx, a, s, fn) {
  if (a <= 0) return;
  var w = ctx.canvas.width;
  var h = ctx.canvas.height;
  if (!sheet) sheet = document.createElement('canvas');
  if (sheet.width !== w || sheet.height !== h) {
    sheet.width = w;
    sheet.height = h;
  }
  fn(sheet.getContext('2d'), w, h);
  ctx.save();
  ctx.globalAlpha = clamp01(a);
  ctx.translate(540, 960);
  ctx.scale(s, s);
  ctx.drawImage(sheet, -540, -960, 1080, 1920);
  ctx.restore();
}
function clipped(ctx, path, fn) {
  ctx.save();
  ctx.beginPath();
  path();
  ctx.clip();
  fn();
  ctx.restore();
}

// params: {scenes, title, style, motion, seed}
export function renderPictureFrame(ctx, timeMs, params) {
  var scenes = params.scenes;
  var stage = stageFor(params);
  var total = scenes[scenes.length - 1].endMs;
  var ms = Math.max(0, Math.min(total, timeMs));
  var idx = 0;
  while (idx < scenes.length - 1 && ms >= scenes[idx].endMs) idx += 1;
  var next = function () { drawScene(ctx, scenes, idx, ms, stage, params); };
  var raw = idx ? (ms - scenes[idx].startMs) / ENTER_MS : 1;
  if (raw >= 1) {
    next();
    return;
  }
  var prev = function (sheetCtx, w, h) {
    if (sheetCtx) sheetCtx.setTransform(w / 1080, 0, 0, h / 1920, 0, 0);
    drawScene(sheetCtx || ctx, scenes, idx - 1, scenes[idx].startMs - 1, stage, params);
  };
  var kind = stage.sets[idx].enter;
  ENTER[kind](ctx, kind === 'fade' ? raw : ease(raw), prev, next, stage.look);
}
