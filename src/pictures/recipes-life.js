// Resep gambar tema anak, sekolah, keuangan, produktivitas, dan rawat diri.
// Kontraknya sama dengan recipes.js: fungsi (k, e) → satu frame.
import * as o from './objects.js';
import {PLACES, floor, table, wall, windowPane} from './places.js';
import {clamp01, ease, pop} from './pen.js';

export var SHADE = 'rgba(100,60,30,0.3)';
export var HEART = 'M0 50C-70 0-60-60-24-60Q-6-60 0-40Q6-60 24-60C60-60 70 0 0 50Z';
export var STAR = 'M0-60L18-20L61-16L28 12L38 55L0 32L-38 55L-28 12L-61-16L-18-20Z';

export function inAt(e, i, gap) {
  return pop((e.t - 0.25 - i * (gap || 0.13)) / 0.45);
}
export function put(k, e, i, x, y, fn, gap) {
  k.g(x, y, { s: inAt(e, i, gap) }, fn);
}
function shape(k, d, x, y, s, color, rot) {
  k.g(x, y, { s: s, r: rot || 0 }, function () { k.P(d, color); });
}
export function room(k, e, y) {
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  table(k, y);
}
export function openBook(k, x, y, s, lines) {
  var C = k.C;
  k.g(x, y, { s: s }, function () {
    k.P('M-330-150Q-160-200 0-140Q160-200 330-150V110Q160 60 0 120Q-160 60-330 110Z', C.cabD);
    k.P('M-306-176Q-150-222 0-160V96Q-150 40-306 84Z', '#FFFFFF');
    k.P('M306-176Q150-222 0-160V96Q150 40 306 84Z', '#F6F0E4');
    k.L('M0-158V94', C.cerS, 8);
    for (var i = 0; i < 4; i++) {
      var q = clamp01(lines * 4 - i);
      if (q > 0) {
        k.g(-264, -128 + i * 46, { sx: q }, function () { k.L('M0 0Q100-24 208 10', i % 4 ? C.cerS : C.acc, 13); });
        k.g(56, -118 + i * 46, { sx: q }, function () { k.L('M0 0Q100-34 200-10', C.cerS, 13); });
      }
    }
  });
}
export function pencil(k, x, y, rot, s) {
  var C = k.C;
  k.g(x, y, { r: rot, s: s || 1 }, function () {
    k.R(-24, -330, 48, 250, 6, C.hi);
    k.R(-24, -356, 48, 40, 12, C.acc);
    k.P('M-24-82H24L0 0Z', C.skin);
    k.P('M-9-28H9L0 0Z', C.ink);
  });
}
function deskLamp(k, x, y, on) {
  var C = k.C;
  k.g(x, y, null, function () {
    if (on) k.g(0, 0, { a: 0.3 }, function () { k.P('M60-370L-40 0H420L190-330Z', C.hiL); });
    k.L('M0-10L-50-200L70-360', C.steelD, 18);
    k.E(0, -6, 84, 20, C.accD);
    k.P('M20-400L110-430L210-320L50-290Z', C.acc);
  });
}
function bubbleBox(k, x, y, w, h, color, right, fn) {
  k.g(x, y, null, function () {
    k.R(0, 0, w, h, Math.min(40, h / 2), color);
    k.g(right ? w - 40 : 40, h - 6, { sx: right ? -1 : 1 }, function () { k.P('M-26-24H26L-30 34Z', color); });
    if (fn) fn();
  });
}

// ---------- waktu ----------
function sunrise(k, e) {
  var C = k.C;
  wall(k, false, false);
  var up = ease(e.p / 0.6);
  k.R(210, 660, 660, 740, 26, C.cer);
  k.ctx.save();
  k.ctx.beginPath();
  k.ctx.rect(240, 690, 600, 680);
  k.ctx.clip();
  k.R(240, 690, 600, 680, 0, '#CFE9EE');
  k.g(0, 0, { a: 1 - up * 0.7 }, function () { k.R(240, 690, 600, 680, 0, '#F9D9B5'); });
  var sy = 1270 - up * 340;
  for (var i = 0; i < 12; i++) k.g(540, sy, { r: i * 30 + e.t * 8 }, function () { k.R(-7, -178, 14, 48, 7, C.hiL); });
  k.E(540, sy, 104, 104, C.hi);
  k.g((e.t * 14) % 60, 0, null, function () { k.P('M280 850q6-44 52-40q24-44 70-14q50-6 46 54Z', '#FFFFFF'); k.P('M650 780q6-34 42-30q20-34 56-10q40-4 36 40Z', '#FFFFFF'); });
  k.P('M240 1220Q380 1110 560 1200T840 1160V1370H240Z', C.leafL);
  k.P('M240 1300Q440 1210 640 1290T840 1270V1370H240Z', C.leaf);
  k.ctx.restore();
  k.R(532, 690, 16, 680, 0, C.cer);
  k.R(240, 1010, 600, 16, 0, C.cer);
  // tirai membuka
  var gap = ease((e.t - 0.15) / 0.8);
  var cw = 340 - gap * 150;
  k.R(130, 626, 820, 24, 12, C.woodD);
  k.R(170, 640, cw, 800, 20, C.acc);
  k.R(910 - cw, 640, cw, 800, 20, C.acc);
  for (var j = 1; j < 4; j++) {
    k.R(170 + cw * j / 4, 650, 8, 780, 4, C.accD);
    k.R(910 - cw * j / 4, 650, 8, 780, 4, C.accD);
  }
  table(k, 1460);
  o.plant(k, 250, 1480, 1.3, e.t);
  o.cup(k, 800, 1500, 0, C.blue, false, 1.4);
  o.steam(k, 800, 1350, 1, e.t);
}

function sleep(k, e) {
  PLACES.bedroom(k, Object.assign({}, e, { night: true, dirty: false }));
}

