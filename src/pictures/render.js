// Naskah → rencana → satu frame 1080x1920. Fungsi murni dari waktu, dipakai
// apa adanya oleh pratinjau, PNG, dan MP4.
import {resolveIconDef} from '../icons/mapping.js';
import {drawRoundedRect, traceSvgPathToCanvas} from '../lib/canvas-shapes.js';
import {breakWordToFit} from '../render/canvas.js';
import {clamp01, createPen, ease, paletteFor, pop} from './pen.js';
import {planPictures} from './read.js';
import {RECIPES} from './recipes.js';

var FONT = '"Poppins", "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
var SLIDE_MS = 380;
var TEXT = { top: 226, h: 340, w: 900 };
// Resep yang memuat angka/tulisan tidak boleh dicerminkan.
var NO_FLIP = { timer: 1, list: 1, calendar: 1, neutral: 1, study: 1, letter: 1, folder: 1, voice: 1, phone: 1, breath: 1 };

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
function setFont(ctx, size) {
  ctx.font = '800 ' + size + 'px ' + FONT;
}
// Teks selalu utuh: ukuran huruf mengecil sampai muat.
function fitText(ctx, segs) {
  for (var size = 108; ; size -= 4) {
    setFont(ctx, size);
    var tooWide = false;
    var lines = [];
    segs.forEach(function (seg) {
      tooWide = tooWide || String(seg.text).split(/\s+/).some(function (w) { return ctx.measureText(w).width > TEXT.w; });
      wrap(ctx, seg.text, TEXT.w).forEach(function (l) { lines.push({ text: l, accent: !!seg.accent }); });
    });
    if ((lines.length * size * 1.16 <= TEXT.h && !tooWide) || size <= 32) return { size: size, lines: lines };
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

function drawScene(ctx, scenes, idx, ms, plans, params) {
  var scene = scenes[idx];
  var plan = plans[idx];
  var pal = paletteFor(params.style);
  var k = createPen(ctx, pal);
  var dur = Math.max(1, scene.endMs - scene.startMs);
  var local = Math.max(0, ms - scene.startMs);
  var e = Object.assign({}, plan, { t: local / 1000, p: clamp01(local / dur), font: FONT, drawIcon: iconDrawer(scene.icon) });
  // Naskah yang meminta gambar sama dua kali: dekatkan kamera di yang kedua.
  var zoom = 1 + e.p * 0.03 + (plan.repeat ? 0.14 : 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1080, 1920);
  ctx.clip();
  k.R(0, 0, 1080, 1920, 0, plan.dirty ? pal.wallD : pal.wall);
  ctx.save();
  // Jangkar di atas gambar: saat membesar tidak pernah naik menutupi teks.
  ctx.translate(540, 640);
  ctx.scale(params.flip && !NO_FLIP[plan.recipe] ? -zoom : zoom, zoom);
  ctx.translate(-540, -640);
  (RECIPES[plan.recipe] || RECIPES.neutral)(k, e);
  ctx.restore();

  var dark = plan.recipe === 'focus';
  var fit = fitText(ctx, splitHeadline(scene.text));
  var lh = fit.size * 1.16;
  var y = TEXT.top + (TEXT.h - fit.lines.length * lh) / 2 + lh / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fit.lines.forEach(function (l, i) {
    var q = pop((local - 60 - i * 110) / 380);
    k.g(540, y + i * lh, { s: 0.86 + 0.14 * q, a: clamp01((local - 60 - i * 110) / 160) }, function () {
      setFont(ctx, fit.size);
      ctx.fillStyle = l.accent ? (dark ? pal.hi : pal.accD) : (dark ? '#FFF8EA' : pal.ink);
      ctx.fillText(l.text, 0, 0);
    });
  });
  ctx.restore();
}

export function renderPictureFrame(ctx, timeMs, params) {
  var scenes = params.scenes;
  var total = scenes[scenes.length - 1].endMs;
  var ms = Math.max(0, Math.min(total, timeMs));
  var idx = 0;
  while (idx < scenes.length - 1 && ms >= scenes[idx].endMs) idx += 1;
  var plans = plansFor(scenes, params.title || '');
  var slide = idx ? ease((ms - scenes[idx].startMs) / SLIDE_MS) : 1;
  if (slide < 1) {
    ctx.save();
    ctx.translate(-1080 * slide, 0);
    drawScene(ctx, scenes, idx - 1, scenes[idx].startMs, plans, params);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(1080 * (1 - slide), 0);
  drawScene(ctx, scenes, idx, ms, plans, params);
  ctx.restore();
}
