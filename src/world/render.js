// Renderer Dunia Vektor: fungsi murni dari waktu (ms) → satu frame 1080x1920.
// Dipakai apa adanya oleh pratinjau, ekspor MP4, dan ekspor PNG.
import {resolveIconDef} from '../icons/mapping.js';
import {traceSvgPathToCanvas, drawRoundedRect} from '../lib/canvas-shapes.js';
import {breakWordToFit, buildHeadlineSegments, easeOutBack, easeOutCubic} from '../render/canvas.js';
import {PAL, PROPS, LAYOUT, createPen, drawPlane, drawVan, drawCloud} from './assets.js';
import {WORLD_LENGTH, altitudeAt, buildWorldEvents, clamp01, smooth, travelAt} from './timeline.js';

var FONT = '"Poppins", "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
var HERO_X = 330; // posisi kendaraan di dalam panel pemandangan
var VIEW = { x: 72, y: 402, w: 936, h: 436 };
var GROUND = 350; // garis tanah relatif terhadap panel

var LABELS = {
  id: { start: 'MULAI', end: 'SAMPAI', step: 'LANGKAH', ready: 'SIAP-SIAP', status: ['BERANGKAT', 'DI PERJALANAN', 'SEPARUH JALAN', 'HAMPIR SAMPAI', 'SAMPAI!'], list: '3 langkah', now: 'Sekarang', progress: 'Progres', left: 'Sisa waktu', sec: 'dtk', goal: 'Tujuan', on: 'Sampai', off: 'Menuju', trip: 'Perjalanan' },
  en: { start: 'START', end: 'ARRIVED', step: 'STEP', ready: 'GET READY', status: ['DEPARTING', 'ON THE WAY', 'HALFWAY THERE', 'ALMOST THERE', 'ARRIVED!'], list: '3 steps', now: 'Now', progress: 'Progress', left: 'Time left', sec: 'sec', goal: 'Goal', on: 'Reached', off: 'On course', trip: 'Journey' }
};

function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function mixStops(stops, p) {
  var f = clamp01(p) * (stops.length - 1);
  var i = Math.min(stops.length - 2, Math.floor(f));
  var a = hex(stops[i]);
  var b = hex(stops[i + 1]);
  var k = f - i;
  return 'rgb(' + a.map(function (v, n) { return Math.round(v + (b[n] - v) * k); }).join(',') + ')';
}
var SKY_TOP = ['#8FC6E3', '#B9D6DA', '#E8CF95', '#DD9150', '#B4552F'];
var SKY_LOW = ['#CFE6EC', '#DCE3CF', '#F0D9A0', '#E8A862', '#CF6E3E'];

function font(ctx, weight, size) {
  ctx.font = weight + ' ' + size + 'px ' + FONT;
}

function wrap(ctx, text, maxW) {
  var words = [];
  String(text || '').trim().split(/\s+/).forEach(function (w) {
    words = words.concat(breakWordToFit(ctx, w, maxW));
  });
  var lines = [];
  var cur = '';
  words.forEach(function (w) {
    var next = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(next).width > maxW) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  });
  if (cur) lines.push(cur);
  return lines;
}

// Perkecil font sampai blok muat. Tidak pernah memotong teks utama.
function fitBlock(ctx, segments, maxW, maxH, size, minSize, leading) {
  for (var s = size; ; s -= 4) {
    var lines = [];
    var tooWide = false;
    segments.forEach(function (seg) {
      var px = Math.round(s * (seg.accent ? 1.16 : 1));
      font(ctx, seg.accent ? 800 : 700, px);
      // Kecilkan font dulu sebelum terpaksa memenggal kata panjang.
      tooWide = tooWide || String(seg.text).split(/\s+/).some(function (w) { return ctx.measureText(w).width > maxW; });
      wrap(ctx, seg.text, maxW).forEach(function (l) {
        lines.push({ text: l, size: px, accent: !!seg.accent });
      });
    });
    var h = lines.reduce(function (sum, l) { return sum + l.size * leading; }, 0);
    if ((h <= maxH && !tooWide) || s <= minSize) return { lines: lines, height: h };
  }
}