function target(k, e) {
  var C = k.C;
  room(k, e, 1430);
  o.plant(k, 130, 1450, 1.2, e.t);
  k.E(570, 1470, 270, 30, SHADE);
  k.L('M470 1240L400 1470M670 1240L740 1470', C.woodD, 26);
  [[330, C.acc], [250, '#FFFFFF'], [170, C.acc], [88, '#FFFFFF'], [40, C.accD]].forEach(function (r) { k.E(570, 1040, r[0], r[0], r[1]); });
  var fly = ease((e.t - 0.4) / 0.35);
  var wob = e.t > 0.75 ? Math.sin(e.t * 40) * 5 * Math.max(0, 1 - (e.t - 0.75) * 2) : 0;
  if (e.t > 0.4) k.g(570 + (1 - fly) * 600, 1040 - (1 - fly) * 420, { r: -36 + wob }, function () {
    k.L('M0 0H330', C.woodD, 16);
    k.P('M0 0L48-24V24Z', C.steelD);
    k.P('M270 0L320-54H400L340 0L400 54H320Z', C.hi);
  });
  if (e.t > 0.9) o.sparkles(k, e.t, [[360, 800, 34], [300, 1180, 28], [760, 1260, 30]]);
}

// ---------- anak & sekolah ----------
function school(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  floor(k, 1440);
  k.R(560, 690, 440, 22, 10, C.woodD);
  put(k, e, 0, 780, 720, function () {
    k.g(0, 0, { r: Math.sin(e.t * 1.6) * 2 }, function () {
      k.L('M0-14Q30-40 0-44M-110 60L0 0L110 60', C.steelD, 12);
      o.shirt(k, 0, 190, 1.55, '#FFFFFF', 0);
      k.P('M-14 20H14L22 150L0 186L-22 150Z', C.acc);
      k.R(34, 120, 50, 44, 8, C.cerS);
      k.P('M-104 330H104L124 560H18L0 420L-18 560H-124Z', C.blue);
    });
  });
  k.E(370, 1650, 300, 34, SHADE);
  put(k, e, 3, 370, 1640, function () {
    k.L('M-70-500Q-70-580 0-580T70-500', C.accD, 26);
    k.R(-262, -270, 90, 210, 34, C.accD);
    k.R(172, -270, 90, 210, 34, C.accD);
    k.P('M-210-60V-330Q-210-520 0-520T210-330V-60Q210 0 150 0H-150Q-210 0-210-60Z', C.acc);
    k.R(-150, -250, 300, 200, 36, C.accD);
    k.R(-150, -250, 300, 66, 30, C.hi);
    k.R(-14, -206, 28, 50, 10, C.hiD);
    k.L('M-150-380Q0-350 150-380', C.accD, 10);
  });
  put(k, e, 5, 760, 1640, function () { o.shoe(k, -80, 0, 1.25, C.ink, false); o.shoe(k, 110, 20, 1.25, C.ink, false); });
}

function play(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  floor(k, 1400);
  k.E(520, 1610, 470, 130, C.cerS);
  k.E(520, 1610, 400, 104, C.hiL);
  // tenda main
  k.P('M720 720L1010 1500H430Z', C.cab);
  k.P('M720 720L800 1500H640Z', '#3B3530');
  k.P('M720 720L640 1500H540Q690 1200 720 720ZM720 720L800 1500H900Q750 1200 720 720Z', C.cabL);
  k.L('M720 740L690 660M720 740L752 664', C.woodD, 14);
  k.L('M560 760Q640 830 720 740Q800 830 900 760', C.hi, 6);
  [[590, C.acc], [650, C.hi], [790, C.blue], [850, C.acc]].forEach(function (f, i) { k.g(f[0], 792 - (i % 3 ? 4 : 10), { r: Math.sin(e.t * 2 + i) * 8 }, function () { k.P('M-20 0H20L0 40Z', f[1]); }); });
  // menara balok bertambah
  [[210, 1580, C.blue], [310, 1580, C.hi], [260, 1482, C.acc], [260, 1384, C.cab], [260, 1286, C.hi]].forEach(function (b, i) {
    var q = clamp01((e.t - 0.25 - i * 0.24) / 0.4);
    if (q > 0) k.g(b[0], b[1] - (1 - ease(q)) * 260, { a: q * 3 }, function () { k.R(-46, -46, 92, 92, 14, b[2]); k.R(-22, -22, 44, 44, 10, 'rgba(255,255,255,0.35)'); });
  });
  o.toy(k, 430 + Math.sin(e.t * 1.6) * 60, 1690, 1.5, 'car');
  k.g(800, 1690 - Math.abs(Math.sin(e.t * 3.4)) * 90, null, function () { o.toy(k, 0, 0, 1.4, 'ball'); });
}

function study(k, e) {
  var C = k.C;
  room(k, e, 1330);
  if (e.detail === 'book') {
    deskLamp(k, 770, 1370, true);
    k.E(520, 1580, 380, 40, SHADE);
    openBook(k, 520, 1480, 1.12, (e.p - 0.05) / 0.7);
    pencil(k, 640 + Math.sin(e.t * 8) * 40, 1440, 32, 1);
    [[160, C.acc], [160, C.cab]].forEach(function (b, i) { k.R(60, 1290 - i * 44, 210 - i * 20, 44, 8, b[1]); });
    return;
  }
  var n = Math.max(2, Math.min(5, e.count || 3));
  var gap = 640 / n;
  o.plant(k, 960, 1350, 1.2, e.t);
  k.g(540, 1130, { r: -2 }, function () {
    k.R(-300, -430, 620, 890, 20, 'rgba(90,60,30,0.16)');
    k.R(-310, -440, 620, 890, 20, '#FFFFFF');
    k.R(-250, -390, 240, 24, 12, C.acc);
    for (var i = 0; i < n; i++) {
      var y = -300 + i * gap;
      var ok = pop((e.p - 0.12 - i * (0.65 / n)) / 0.08);
      k.E(-216, y + 24, 34, 34, C.cab);
      k.ctx.font = '800 40px ' + e.font;
      k.ctx.textAlign = 'center';
      k.ctx.textBaseline = 'middle';
      k.ctx.fillStyle = '#FFFFFF';
      k.ctx.fillText(String(i + 1), -216, y + 26);
      k.R(-156, y + 4, 300 - (i % 2) * 60, 18, 9, C.ink);
      [0, 1, 2].forEach(function (j) { k.O(-140 + j * 110, y + 62, 18, C.cerS, 7); });
      k.g(-140 + ((i * 2 + 1) % 3) * 110, y + 62, { s: ok }, function () { k.E(0, 0, 22, 22, C.acc); });
      k.g(240, y + 30, { s: ok }, function () { k.L('M-26 2L-6 24L32-24', C.leaf, 16); });
    }
  });
  var row = Math.min(n - 1, Math.floor(clamp01((e.p - 0.08) / 0.65) * n));
  pencil(k, 860 + Math.sin(e.t * 9) * 16, 900 + row * gap, 34);
}

