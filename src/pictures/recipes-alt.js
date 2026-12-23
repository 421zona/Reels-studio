// Versi lain dari gambar yang paling sering muncul (timer, daftar, kalender)
// supaya satu video tidak memakai gambar yang sama dua kali.
import * as o from './objects.js';
import {table, wall, windowPane} from './places.js';
import {clamp01, ease, pop} from './pen.js';

var SHADE = 'rgba(60,40,20,0.28)';
export function label(k, e, text, x, y, size, color) {
  k.ctx.font = '800 ' + size + 'px ' + e.font;
  k.ctx.textAlign = 'center';
  k.ctx.textBaseline = 'middle';
  k.ctx.fillStyle = color;
  k.ctx.fillText(text, x, y);
}

export function hourglass(k, e) {
  var C = k.C;
  wall(k, false, e.place === 'kitchen');
  table(k, 1430);
  o.plant(k, 930, 1450, 1.4, e.t);
  o.cup(k, 140, 1470, 0, C.blue, false, 1.4);
  k.E(520, 1530, 270, 34, SHADE);
  var p = clamp01(e.p * 0.92 + 0.04);
  k.g(520, 1100, { r: (1 - ease(e.t / 0.6)) * -180 }, function () {
    k.P('M-170-330H170C170-150 40-90 26 0C40 90 170 150 170 330H-170C-170 150-40 90-26 0C-40-90-170-150-170-330Z', 'rgba(225,243,248,0.92)');
    k.ctx.save();
    k.ctx.beginPath();
    k.ctx.rect(-200, -300 + p * 260, 400, 300 - p * 260);
    k.ctx.clip();
    k.P('M-150-320H150C150-150 34-90 16 0H-16C-34-90-150-150-150-320Z', C.hi);
    k.ctx.restore();
    if (p < 0.97) k.R(-6, -10, 12, 330, 6, C.hi);
    k.g(0, 326, { sx: 0.35 + p * 0.65, sy: Math.max(0.05, p) }, function () { k.P('M-150 0Q-120-190 0-220Q120-190 150 0Z', C.hi); k.P('M-60-150Q-30-190 0-200Q30-190 40-160Q0-130-60-150Z', C.hiL); });
    k.L('M-126-290C-120-190-60-130-40-90', 'rgba(255,255,255,0.9)', 14);
    k.R(-226, -390, 452, 66, 24, C.accD);
    k.R(-226, 324, 452, 66, 24, C.accD);
    k.R(-206, -330, 26, 660, 10, C.acc);
    k.R(180, -330, 26, 660, 10, C.acc);
  });
  if (e.count) k.g(800, 860, { s: pop((e.t - 0.6) / 0.4) }, function () { k.E(0, 0, 122, 122, C.accD); k.E(0, 0, 106, 106, C.cer); label(k, e, e.count + ':00', 0, 4, 74, C.ink); });
}