function drawBlock(pen, block, y, accentP, baseP) {
  var ctx = pen.ctx;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  block.lines.forEach(function (l) {
    var h = l.size * 1.18;
    var p = l.accent ? accentP : baseP;
    if (p > 0.001) {
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 1.6);
      var s = 0.8 + 0.2 * easeOutBack(p);
      ctx.translate(540, y + h / 2);
      ctx.scale(s, s);
      font(ctx, l.accent ? 800 : 700, l.size);
      pen.text(l.text, 0, 0, l.accent ? PAL.gold : PAL.cream);
      ctx.restore();
    }
    y += h;
  });
}

function drawIcon(pen, iconId, cx, cy, px, color, drawP) {
  var ctx = pen.ctx;
  var def = resolveIconDef(iconId);
  if (!def || !def.shapes) return;
  ctx.save();
  ctx.translate(cx - px / 2, cy - px / 2);
  ctx.scale(px / 24, px / 24);
  ctx.lineWidth = pen.wire ? 1 : 2;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = pen.wire ? pen.wireColor : color;
  // Efek "digambar tangan": garis tumbuh lewat dash.
  if (drawP < 1) ctx.setLineDash([Math.max(0.01, 70 * drawP), 200]);
  def.shapes.forEach(function (s) {
    if (s.t === 'path') traceSvgPathToCanvas(ctx, s.d);
    else if (s.t === 'rect') drawRoundedRect(ctx, s.x, s.y, s.w, s.h, s.rx || 0);
    else {
      ctx.beginPath();
      if (s.t === 'circle') ctx.arc(s.cx, s.cy, s.r, 0, Math.PI * 2);
      else if (s.t === 'line') { ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); }
    }
    ctx.stroke();
  });
  ctx.restore();
}

// ---- Papan split-flap ----
var GLYPHS = 'ABCDEFGHIKLMNOPRSTUVWY0123456789';
function flapRow(pen, x, y, w, h, count, prev, next, sinceMs, color) {
  var ctx = pen.ctx;
  var gap = 6;
  var cw = (w - gap * (count - 1)) / count;
  var pad = function (s) {
    var str = String(s).slice(0, count);
    var left = Math.floor((count - str.length) / 2);
    return (' '.repeat(left) + str).padEnd(count, ' ');
  };
  var a = pad(prev);
  var b = pad(next);
  font(ctx, 800, Math.round(h * 0.62));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (var i = 0; i < count; i++) {
    var cx = x + i * (cw + gap);
    pen.rect(cx, y, cw, h, 7, PAL.cell);
    var ch = b[i];
    var settle = 170 + i * 32;
    var flip = 1;
    if (a[i] !== b[i] && sinceMs < settle) {
      var tick = Math.floor(sinceMs / 55);
      ch = GLYPHS[(tick * 7 + i * 11) % GLYPHS.length];
      flip = 0.25 + 0.75 * Math.abs(Math.cos((sinceMs / 55) * Math.PI));
    }
    if (ch !== ' ') {
      ctx.save();
      ctx.translate(cx + cw / 2, y + h / 2 + 2);
      ctx.scale(1, flip);
      pen.text(ch, 0, 0, color);
      ctx.restore();
    }
    if (!pen.wire) {
      ctx.fillStyle = 'rgba(5,11,24,0.4)';
      ctx.fillRect(cx, y + h / 2 - 1, cw, 2);
    }
  }
}

function heroMark(pen, st, x, y, scale, rot, gear, dist) {
  var prev = pen.wireColor;
  pen.wireColor = PAL.cream;
  if (st.world === 'udara') {
    pen.at(x, y, scale, rot, function () { pen.ctx.translate(-200, -110); drawPlane(pen, gear); });
  } else {
    pen.at(x, y, scale, rot, function () { pen.ctx.translate(-170, -90); drawVan(pen, dist, 2 * Math.sin(st.ms / 70)); });
  }
  pen.wireColor = prev;
}