function praise(k, e) {
  var C = k.C;
  room(k, e, 1430);
  o.plant(k, 960, 1450, 1.2, e.t);
  k.E(540, 1500, 260, 34, SHADE);
  for (var r = 0; r < 12; r++) k.g(540, 1040, { r: r * 30 + e.t * 10, a: 0.5 }, function () { k.P('M-22-330L22-330L8-250H-8Z', C.hiL); });
  put(k, e, 0, 540, 1490, function () {
    k.R(-170, -90, 340, 90, 14, C.woodD);
    k.R(-60, -64, 120, 38, 6, C.hiL);
    k.R(-34, -230, 68, 150, 12, C.hiD);
    k.L('M-190-560H-270Q-290-380-130-350M190-560H270Q290-380 130-350', C.hiD, 32);
    k.P('M-200-620H200Q210-240 0-210Q-210-240-200-620Z', C.hi);
    k.R(-220, -646, 440, 46, 22, C.hiD);
    k.L('M-150-560Q-156-400-96-320', C.hiL, 20);
  });
  k.g(540, 1060, { s: 1.6 * inAt(e, 4), r: Math.sin(e.t * 3) * 5 }, function () { k.P(STAR, '#FFFFFF'); });
  var cs = [C.acc, C.blue, C.cab, C.hi, C.leafL];
  for (var i = 0; i < 18; i++) {
    var f = (e.t * 0.3 + i * 0.173) % 1;
    k.g(80 + ((i * 211) % 920) + Math.sin(e.t * 2 + i) * 20, 640 + f * 760, { r: e.t * 160 + i * 50, a: Math.min(1, (1 - f) * 4, f * 8) }, function () { k.R(-13, -7, 26, 14, 4, cs[i % 5]); });
  }
}

function read(k, e) {
  var C = k.C;
  room(k, e, 1380);
  deskLamp(k, 770, 1420, true);
  k.E(500, 1610, 380, 40, SHADE);
  openBook(k, 500, 1510, 1.15, 1);
  var kinds = [STAR, HEART, STAR, HEART, STAR];
  for (var i = 0; i < 7; i++) {
    var f = (e.t * 0.22 + i * 0.143) % 1;
    k.g(500 + Math.sin(i * 2.4 + f * 3) * (90 + f * 190), 1370 - f * 480, { s: (0.45 + (i % 3) * 0.18) * Math.min(1, f * 6), a: (1 - f) * 3, r: Math.sin(e.t * 2 + i) * 14 }, function () { k.P(kinds[i % 5], [C.hi, C.acc, C.blue][i % 3]); });
  }
}