export function digital(k, e) {
  var C = k.C;
  wall(k, false, e.place === 'kitchen');
  windowPane(k, 60, 650, e);
  table(k, 1420);
  o.plant(k, 940, 1440, 1.3, e.t);
  o.toy(k, 130, 1460, 1.4, 'book');
  k.E(540, 1500, 350, 36, SHADE);
  var n = e.count || 15;
  var run = Math.max(0, e.t - 1.1);
  var secs = Math.max(0, Math.round(n * 60 * ease((e.t - 0.2) / 0.8)) - Math.floor(run * 3));
  k.g(540, 1240, { r: -2 + (e.t > 1 && e.t < 1.25 ? Math.sin(e.t * 60) * 1.5 : 0) }, function () {
    k.R(-350, -230, 700, 480, 70, C.cabD);
    k.R(-350, -246, 700, 470, 70, C.cab);
    k.R(-290, -190, 580, 230, 34, '#20302A');
    label(k, e, Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'), 0, -68, 190, '#B8F2A8');
    [[-210, C.hi], [0, C.acc], [210, C.hi]].forEach(function (b, i) {
      var press = i === 1 && e.t > 0.9 && e.t < 1.15 ? 10 : 0;
      k.R(b[0] - 84, 84, 168, 96, 36, 'rgba(0,0,0,0.25)');
      k.R(b[0] - 84, 72 + press, 168, 96, 36, b[1]);
    });
    k.P('M-16 100V148L26 124Z', '#FFFFFF');
    k.L('M-232 120H-188M210 98V142M188 120H232', '#FFFFFF', 12);
  });
}

export function notes(k, e) {
  var C = k.C;
  wall(k, false, e.place === 'kitchen');
  k.R(90, 640, 900, 860, 30, C.woodD);
  k.R(122, 672, 836, 796, 14, C.dark ? '#E7CFA6' : '#EBD3AE');
  for (var i = 0; i < 26; i++) k.E(150 + ((i * 193) % 780), 700 + ((i * 127) % 740), 5, 5, '#D2B283');
  table(k, 1600);
  o.plant(k, 920, 1620, 1.1, e.t);
  var n = Math.max(1, Math.min(5, e.count || 3));
  var spots = { 1: [[540, 1070]], 2: [[340, 1040], [740, 1100]], 3: [[310, 880], [750, 910], [530, 1260]], 4: [[320, 870], [750, 890], [330, 1260], [760, 1270]], 5: [[270, 860], [540, 890], [810, 860], [390, 1260], [700, 1270]] }[n];
  var size = [1.75, 1.45, 1.3, 1.25, 0.95][n - 1];
  spots.forEach(function (p, j) {
    var at = 0.06 + j * (0.6 / n);
    k.g(p[0], p[1], { s: size * pop((e.p - at) / 0.09), r: [-5, 4, -2, 6, -4][j] }, function () {
      k.R(-124, -114, 260, 250, 6, 'rgba(80,50,20,0.22)');
      k.R(-130, -124, 260, 250, 6, [C.hiL, '#FFFFFF', '#FFD2C2', '#CFE8C6', '#CFE3F6'][j]);
      label(k, e, String(j + 1), -84, -72, 62, C.accD);
      [0, 1, 2].forEach(function (l) { var q = ease((e.p - at - 0.05) / 0.16 - l * 0.4); if (q > 0) k.R(-98, -24 + l * 38, (190 - l * 36) * q, 14, 7, 'rgba(58,46,38,0.55)'); });
      k.E(0, -120, 18, 18, C.acc);
      k.E(-5, -125, 6, 6, '#FFFFFF');
      k.g(86, 82, { s: pop((e.p - at - 0.2) / 0.08) }, function () { k.E(0, 0, 36, 36, C.leaf); k.L('M-16 1L-4 14L17-12', '#FFFFFF', 9); });
    });
  });
}

export function chalkboard(k, e) {
  var C = k.C;
  wall(k, false, false);
  table(k, 1530);
  k.L('M340 1360L250 1700M740 1360L830 1700', C.woodD, 26);
  o.plant(k, 960, 1560, 1.2, e.t);
  k.R(130, 640, 820, 800, 30, C.wood);
  k.R(164, 674, 752, 732, 12, '#2F4A41');
  k.g(0, 0, { a: 0.12 }, function () { k.P('M200 1330Q420 1200 700 1330T900 1280V1390H200Z', '#FFFFFF'); });
  k.L('M230 760H560', C.hi, 16);
  var n = Math.max(1, Math.min(5, e.count || 3));
  var gap = Math.min(170, 560 / n);
  for (var i = 0; i < n; i++) {
    var y = 840 + (560 - gap * n) / 2 + gap * (i + 0.5);
    var at = 0.05 + i * (0.68 / n);
    var q = ease((e.p - at) / (0.42 / n));
    k.O(264, y, 30, '#EAF2EC', 7);
    if (q > 0) k.g(330, y, null, function () { k.L('M0 0q14-12 28 0' + 't28 0'.repeat(Math.max(1, Math.round((13 - i % 3 * 2) * q))), '#EAF2EC', 10); });
    k.g(264, y, { s: pop((e.p - at - 0.4 / n) / 0.08) }, function () { k.L('M-18 0L-4 16L26-26', C.hi, 13); });
  }
  var row = Math.min(n - 1, Math.floor(clamp01((e.p - 0.05) / 0.68) * n));
  var in1 = clamp01((e.p - 0.05) / 0.68) * n - row;
  k.g(340 + Math.min(1, in1 * 1.6) * 400, 848 + (560 - gap * n) / 2 + gap * (row + 0.5), { r: 32 }, function () { k.R(-14, -110, 28, 110, 12, '#FFFFFF'); k.R(-14, -110, 28, 50, 12, C.acc); });
}

export function dayPages(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 650, e);
  table(k, 1440);
  o.plant(k, 940, 1460, 1.3, e.t);
  o.cup(k, 140, 1480, 0, C.blue, false, 1.3);
  k.E(540, 1530, 330, 34, SHADE);
  k.P('M250 1520L330 860H750L830 1520Z', C.cabD);
  var total = e.count || 5;
  var step = Math.min(total - 1, Math.floor(clamp01((e.p - 0.1) / 0.6) * total));
  var part = clamp01((e.p - 0.1) / 0.6) * total - step;
  function page(num, done) {
    k.R(-270, 0, 540, 600, 24, '#FFFFFF');
    k.P('M-270 120V24Q-270 0-246 0H246Q270 0 270 24V120Z', C.acc);
    k.R(-90, 50, 180, 24, 12, 'rgba(255,255,255,0.8)');
    label(k, e, String(num), 0, 330, 290, C.ink);
    k.g(176, 510, { s: done }, function () { k.E(0, 0, 58, 58, C.leaf); k.L('M-26 2L-6 24L28-20', '#FFFFFF', 15); });
  }
  k.g(540, 880, null, function () {
    k.R(-262, 14, 540, 600, 24, 'rgba(60,40,20,0.2)');
    page(step + 1, step === total - 1 ? pop((e.p - 0.74) / 0.1) : 0);
    if (step > 0 && part < 0.45) k.g(0, 0, { sy: Math.max(0.02, 1 - part / 0.45) }, function () { page(step, 1); });
    for (var i = 0; i < 6; i++) k.R(-216 + i * 82, -34, 20, 66, 10, C.steelD);
  });
}