// ---- Panel pemandangan ----
function drawScenery(pen, st) {
  var ctx = pen.ctx;
  var ev = st.ev;
  var p = travelAt(ev, st.ms);
  var cam = p * WORLD_LENGTH;
  var alt = altitudeAt(st.world, p);
  var before = altitudeAt(st.world, travelAt(ev, st.ms - 60));
  var climb = (altitudeAt(st.world, travelAt(ev, st.ms + 60)) - before) / 120;
  var W = VIEW.w;
  var H = VIEW.h;

  ctx.save();
  ctx.translate(VIEW.x, VIEW.y);
  if (pen.wire) pen.rect(0, 0, W, H, 26, '');
  drawRoundedRect(ctx, 0, 0, W, H, 26);
  ctx.clip();
  if (!pen.wire) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixStops(SKY_TOP, p));
    g.addColorStop(1, mixStops(SKY_LOW, p));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  var sunY = 110 + 130 * p;
  if (!pen.wire) pen.circle(760 - 60 * p, sunY, 66, 'rgba(255,226,150,0.28)');
  pen.circle(760 - 60 * p, sunY, 40, '#F2C24F');

  // Awan jauh (paralaks 0,18) — tetap hanyut saat kendaraan berhenti.
  var i;
  for (i = 0; i < 6; i++) {
    var span = W + 260;
    var cx = (((i * 251 - cam * 0.18 - st.ms * 0.008) % span) + span) % span - 180;
    pen.at(cx, 56 + ((i * 47) % 100), 0.7 + (i % 3) * 0.2, 0, function () { drawCloud(pen, 'rgba(255,252,244,0.55)'); });
  }

  // Gunung: dua lapis paralaks, turun saat ketinggian naik.
  [[0.1, 20, '#5D7399', 460, 180], [0.24, 46, PAL.navy, 520, 150]].forEach(function (m, li) {
    var off = cam * m[0];
    var first = Math.floor(off / m[3]) - 1;
    var y0 = GROUND + alt * m[1];
    for (var k = first; k < first + 5; k++) {
      var hgt = m[4] + (((k * 37 + li * 19) % 60) + 60) % 60;
      var mx = k * m[3] - off + 140;
      ctx.save();
      ctx.translate(mx, y0);
      pen.fill('M-330 60 L-120 ' + (-hgt * 0.62) + ' L-70 ' + (-hgt * 0.52) + ' L20 ' + (-hgt) + ' L90 ' + (-hgt * 0.7) + ' L330 60 Z', m[2]);
      ctx.restore();
    }
  });

  // Daratan: mengecil & turun saat terbang.
  var gy = GROUND + alt * 40;
  var gs = 1 - alt * 0.48;
  pen.rect(-10, gy - 26 * alt, W + 20, 260, 0, PAL.green);
  if (alt > 0.05 && !pen.wire) {
    ctx.globalAlpha = alt;
    for (i = 0; i < 9; i++) {
      var fx = (((i * 173 - cam * 0.55) % (W + 300)) + W + 300) % (W + 300) - 200;
      pen.fill('M' + fx + ' ' + (gy + 22) + ' l70 -26 l110 0 l-60 26 Z', i % 3 === 0 ? '#3E8FB0' : i % 3 === 1 ? '#6E8F3C' : '#29502F');
    }
    ctx.globalAlpha = 1;
  }
  LAYOUT[st.world].forEach(function (o) {
    var sx = HERO_X + (o.x - HERO_X - cam) * gs;
    if (sx < -300 || sx > W + 300) return;
    pen.at(sx, gy, gs, 0, function () {
      PROPS[o.type](pen, { w: o.w, h: o.h, seed: o.seed, color: o.color, font: FONT, label: o.sign === 'end' ? st.L.end : st.L.start });
    });
  });
  // Jalan / landasan
  if (alt < 0.97) {
    var ry = gy + alt * 120;
    pen.rect(-10, ry, W + 20, 120, 0, PAL.road);
    pen.rect(-10, ry, W + 20, 5, 0, PAL.gold);
    for (i = -1; i < 9; i++) pen.rect(i * 130 - (cam % 130), ry + 50, 66, 7, 3, PAL.cream);
  }

  // Pin langkah: lewat tepat di bawah kendaraan di tengah tiap langkah.
  ev.steps.forEach(function (s, n) {
    var px = HERO_X + (travelAt(ev, s.midMs) * WORLD_LENGTH - cam) * gs;
    if (px < -140 || px > W + 140) return;
    var label = st.L.step + ' ' + (n + 1);
    font(ctx, 800, 24);
    var tw = ctx.measureText(label).width + 36;
    var py = gy + 26 + 42 * (1 - alt);
    pen.rect(px - 2, py, 4, 26, 1, PAL.cream);
    pen.circle(px, py + 28, 7, PAL.gold);
    pen.rect(px - tw / 2, py - 34, tw, 42, 21, PAL.ink);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    pen.text(label, px, py - 12, PAL.gold);
  });

  // Kendaraan
  var bob = Math.sin(st.ms / 420) * 5 * (0.2 + alt);
  if (st.world === 'udara') {
    heroMark(pen, st, HERO_X, GROUND - 28 - alt * 172 + bob, 0.8, Math.max(-0.26, Math.min(0.12, -climb * 260)), 1 - smooth(alt * 4), cam);
  } else {
    heroMark(pen, st, HERO_X, GROUND + 4, 0.74, 0, 0, cam);
  }
  // Awan dekat melintas di depan kamera saat terbang.
  if (alt > 0.02) {
    ctx.globalAlpha = Math.min(1, alt * 1.4);
    for (i = 0; i < 3; i++) {
      var nspan = W + 700;
      var nx = (((i * 560 - cam * 1.25) % nspan) + nspan) % nspan - 320;
      pen.at(nx, 210 + i * 46, 1.7, 0, function () { drawCloud(pen, 'rgba(255,252,244,0.9)'); });
    }
    ctx.globalAlpha = 1;
  }

  // Lencana
  font(ctx, 700, 26);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  var bw = ctx.measureText(st.L.trip).width + 40;
  pen.rect(20, 20, bw, 48, 24, 'rgba(10,16,32,0.86)');
  pen.text(st.L.trip, 40, 45, PAL.cream);
  var done = st.stepsDone;
  pen.rect(W - 132, 20, 112, 56, 28, 'rgba(10,16,32,0.86)');
  font(ctx, 800, 34);
  ctx.textAlign = 'center';
  pen.text(done + '/3', W - 76, 49, PAL.gold);
  ctx.restore();
}