// ---------- pesan ----------
function phone(k, e) {
  var C = k.C;
  var d = e.detail;
  wall(k, false, false);
  if (d === 'check') {
    k.E(225, 800, 116, 116, C.woodD);
    k.E(225, 800, 94, 94, '#FFFFFF');
    k.g(225, 800, { r: 120 }, function () { k.R(-7, -54, 14, 58, 7, C.ink); });
    k.g(225, 800, { r: ease(e.t / 1.2) * 360 }, function () { k.R(-5, -76, 10, 80, 5, C.accD); });
  } else windowPane(k, 40, 670, e);
  table(k, 1500);
  o.plant(k, 960, 1520, 1.3, e.t);
  o.cup(k, 130, 1540, 0, C.blue, false, 1.3);
  k.E(550, 1590, 290, 30, SHADE);
  var off = d === 'off' ? ease((e.t - 0.5) / 0.6) : 0;
  k.g(550, 1120, { r: -3 }, function () {
    k.R(-250, -470, 500, 940, 66, C.ink);
    k.R(-226, -446, 452, 892, 46, '#F3F6F1');
    k.R(-226, -446, 452, 110, 46, C.cab);
    k.R(-226, -390, 452, 54, 0, C.cab);
    k.E(-170, -390, 30, 30, C.cer);
    k.R(-120, -400, 170, 20, 10, C.cer);
    var rows = [[-196, -300, 270, 96, '#FFFFFF', 0], [-80, -170, 276, 96, C.hiL, 1], [-196, -40, 310, 96, '#FFFFFF', 0], [-20, 90, 216, 96, C.hiL, 1], [-196, 220, 250, 96, '#FFFFFF', 0]];
    k.g(0, 0, { a: d === 'mute' || d === 'share' ? 0.4 : 1 }, function () {
      rows.forEach(function (r, i) {
        k.g(r[0] + r[2] / 2, r[1] + 48, { s: inAt(e, i, 0.22) }, function () {
          bubbleBox(k, -r[2] / 2, -48, r[2], r[3], r[4], !!r[5]);
          k.R(-r[2] / 2 + 28, -20, r[2] * 0.62, 14, 7, r[5] ? C.hiD : C.steel);
          k.R(-r[2] / 2 + 28, 8, r[2] * 0.4, 14, 7, r[5] ? C.hiD : C.cerS);
        });
      });
    });
    if (d === 'star') k.g(150, -250, { s: pop((e.t - 1) / 0.4) * 1.5, r: Math.sin(e.t * 4) * 6 }, function () { k.P(STAR, C.hi); k.L(STAR, C.hiD, 7); });
    if (off > 0) {
      k.g(0, 0, { a: off }, function () { k.R(-226, -446, 452, 892, 46, '#2B2F36'); });
      k.g(0, 0, { a: off }, function () { k.L('M-48-46A70 70 0 1 0 48-46M0-86V-14', C.steel, 18); });
    }
    if (d === 'mute') k.g(0, 0, { s: 1.5 * inAt(e, 1), r: Math.sin(e.t * 22) * Math.max(0, 1.2 - e.t) * 12 }, function () {
      k.E(0, 0, 130, 130, C.accD);
      k.P('M-62 40Q-44 20-44-20Q-44-70 0-74Q44-70 44-20Q44 20 62 40Z', '#FFFFFF');
      k.E(0, 56, 18, 14, '#FFFFFF');
      k.g(0, 0, { a: clamp01((e.t - 0.9) / 0.2) }, function () { k.L('M-78-70L78 74', C.accD, 34); k.L('M-78-70L78 74', '#FFFFFF', 14); });
    });
    k.R(-60, -452, 120, 26, 13, C.ink);
  });
  if (d === 'share') {
    k.g(550, 1110, { s: 2.1 * inAt(e, 1) * (1 + Math.sin(e.t * 5) * 0.03) }, function () { k.P(HEART, C.accD); });
    for (var i = 0; i < 6; i++) {
      var f = (e.t * 0.4 + i * 0.167) % 1;
      if (e.t > 0.7) k.g(600 + f * 330, 1000 - f * 330 + Math.sin(i * 2 + f * 5) * 34, { s: 0.35 + (i % 3) * 0.16, a: (1 - f) * 3 }, function () { k.P(HEART, i % 2 ? C.hi : C.acc); });
    }
  } else if (!d || d === 'check') {
    k.g(790, 690, { s: inAt(e, 5) * (1 + Math.sin(e.t * 6) * 0.05) }, function () { k.E(0, 0, 62, 62, C.accD); k.R(-9, -34, 18, 42, 9, '#FFFFFF'); k.E(0, 26, 11, 11, '#FFFFFF'); });
  }
}

function letter(k, e) {
  var C = k.C;
  room(k, e, 1340);
  o.plant(k, 960, 1360, 1.2, e.t);
  if (e.detail === 'thanks') {
    k.E(540, 1580, 380, 38, SHADE);
    var out = ease((e.t - 0.2) / 0.8);
    k.P('M200 1170L540 940L880 1170Z', C.hiD);
    k.g(540, 1200 - out * 210, null, function () {
      k.R(-280, -120, 560, 420, 16, '#FFFFFF');
      k.R(-220, -60, 260, 20, 10, C.acc);
      k.R(-220, -14, 420, 16, 8, C.cerS);
      k.R(-220, 28, 360, 16, 8, C.cerS);
      k.g(160, -40, { s: 0.8 }, function () { k.P(HEART, C.acc); });
    });
    k.P('M200 1170L540 1400L880 1170V1540Q880 1570 850 1570H230Q200 1570 200 1540Z', C.hi);
    k.P('M200 1560L480 1350L540 1390L600 1350L880 1560Q874 1570 850 1570H230Q206 1570 200 1560Z', C.hiL);
    k.g(540, 1420, { s: 1.5 * inAt(e, 5) * (1 + Math.sin(e.t * 5) * 0.03) }, function () { k.P(HEART, C.accD); });
    return;
  }
  var n = Math.max(3, Math.min(5, e.count || 4));
  k.E(170, 1470, 90, 20, SHADE);
  k.g(170, 1460, null, function () { k.P('M-70-130H70L58 0H-58Z', C.blue); k.L('M-20-130L-40-250M20-130L40-270', C.hi, 18); });
  k.g(540, 1150, { r: 2 }, function () {
    k.R(-300, -410, 620, 830, 18, 'rgba(90,60,30,0.16)');
    k.R(-310, -420, 620, 830, 18, '#FFFFFF');
    k.R(-240, -350, 210, 26, 13, C.acc);
    for (var i = 0; i < n; i++) {
      var y = -250 + i * (500 / n);
      var q = ease((e.p - 0.05 - i * (0.7 / n)) / (0.6 / n));
      k.R(-240, y, Math.max(1, 480 * q), 18, 9, C.ink);
      k.R(-240, y + 42, Math.max(1, [360, 420, 300, 400, 340][i] * q), 14, 7, C.cerS);
    }
    k.g(190, 340, { s: 0.9 * pop((e.p - 0.75) / 0.1) }, function () { k.P(HEART, C.acc); });
  });
  var row = Math.min(n - 1, Math.floor(clamp01((e.p - 0.05) / 0.7) * n));
  var prog = clamp01((e.p - 0.05) / 0.7) * n - row;
  pencil(k, 340 + Math.min(1, prog) * 420, 920 + row * (500 / n), 32);
}