function check(pen, x, y, r, p, sincePopMs) {
  pen.circle(x, y, r, p > 0 ? PAL.orange : '#D9D2C3');
  if (p <= 0) {
    pen.circle(x, y, r - 3, '#FFFFFF');
    return;
  }
  var ctx = pen.ctx;
  if (sincePopMs < 420 && !pen.wire) {
    ctx.globalAlpha = 1 - sincePopMs / 420;
    ctx.strokeStyle = PAL.orange;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r + sincePopMs * 0.07, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.setLineDash([Math.max(0.01, 40 * p), 100]);
  pen.stroke('M' + (x - r * 0.42) + ' ' + y + ' l' + r * 0.32 + ' ' + r * 0.34 + ' l' + r * 0.55 + ' ' + -r * 0.66, '#FFFFFF', 5);
  ctx.restore();
}

function drawChecklist(pen, st) {
  var ctx = pen.ctx;
  var x = 72, y = 856, w = 560, h = 292;
  pen.rect(x, y, w, h, 24, PAL.cream);
  font(ctx, 800, 30);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  pen.text(st.L.list, x + 28, y + 38, PAL.ink);
  for (var i = 0; i < 3; i++) {
    var s = st.ev.steps[i];
    var ry = y + 68 + i * 72;
    var active = st.sceneIdx === i + 2;
    pen.rect(x + 14, ry, w - 28, 64, 14, active ? '#F7DFA3' : '#FFFFFF');
    var on = clamp01((st.ms - s.startMs - 120) / 260);
    if (on > 0) {
      var scene = st.scenes[i + 2];
      ctx.save();
      ctx.globalAlpha *= on;
      drawIcon(pen, scene.icon, x + 48, ry + 32, 36, PAL.rust, 1);
      var maxW = w - 170;
      var size = 27;
      var lines;
      do {
        font(ctx, 600, size);
        lines = wrap(ctx, scene.text, maxW);
        size -= 1;
      } while ((lines.length > 2 || (lines.length === 2 && size > 23)) && size > 18);
      if (lines.length > 2) lines = [lines[0], lines[1].replace(/\s*\S+$/, '') + '…'];
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var lh = (size + 1) * 1.12;
      lines.forEach(function (l, n) {
        pen.text(l, x + 80, ry + 33 + (n - (lines.length - 1) / 2) * lh, PAL.ink);
      });
      ctx.restore();
    } else {
      // Langkah berikutnya disembunyikan: bikin penasaran, bukan bocoran.
      pen.circle(x + 48, ry + 32, 15, '#E4DDCF');
      pen.rect(x + 80, ry + 24, 210 + i * 40, 16, 8, '#E4DDCF');
    }
    check(pen, x + w - 48, ry + 32, 19, easeOutCubic((st.ms - s.checkMs) / 240), st.ms - s.checkMs);
  }
}

function drawNowCard(pen, st) {
  var ctx = pen.ctx;
  var x = 648, y = 856, w = 360, h = 292;
  pen.rect(x, y, w, h, 24, PAL.card);
  font(ctx, 800, 30);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  pen.text(st.L.now, x + 28, y + 38, PAL.cream);
  if (!pen.wire) pen.circle(x + w - 38, y + 38, 7 + 2 * Math.sin(st.ms / 180), '#6FCF7C');
  var cx = x + w / 2;
  var cy = y + 172;
  var local = clamp01((st.ms - st.scene.startMs) / (st.scene.endMs - st.scene.startMs));
  pen.circle(cx, cy, 92, PAL.cell);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = pen.wire ? 2 : 9;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * local);
  ctx.stroke();
  ctx.restore();
  var since = st.ms - st.scene.startMs;
  var pop = 0.86 + 0.14 * easeOutBack(since / 420);
  drawIcon(pen, st.scene.icon, cx, cy + Math.sin(st.ms / 360) * 3, 108 * pop, PAL.cream, clamp01((since - 140) / 620));
}

function drawMeters(pen, st) {
  var ctx = pen.ctx;
  var y = 1166, h = 170, w = 301;
  var total = st.totalMs;
  var p = clamp01(st.ms / total);
  ctx.textBaseline = 'middle';
  function title(str, x, color) {
    font(ctx, 700, 26);
    ctx.textAlign = 'left';
    pen.text(str, x + 24, y + 34, color);
  }
  function value(str, x, color) {
    font(ctx, 800, 40);
    ctx.textAlign = 'left';
    pen.text(str, x + 24, y + 133, color);
  }
  var x1 = 72;
  pen.rect(x1, y, w, h, 24, PAL.orange);
  title(st.L.progress, x1, PAL.ink);
  pen.rect(x1 + 22, y + 60, w - 44, 32, 11, PAL.ink);
  pen.rect(x1 + 28, y + 66, Math.max(10, (w - 56) * p), 20, 7, PAL.cream);
  value(Math.round(p * 100) + '%', x1, PAL.ink);

  var x2 = x1 + w + 16.5;
  pen.rect(x2, y, w, h, 24, PAL.cream);
  title(st.L.left, x2, PAL.ink);
  value(Math.ceil((total - st.ms) / 1000) + ' ' + st.L.sec, x2, PAL.ink);
  var dx = x2 + w - 66;
  var dy = y + 102;
  pen.circle(dx, dy, 44, PAL.navy);
  pen.circle(dx, dy, 37, '#FFFFFF');
  for (var k = 0; k < 12; k++) {
    var a = (k / 12) * Math.PI * 2;
    pen.circle(dx + Math.cos(a) * 30, dy + Math.sin(a) * 30, 2, PAL.navy);
  }
  ctx.save();
  ctx.lineCap = 'round';
  var ha = p * Math.PI * 2 - Math.PI / 2;
  pen.stroke('M' + dx + ' ' + dy + ' L' + (dx + Math.cos(ha) * 19) + ' ' + (dy + Math.sin(ha) * 19), PAL.ink, 6);
  var ma = (st.ms / 1000) * Math.PI * 2 / 4 - Math.PI / 2;
  pen.stroke('M' + dx + ' ' + dy + ' L' + (dx + Math.cos(ma) * 27) + ' ' + (dy + Math.sin(ma) * 27), PAL.orange, 4);
  ctx.restore();

  var x3 = x2 + w + 16.5;
  var on = smooth((st.ms - st.ev.arriveMs) / 220);
  pen.rect(x3, y, w, h, 24, PAL.gold);
  title(st.L.goal, x3, PAL.ink);
  pen.rect(x3 + 22, y + 54, 78, 40, 20, on > 0.5 ? PAL.ink : '#9A7F33');
  pen.circle(x3 + 42 + 38 * on, y + 74, 15, '#FFFFFF');
  value(on > 0.5 ? st.L.on : st.L.off, x3, PAL.ink);
}