function voice(k, e) {
  var C = k.C;
  room(k, e, 1480);
  o.plant(k, 950, 1500, 1.3, e.t);
  var calm = ease((e.p - 0.05) / 0.6);
  var short = e.detail === 'short';
  k.g(540, 1080, { s: 0.9 + 0.1 * pop(e.t / 0.5) }, function () {
    bubbleBox(k, -370, -230, 740, 450, C.cab, false);
    if (short) {
      k.R(-280, -110, 420 * ease((e.t - 0.3) / 0.5), 44, 22, '#FFFFFF');
      k.R(-280, -20, 300 * ease((e.t - 0.8) / 0.5), 44, 22, C.hiL);
      k.g(210, 70, { s: 1.2 * pop((e.t - 1.4) / 0.4) }, function () { k.E(0, 0, 60, 60, C.hi); k.L('M-26 2L-6 22L28-20', '#FFFFFF', 14); });
      return;
    }
    // gelombang suara yang mereda
    for (var i = 0; i < 13; i++) {
      var h = 26 + (1 - calm * 0.8) * 250 * Math.abs(Math.sin(i * 0.9 + e.t * 7)) * (1 - Math.abs(i - 6) / 9);
      k.R(-300 + i * 47, -h / 2, 28, h, 14, calm > 0.55 ? '#FFFFFF' : C.hiL);
    }
  });
  if (short) return;
  k.R(270, 1420, 540, 26, 13, C.cerS);
  k.R(270, 1420, 540 * (1 - calm * 0.7), 26, 13, C.acc);
  k.E(270 + 540 * (1 - calm * 0.7), 1433, 34, 34, C.accD);
}

// ---------- kenangan & perjalanan ----------
export function snapshot(k, x, y, s, rot, kind, blur) {
  var C = k.C;
  k.g(x, y, { s: s, r: rot }, function () {
    k.R(-112, -132, 232, 280, 8, 'rgba(90,60,30,0.18)');
    k.R(-120, -140, 232, 280, 8, '#FFFFFF');
    k.R(-100, -120, 192, 190, 4, blur ? '#C9CCC6' : ['#BFE3EA', C.hiL, '#F6D6C8', '#D6E5CC'][kind % 4]);
    if (blur) {
      k.g(0, 0, { a: 0.5 }, function () { k.E(-30, -20, 60, 40, '#A6AAA3'); k.E(24, 0, 60, 44, '#B3B7B0'); k.E(-6, -34, 56, 30, '#B3B7B0'); });
      return;
    }
    if (kind % 4 === 0) { k.E(40, -74, 24, 24, C.hi); k.P('M-100 70V20Q-50-40-6 14Q40-30 92 24V70Z', C.leaf); }
    if (kind % 4 === 1) { k.R(-54, -10, 100, 80, 0, C.cer); k.P('M-72-6L-4-70L64-6Z', C.accD); k.R(-20, 24, 32, 46, 4, C.woodD); }
    if (kind % 4 === 2) k.g(-4, -20, { s: 1.1 }, function () { k.P(HEART, C.acc); });
    if (kind % 4 === 3) {
      // selembar daun
      k.g(-4, -22, { r: 28, s: 1.25 }, function () { k.P('M0 44C-48 6-34-46 0-70C34-46 48 6 0 44Z', C.leaf); k.L('M0 60V-46M0 14L-16-2M0 14L16-2M0-14L-13-28M0-14L13-28', '#FFFFFF', 5); });
    }
  });
}
function photo(k, e) {
  var C = k.C;
  if (e.detail === 'delete') {
    room(k, e, 1380);
    snapshot(k, 300, 1190, 1.25, -7, 0, false);
    snapshot(k, 560, 1150, 1.25, 5, 2, false);
    k.E(840, 1660, 170, 26, SHADE);
    [0, 1].forEach(function (i) {
      var q = clamp01((e.t - 0.5 - i * 0.7) / 0.7);
      if (q < 1) k.g(700 + q * 140 + i * 30, 1010 + q * q * 400 - Math.sin(q * Math.PI) * 160, { r: q * 80, s: 1 - q * 0.3 }, function () { snapshot(k, 0, 0, 1, 8, 0, true); });
    });
    k.P('M700 1390H980L950 1650Q948 1664 930 1664H750Q732 1664 730 1650Z', C.steelD);
    k.L('M780 1440L790 1610M840 1440V1610M900 1440L890 1610', C.steel, 14);
    k.R(680, 1364, 320, 40, 18, C.steel);
    return;
  }
  wall(k, false, false);
  table(k, 1520);
  o.plant(k, 130, 1540, 1.3, e.t);
  o.toy(k, 900, 1550, 1.5, 'book');
  k.L('M0 700Q540 790 1080 700', C.woodD, 8);
  k.L('M0 1090Q540 1180 1080 1090', C.woodD, 8);
  [[200, 890], [540, 920], [880, 890], [200, 1280], [540, 1312], [880, 1280]].forEach(function (p, i) {
    put(k, e, i, p[0], p[1] - 150, function () {
      k.g(0, 0, { r: Math.sin(e.t * 1.7 + i) * 3 + (i % 2 ? 2 : -2) }, function () { snapshot(k, 4, 150, 1.1, 0, i, false); k.R(-9, -16, 18, 48, 6, C.woodL); });
    }, 0.16);
  });
  if (e.detail === 'best') [[290, 1040], [960, 1040], [630, 1450]].forEach(function (p, i) { k.g(p[0], p[1], { s: 0.9 * inAt(e, 8 + i * 2) }, function () { k.P(STAR, C.hi); k.L(STAR, C.hiD, 7); }); });
}

function folder(k, e) {
  var C = k.C;
  var med = e.detail === 'medicine';
  room(k, e, 1360);
  o.plant(k, 960, 1380, 1.2, e.t);
  var x = med ? 400 : 540;
  k.E(x, 1610, 350, 36, SHADE);
  k.P('M' + (x - 320) + ' 1130Q' + (x - 320) + ' 1100 ' + (x - 290) + ' 1100H' + (x - 90) + 'L' + (x - 40) + ' 1160H' + (x + 290) + 'Q' + (x + 320) + ' 1160 ' + (x + 320) + ' 1190V1600H' + (x - 320) + 'Z', C.hiD);
  [0, 1, 2].forEach(function (i) {
    var q = ease((e.t - 0.25 - i * 0.35) / 0.6);
    if (q <= 0) return;
    k.g(x - 170 + i * 165, 1250 - (1 - q) * 420 - i % 2 * 26, { r: (i - 1) * 5, a: q * 3 }, function () {
      if (med) { k.R(-110, -150, 220, 340, 10, '#FFFFFF'); k.R(-80, -116, 100, 16, 8, C.acc); [0, 1, 2].forEach(function (j) { k.R(-80, -78 + j * 34, 150 - j * 20, 12, 6, C.cerS); }); }
      else snapshot(k, 0, 0, 1, 0, i, false);
    });
  });
  k.R(x - 340, 1290, 680, 320, 30, C.hi);
  k.R(x - 340, 1290, 680, 30, 15, C.hiL);
  if (!med) {
    k.g(x, 1450, { s: 1.15 * pop((e.t - 1.5) / 0.4) }, function () { k.P('M0-96L80-64V0Q74 70 0 104Q-74 70-80 0V-64Z', C.cab); k.L('M-34 2L-8 30L38-28', '#FFFFFF', 18); });
    return;
  }
  put(k, e, 6, 850, 1600, function () {
    k.R(-90, -280, 180, 280, 34, '#E58B4A');
    k.R(-100, -340, 200, 76, 18, C.cer);
    k.R(-90, -200, 180, 130, 0, '#FFFFFF');
    k.R(-14, -180, 28, 90, 6, C.accD);
    k.R(-45, -149, 90, 28, 6, C.accD);
  });
  put(k, e, 8, 700, 1700, function () { k.g(0, 0, { r: -14 }, function () { k.R(-110, -44, 220, 88, 16, C.steel); [-66, 0, 66].forEach(function (c) { k.E(c, -18, 20, 14, '#FFFFFF'); k.E(c, 20, 20, 14, '#FFFFFF'); }); }); });
}

function suitcase(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  o.plant(k, 960, 1400, 1.5, e.t);
  floor(k, 1400);
  k.E(560, 1700, 420, 40, SHADE);
  k.R(200, 930, 720, 420, 50, C.accD);
  k.R(232, 962, 656, 360, 34, C.hiL);
  k.R(290, 1080, 540, 200, 20, C.hi);
  k.L('M290 1090H830', C.hiD, 10);
  var cs = [C.blue, C.cab, C.acc, '#FFFFFF', C.hi, C.cabL];
  [[330, 1440], [560, 1440], [790, 1440], [330, 1370], [560, 1370], [790, 1370]].forEach(function (p, i) {
    var q = clamp01((e.t - 0.25 - i * 0.24) / 0.5);
    if (q <= 0) return;
    k.g(p[0], p[1] - (1 - ease(q)) * 520, { r: (1 - ease(q)) * (i % 2 ? 24 : -24), a: q * 3 }, function () {
      k.R(-104, -36, 208, 80, 22, cs[i]);
      k.R(-104, 0, 208, 8, 4, 'rgba(0,0,0,0.12)');
      k.L('M-36-36Q0-8 36-36', 'rgba(0,0,0,0.18)', 8);
    });
  });
  k.R(180, 1440, 760, 260, 46, C.acc);
  k.R(180, 1440, 760, 34, 17, C.accD);
  k.R(320, 1474, 44, 226, 0, C.accD);
  k.R(756, 1474, 44, 226, 0, C.accD);
  k.R(480, 1530, 160, 50, 24, C.ink);
  k.R(504, 1544, 112, 36, 16, C.acc);
  put(k, e, 10, 110, 1690, function () { o.shoe(k, 0, 0, 1.1, C.blue, false); });
}

function gift(k, e) {
  var C = k.C;
  room(k, e, 1330);
  o.plant(k, 960, 1350, 1.2, e.t);
  var open = ease((e.t - 0.6) / 0.6);
  k.E(520, 1620, 350, 40, SHADE);
  if (e.detail === 'useful') {
    put(k, e, 4, 370, 1240, function () { o.cup(k, 0, 40, -8, C.blue, false, 2); });
    // botol minum bertutup dengan tali jinjing
    put(k, e, 5, 530, 1290, function () {
      k.L('M-34-318Q0-382 34-318', C.blue, 15);
      k.R(-62, -260, 124, 260, 32, '#DDF1F6');
      k.R(-52, -170, 104, 170, 24, C.water);
      k.R(-62, -196, 124, 46, 0, C.hi);
      k.R(-40, -238, 12, 32, 6, '#FFFFFF');
      k.R(-54, -314, 108, 62, 16, C.blue);
    });
    put(k, e, 6, 690, 1210, function () { k.g(0, 0, { r: 78 }, function () { o.toy(k, 0, 40, 1.9, 'book'); }); });
  } else for (var i = 0; i < 8; i++) {
    var f = (e.t * 0.35 + i * 0.125) % 1;
    if (open > 0.5) k.g(520 + Math.sin(i * 2.1) * f * 330, 1220 - f * 430, { s: 0.4 + (i % 3) * 0.2, a: Math.min((1 - f) * 3, f * 8), r: i * 20 }, function () { k.P(i % 2 ? HEART : STAR, [C.acc, C.hi, C.blue][i % 3]); });
  }
  k.R(240, 1230, 560, 380, 24, C.acc);
  k.R(240, 1230, 560, 60, 0, C.accD);
  k.R(476, 1230, 88, 380, 0, C.hiL);
  k.g(810, 1240, null, function () {
    k.g(0, 0, { r: open * 34 }, function () {
      k.g(-290, -20 - open * 60, null, function () {
        k.R(-310, -80, 620, 100, 20, C.accD);
        k.R(-44, -80, 88, 100, 0, C.hi);
        k.P('M0-80C-60-200-190-190-170-120Q-150-76 0-80Z', C.hi);
        k.P('M0-80C60-200 190-190 170-120Q150-76 0-80Z', C.hi);
        k.P('M-20-84C-60-150-130-160-130-122Q-110-90-20-84ZM20-84C60-150 130-160 130-122Q110-90 20-84Z', C.hiD);
        k.E(0, -88, 30, 26, C.hiL);
      });
    });
  });
}