function drawBoard(pen, st) {
  var idx = st.sceneIdx;
  var L = st.L;
  function row1(i) { return i <= 1 ? (i < 1 ? '' : L.ready) : L.step + ' ' + (i - 1); }
  function row2(i) { return i < 1 ? '' : L.status[i - 1]; }
  var since = st.ms - st.scene.startMs;
  var arrived = idx === 4 && st.ms >= st.ev.arriveMs;
  pen.rect(72, 212, 936, 174, 24, PAL.card);
  flapRow(pen, 92, 230, 896, 84, 11, row1(idx - 1), row1(idx), since, PAL.cream);
  flapRow(pen, 92, 324, 896, 46, 18,
    arrived ? row2(idx) : row2(idx - 1), arrived ? L.status[4] : row2(idx),
    arrived ? st.ms - st.ev.arriveMs : since, PAL.gold);
}

function drawDashboard(pen, st) {
  var ctx = pen.ctx;
  var since = st.ms - st.ev.boardMs;
  // Kartu masuk berurutan dengan pegas ringan.
  [
    [540, 299, drawBoard], [540, 620, drawScenery], [352, 1002, drawChecklist], [828, 1002, drawNowCard], [540, 1251, drawMeters]
  ].forEach(function (c, i) {
    var p = clamp01((since - i * 85) / 430);
    if (p <= 0) return;
    ctx.save();
    if (p < 1) {
      var s = 0.82 + 0.18 * easeOutBack(p);
      ctx.globalAlpha = clamp01(p * 2.4);
      ctx.translate(c[0], c[1] + 70 * (1 - easeOutCubic(p)));
      ctx.scale(s, s);
      ctx.translate(-c[0], -c[1]);
    }
    c[2](pen, st);
    ctx.restore();
  });
}

function drawCaption(pen, st) {
  var ctx = pen.ctx;
  var since = st.ms - st.scene.startMs;
  var segs = buildHeadlineSegments(st.scene);
  var block = fitBlock(ctx, segs, 900, 236, 54, 32, 1.18);
  var enter = st.sceneIdx === 1 ? since - 380 : since - 60;
  var out = clamp01((st.scene.endMs - st.ms) / 110);
  ctx.save();
  ctx.globalAlpha = st.sceneIdx === 4 ? 1 : out;
  drawBlock(pen, block, 1358 + (236 - block.height) / 2, clamp01((enter - 220) / 300), clamp01(enter / 260));
  ctx.restore();
}

function drawOpenSky(pen, st, localMs) {
  // Latar hook & CTA: gelap, awan hanyut, kendaraan besar.
  var ctx = pen.ctx;
  var air = st.world === 'udara';
  for (var i = 0; i < 5; i++) {
    var span = 1500;
    var x = (((i * 311 - localMs * (0.09 + (i % 3) * 0.05)) % span) + span) % span - 260;
    pen.at(x, 1130 + ((i * 83) % 300), 1.3 + (i % 3) * 0.45, 0, function () { drawCloud(pen, i % 2 ? '#2B344B' : '#3A435B'); });
  }
  var fly = easeOutCubic(localMs / 900);
  if (!air) {
    pen.rect(-10, 1452, 1100, 6, 0, PAL.gold);
    pen.rect(-10, 1458, 1100, 70, 0, PAL.road);
    for (var k = -1; k < 8; k++) pen.rect(k * 180 - ((localMs * 0.55) % 180), 1490, 90, 8, 4, PAL.cream);
  }
  var baseY = air ? 1130 : 1326;
  var y = baseY + (air ? Math.sin(st.ms / 480) * 12 : 0);
  // Garis angin
  ctx.save();
  ctx.lineCap = 'round';
  for (var w = 0; w < 4; w++) {
    var wx = 220 - ((localMs * 1.1 + w * 210) % 620);
    pen.stroke('M' + wx + ' ' + (baseY - 60 + w * 46) + ' h110', 'rgba(246,241,231,0.22)', 5);
  }
  ctx.restore();
  heroMark(pen, st, st.sceneIdx === 0 ? 380 + 160 * fly : -420 + 960 * fly, y, air ? 2 : 2.05, air ? -0.07 + 0.02 * Math.sin(st.ms / 700) : 0, 0, localMs * 0.55);
}