// ---------- rawat diri ----------
function breath(k, e) {
  var C = k.C;
  wall(k, false, false);
  k.P('M0 1560Q280 1460 560 1550T1080 1500V1920H0Z', C.leafL);
  k.P('M0 1680Q340 1590 640 1680T1080 1640V1920H0Z', C.leaf);
  var b = 0.5 - 0.5 * Math.cos(e.t * 1.9);
  k.g(540, 1080, { a: 0.22 }, function () { k.E(0, 0, 270 + b * 130, 270 + b * 130, C.cabL); });
  k.g(540, 1080, { a: 0.4 }, function () { k.E(0, 0, 215 + b * 85, 215 + b * 85, C.cabL); });
  k.E(540, 1080, 160 + b * 45, 160 + b * 45, C.cab);
  k.g(540, 1080, { s: 1 + b * 0.25 }, function () { k.L('M-90-34H30Q74-34 70-72Q62-104 30-92M-104 6H84M-80 46H40Q80 48 74 82Q64 108 36 96', '#FFFFFF', 17); });
  for (var i = 0; i < 6; i++) {
    var f = (e.t * 0.16 + i * 0.167) % 1;
    k.g(f * 1260 - 90, 720 + ((i * 263) % 760) + Math.sin(e.t * 1.6 + i) * 34, { r: e.t * 50 + i * 60, s: 0.8 + (i % 3) * 0.25 }, function () { k.P('M0-34Q34 0 0 34Q-34 0 0-34Z', i % 2 ? C.leaf : C.hi); });
  }
  var n = e.count > 1 ? Math.min(5, e.count) : 0;
  for (var j = 0; j < n; j++) {
    k.E(540 + (j - (n - 1) / 2) * 110, 1610, 34, 34, C.cer);
    k.g(540 + (j - (n - 1) / 2) * 110, 1610, { s: pop((e.p - 0.12 - j * (0.7 / n)) / 0.1) }, function () { k.E(0, 0, 26, 26, C.accD); });
  }
}

function care(k, e) {
  var C = k.C;
  room(k, e, 1440);
  o.toy(k, 160, 1480, 1.3, 'book');
  o.cup(k, 920, 1490, 0, C.blue, false, 1.4);
  o.steam(k, 920, 1340, 1, e.t);
  k.E(540, 1570, 210, 30, SHADE);
  var grow = ease((e.t - 0.1) / 1);
  k.g(540, 1330, { sy: Math.max(0.02, grow) }, function () {
    k.L('M0 0Q-10-200 0-420M-6-90Q-120-150-170-290M4-130Q120-180 180-330', C.leafD, 18);
    k.g(-70, -150, { r: -30 }, function () { k.E(0, 0, 60, 26, C.leaf); });
    k.g(80, -190, { r: 28 }, function () { k.E(0, 0, 60, 26, C.leaf); });
    k.g(-60, -20, { r: 20 }, function () { k.E(0, 0, 66, 28, C.leafL); });
    k.g(64, -50, { r: -20 }, function () { k.E(0, 0, 66, 28, C.leafL); });
  });
  [[540, 890, 2.1, C.accD], [360, 1030, 1.4, C.acc], [724, 990, 1.5, C.hi]].forEach(function (h, i) {
    k.g(h[0], h[1], { s: h[2] * pop((e.t - 0.8 - i * 0.2) / 0.45), r: Math.sin(e.t * 2 + i) * 6 }, function () { k.P(HEART, h[3]); k.L('M-30-34Q-40-20-32-4', 'rgba(255,255,255,0.5)', 8); });
  });
  k.P('M380 1350H700L660 1540Q656 1560 634 1560H446Q424 1560 420 1540Z', C.cab);
  k.R(360, 1310, 360, 66, 20, C.cabL);
}

function rest(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  if (e.detail === 'skincare') {
    table(k, 1400);
    k.E(720, 990, 210, 270, C.woodD);
    k.E(720, 990, 180, 240, '#DCEFF3');
    k.L('M640 900L760 800M640 990L820 840', '#FFFFFF', 18);
    k.R(694, 1250, 52, 150, 10, C.woodD);
    k.R(600, 1390, 240, 30, 14, C.woodD);
    put(k, e, 0, 200, 1520, function () { k.R(-60, -210, 120, 210, 26, C.cab); k.R(-24, -260, 48, 56, 8, C.cabD); k.R(-10, -290, 60, 34, 10, C.cabD); k.R(-40, -140, 80, 70, 8, C.cer); });
    put(k, e, 2, 390, 1550, function () { k.R(-96, -110, 192, 110, 26, C.acc); k.R(-104, -150, 208, 52, 16, C.cer); k.R(-50, -70, 100, 30, 8, 'rgba(255,255,255,0.6)'); });
    put(k, e, 4, 590, 1570, function () { k.R(-44, -170, 88, 170, 20, C.hi); k.P('M-20-170L-10-250H10L20-170Z', C.ink); });
    put(k, e, 6, 860, 1580, function () { o.folded(k, 0, 0, 260, 3, ['#FFFFFF', C.cabL, '#FFFFFF']); });
    o.sparkles(k, e.t, [[520, 1260, 30], [900, 760, 30, '#FFFFFF'], [300, 1200, 26]]);
    return;
  }
  floor(k, 1440);
  k.E(560, 1640, 440, 100, C.hiL);
  k.R(886, 850, 14, 740, 6, C.woodD);
  k.g(893, 960, { a: 0.24 + Math.sin(e.t * 2) * 0.03 }, function () { k.E(0, 0, 230, 230, C.hiL); });
  k.P('M810 900L850 740H936L976 900Z', C.hi);
  k.R(836, 1580, 114, 20, 10, C.woodD);
  k.R(300, 930, 470, 480, 110, C.cabD);
  k.R(340, 970, 390, 380, 80, C.cab);
  k.R(300, 1300, 470, 200, 50, C.cabL);
  k.R(230, 1190, 130, 340, 60, C.cabD);
  k.R(710, 1190, 130, 340, 60, C.cabD);
  k.R(280, 1520, 30, 90, 8, C.woodD);
  k.R(760, 1520, 30, 90, 8, C.woodD);
  k.g(540, 1230, { r: 8 }, function () { k.R(-90, -90, 180, 180, 36, C.hi); });
  var sway = Math.sin(e.t * 1.8) * 6;
  k.P('M330 1330Q540 1290 740 1330L' + (720 + sway) + ' 1590Q540 1630 ' + (350 + sway) + ' 1590Z', C.acc);
  k.L('M344 1400Q540 1360 734 1400M348 1500Q540 1460 726 1500', C.cer, 12);
  k.E(130, 1480, 120, 26, C.woodD);
  k.E(130, 1470, 120, 26, C.woodL);
  k.R(118, 1490, 24, 170, 8, C.woodD);
  o.cup(k, 120, 1472, 0, C.blue, false, 1.1);
  o.steam(k, 120, 1350, 0.9, e.t);
}

function bookmark(k, e) {
  var C = k.C;
  room(k, e, 1430);
  o.plant(k, 950, 1450, 1.3, e.t);
  o.cup(k, 130, 1470, 0, C.blue, false, 1.3);
  k.E(540, 1530, 330, 34, SHADE);
  k.g(540, 1140, { r: -3, s: 0.92 + 0.08 * pop(e.t / 0.5) }, function () {
    k.R(-280, -380, 580, 760, 34, C.cabD);
    k.R(-270, -366, 560, 730, 20, '#FFFFFF');
    k.R(-300, -390, 570, 750, 34, C.cab);
    k.R(-300, -390, 70, 750, 34, C.cabD);
    k.R(-170, 130, 330, 24, 12, C.cabL);
    k.R(-170, 180, 230, 24, 12, C.cabL);
    var drop = pop((e.t - 0.35) / 0.6);
    k.ctx.save();
    k.ctx.beginPath();
    k.ctx.rect(-300, -420, 700, 900);
    k.ctx.clip();
    k.g(0, -440 + drop * 40, { sy: Math.max(0.05, drop) }, function () { k.P('M-90 0H90V440L0 360L-90 440Z', C.acc); k.P('M-90 0H90V40H-90Z', C.accD); });
    k.ctx.restore();
    k.g(0, -230, { s: 1.1 * pop((e.t - 0.9) / 0.4) * (1 + Math.sin(e.t * 5) * 0.03) }, function () { k.P(HEART, '#FFFFFF'); });
  });
  if (e.t > 1) o.sparkles(k, e.t, [[250, 800, 32], [850, 880, 34], [830, 1330, 28]]);
}

// ---------- uang ----------
export function coin(k, x, y, s, rot) {
  k.g(x, y, { s: s, r: rot || 0 }, function () { k.E(0, 6, 46, 46, k.C.hiD); k.E(0, 0, 46, 46, k.C.hi); k.O(0, 0, 32, k.C.hiL, 7); });
}
export function savings(k, e) {
  var C = k.C;
  room(k, e, 1430);
  o.plant(k, 950, 1450, 1.3, e.t);
  k.E(540, 1570, 260, 34, SHADE);
  k.R(300, 960, 480, 600, 90, '#DCEFF3');
  var n = Math.floor(clamp01((e.t - 0.3) / 1.9) * 22);
  for (var i = 0; i < n; i++) coin(k, 372 + (i % 5) * 84 + (Math.floor(i / 5) % 2) * 20, 1500 - Math.floor(i / 5) * 66, 1, i * 40);
  var f = (e.t * 1.5) % 1;
  coin(k, 540, 690 + f * f * 520, 1.1, f * 200);
  k.g(0, 0, { a: 0.3 }, function () { k.R(300, 960, 480, 600, 90, '#CDE8EE'); });
  k.L('M350 1080V1400', 'rgba(255,255,255,0.8)', 22);
  k.R(340, 900, 400, 76, 26, C.woodD);
  k.R(460, 910, 160, 24, 12, C.ink);
  k.g(540, 1290, { s: 1.5 }, function () { k.P(HEART, 'rgba(255,255,255,0.75)'); });
}
export function wallet(k, e) {
  var C = k.C;
  room(k, e, 1340);
  o.plant(k, 960, 1360, 1.2, e.t);
  for (var j = 0; j < 7; j++) k.g(250 + j * 95, 1690 - (j % 2) * 26, { s: inAt(e, j * 2 + 3, 0.1) }, function () { k.E(0, 8, 48, 20, C.hiD); k.E(0, 0, 48, 20, C.hi); });
  k.g(540, 1090, { r: -8 + Math.sin(e.t * 5) * 3 }, function () {
    k.g(0, 0, { r: 7 }, function () { k.R(-250, -290, 440, 220, 12, C.leafL); k.E(-30, -190, 50, 50, C.leaf); });
    k.R(-330, -200, 660, 430, 50, C.woodD);
    k.R(-330, -200, 660, 90, 44, '#8F5C36');
    k.L('M-290-80H290M-290 190H290', '#C99466', 7);
    k.R(150, -30, 200, 120, 40, '#8F5C36');
    k.E(220, 30, 26, 26, C.hi);
  });
  for (var i = 0; i < 6; i++) {
    var f = (e.t * 0.75 + i * 0.167) % 1;
    if (e.t > 0.3) coin(k, 330 + ((i * 137) % 400), 1300 + f * f * 390, 0.85, f * 260 + i * 50);
  }
}

export var LIFE_RECIPES = {
  sunrise: sunrise, sleep: sleep, target: target, school: school, play: play, study: study, praise: praise, read: read, phone: phone, letter: letter, voice: voice,
  photo: photo, folder: folder, suitcase: suitcase, gift: gift, breath: breath, care: care, rest: rest, bookmark: bookmark
};