function drawHook(pen, st) {
  var ctx = pen.ctx;
  drawOpenSky(pen, st, st.ms);
  var block = fitBlock(ctx, buildHeadlineSegments(st.scene), 900, 560, 100, 48, 1.18);
  // Baris pertama sudah tampil di frame 0 supaya sampul & detik pertama tidak kosong.
  drawBlock(pen, block, 300 + (560 - block.height) / 2, clamp01((st.ms - st.ev.accentMs) / 320), 0.72 + 0.28 * clamp01(st.ms / 260));
}

function drawCta(pen, st) {
  var ctx = pen.ctx;
  var local = st.ms - st.ev.ctaMs;
  drawOpenSky(pen, st, local);
  var text = String(st.scene.text || '').trim().replace(/\s+/g, ' ');
  var m = text.match(/^(.+?[?!.])\s+(.+)$/);
  var pillP = clamp01((st.ms - st.ev.ctaPillMs) / 380);
  var y = 470;
  if (m) {
    var head = fitBlock(ctx, [{ text: m[1] }], 900, 250, 84, 44, 1.18);
    drawBlock(pen, head, 420 - head.height / 2, 1, clamp01(local / 260));
    y = 640;
  }
  if (pillP <= 0) return;
  var size = 76;
  var lines;
  do {
    font(ctx, 800, size);
    lines = wrap(ctx, m ? m[2] : text, 780);
    size -= 4;
  } while (lines.length > 2 && size > 44);
  size += 4;
  var w = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; })) + 120;
  var h = lines.length * size * 1.18 + 76;
  var pulse = 1 + 0.018 * Math.sin(Math.max(0, local - 1000) / 190);
  pen.at(540, y, (0.7 + 0.3 * easeOutBack(pillP)) * pulse, 0, function () {
    ctx.globalAlpha = clamp01(pillP * 2);
    pen.rect(-w / 2, -h / 2, w, h, Math.min(80, h / 2), PAL.gold);
    font(ctx, 800, size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach(function (l, i) { pen.text(l, 0, 3 + (i - (lines.length - 1) / 2) * size * 1.18, PAL.ink); });
  });
}

// params: {world, scenes, lang}
export function renderWorldFrame(ctx, timeMs, params) {
  var scenes = params.scenes;
  var total = scenes[scenes.length - 1].endMs;
  var ms = Math.max(0, Math.min(total, timeMs));
  var idx = 0;
  while (idx < scenes.length - 1 && ms >= scenes[idx].endMs) idx += 1;
  var ev = buildWorldEvents(scenes);
  var st = {
    world: params.world, scenes: scenes, scene: scenes[idx], sceneIdx: idx, ms: ms, totalMs: total, ev: ev,
    L: LABELS[params.lang] || LABELS.id,
    stepsDone: ev.steps.filter(function (s) { return ms >= s.checkMs; }).length
  };
  var pen = createPen(ctx);
  ctx.save();
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, 1080, 1920);
  if (idx === 0) {
    drawHook(pen, st);
  } else if (idx === 5) {
    drawCta(pen, st);
  } else {
    var wireP = clamp01((ms - ev.wireMs) / (ev.wireDurMs * 0.62));
    var cut = 200 + 1150 * wireP;
    if (wireP < 1) {
      ctx.save();
      if (wireP > 0) {
        ctx.beginPath();
        ctx.rect(0, cut, 1080, 1920 - cut);
        ctx.clip();
      }
      drawDashboard(pen, st);
      ctx.restore();
    }
    if (wireP > 0) {
      // Sapuan yang membuka kerangka vektor: gambar yang sama, hanya garisnya.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 1080, cut);
      ctx.clip();
      pen.wire = true;
      drawDashboard(pen, st);
      pen.wire = false;
      ctx.restore();
      if (wireP < 1) {
        ctx.fillStyle = PAL.gold;
        ctx.fillRect(40, cut - 3, 1000, 6);
      }
    }
    drawCaption(pen, st);
  }
  ctx.restore();
}
