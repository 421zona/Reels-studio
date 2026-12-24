// Gambar untuk kalimat yang spesifik (bagi tugas, redupkan lampu, tunggu
// sebelum beli, …) supaya tidak semuanya jatuh ke daftar, kalender, atau ruangan.
import * as o from './objects.js';
import {floor, table, wall, windowPane} from './places.js';
import {clamp01, ease, pop} from './pen.js';
import {label} from './recipes-alt.js';
import {HEART, SHADE, STAR, coin, inAt, openBook, put, room, snapshot} from './recipes-life.js';

var CHECK = 'M-26 2L-6 24L28-20';
function tick(k, x, y, s) {
  k.g(x, y, { s: s }, function () { k.E(0, 0, 50, 50, k.C.leaf); k.L(CHECK, '#FFFFFF', 13); });
}
function bare(k, y) {
  wall(k, false, false);
  table(k, y);
}
function clockFace(k, x, y, r, hour, minute) {
  var C = k.C;
  k.E(x, y, r, r, C.accD);
  k.E(x, y, r * 0.86, r * 0.86, C.cer);
  for (var i = 0; i < 12; i++) k.g(x, y, { r: i * 30, s: r / 100 }, function () { k.R(-3, -78, 6, i % 3 ? 10 : 18, 3, C.ink); });
  k.g(x, y, { r: hour, s: r / 100 }, function () { k.R(-5, -44, 10, 50, 5, C.ink); });
  k.g(x, y, { r: minute, s: r / 100 }, function () { k.R(-4, -66, 8, 72, 4, C.ink); });
  k.E(x, y, r * 0.09, r * 0.09, C.acc);
}
function moonShape(k, x, y, s) {
  k.g(x, y, { s: s, r: -18 }, function () { k.P('M40-190A200 200 0 1 0 40 190A160 160 0 1 1 40-190Z', '#F7E3A1'); k.E(-104, 10, 20, 20, '#EBD083'); k.E(-70, 96, 13, 13, '#EBD083'); k.E(-76, -84, 14, 14, '#EBD083'); });
}
function cloud(k, x, y, s, color) {
  k.g(x, y, { s: s }, function () { k.P('M-150 50Q-190 50-190 10Q-190-34-140-36Q-130-104-54-104Q-14-150 44-124Q80-110 90-70Q160-80 168-10Q172 50 120 50Z', color); });
}

// ---------- rencana ----------
function steps(k, e) {
  var C = k.C;
  bare(k, 1540);
  o.plant(k, 130, 1560, 1.2, e.t);
  var cs = [C.hi, C.cab, C.blue, C.acc];
  for (var i = 0; i < 4; i++) {
    var h = (150 + i * 150) * inAt(e, i, 0.28);
    var x = 200 + i * 180;
    k.R(x, 1550 - h, 184, h, 10, cs[i]);
    k.R(x, 1550 - h, 184, 26, 10, 'rgba(255,255,255,0.35)');
    tick(k, x + 92, 1550 - h - 62, inAt(e, i * 2 + 4, 0.16) * 0.8);
  }
  k.g(890, 950, { s: inAt(e, 9) }, function () {
    k.R(-8, -250, 16, 250, 6, C.woodD);
    k.P('M8-246Q70-280 120-236T210-236V-126Q160-100 110-130T8-130Z', C.accD);
  });
}
function route(k, e) {
  var C = k.C;
  wall(k, false, false);
  k.P('M0 760Q300 700 560 750T1080 720V1920H0Z', C.leafL);
  k.P('M0 1240Q300 1180 620 1250T1080 1200V1920H0Z', C.leaf);
  var d = 'M200 1640C560 1640 880 1540 800 1360C730 1200 260 1300 250 1090C240 930 560 960 760 820';
  k.L(d, 'rgba(255,255,255,0.9)', 78);
  k.ctx.save();
  k.ctx.setLineDash([34, 34]);
  k.L(d, C.hi, 10);
  k.ctx.restore();
  [[230, 1636, C.acc], [770, 1330, C.blue], [262, 1120, C.cab]].forEach(function (p, i) {
    k.g(p[0], p[1], { s: inAt(e, i * 3) }, function () {
      k.E(0, 8, 46, 16, SHADE);
      k.P('M0 0C-90-104-84-220 0-220S90-104 0 0Z', p[2]);
      k.E(0, -138, 52, 52, '#FFFFFF');
      label(k, e, String(i + 1), 0, -134, 68, C.ink);
    });
  });
  k.g(780, 830, { s: inAt(e, 9) }, function () { k.R(-7, -200, 14, 200, 6, C.woodD); k.P('M7-196H170L130-140L170-84H7Z', C.accD); });
}
function weekline(k, e) {
  var C = k.C;
  bare(k, 1520);
  o.basket(k, 540, 1660, 1.05);
  o.folded(k, 540, 1500, 300, 1, [C.cab]);
  o.basket(k, 540, 1660, 1.05, true);
  var cs = [C.acc, '#FFFFFF', C.blue, C.hi];
  [840, 1160].forEach(function (y, r) {
    k.L('M0 ' + y + 'Q540 ' + (y + 70) + ' 1080 ' + y, C.woodD, 9);
    for (var i = 0; i < 3 + r; i++) (function (n) {
      var x = r ? 150 + n * 260 : 220 + n * 320;
      var yy = y + 66 * (1 - Math.pow((x - 540) / 540, 2)) * 0.52;
      k.g(x, yy, { s: inAt(e, n * 2 + r * 6, 0.12), r: Math.sin(e.t * 2 + n + r) * 4 }, function () {
        if ((n + r) % 2 === 0) o.shirt(k, 0, 96, 1, cs[(n + r) % 4], 0);
        else { k.R(-78, 4, 156, 176, 14, '#FFFFFF'); k.R(-78, 4, 156, 48, 14, C.acc); label(k, e, String(n + r * 3 + 1), 0, 116, 92, C.ink); }
        k.R(-9, -22, 18, 48, 6, C.wood);
      });
    })(i);
  });
}
function balance(k, e) {
  var C = k.C;
  room(k, e, 1500);
  o.plant(k, 960, 1520, 1.2, e.t);
  // miring berat sebelah, lalu seimbang
  var tilt = (1 - ease((e.t - 0.7) / 0.9)) * 17 + Math.sin(e.t * 2) * 1.2;
  k.E(540, 1560, 220, 28, SHADE);
  k.P('M400 1560Q410 1500 500 1496H580Q670 1500 680 1560Z', C.woodD);
  k.R(522, 900, 36, 610, 14, C.wood);
  k.E(540, 890, 36, 36, C.hi);
  var a = tilt * Math.PI / 180;
  k.g(540, 900, { r: -tilt }, function () { k.R(-330, -14, 660, 28, 14, C.woodD); });
  [-1, 1].forEach(function (s) {
    var x = 540 + s * 310 * Math.cos(a);
    var y = 900 - s * 310 * Math.sin(a);
    k.g(x, y, null, function () {
      k.L('M0 0L-130 250M0 0L130 250', C.steelD, 8);
      k.P('M-160 250H160Q150 330 0 334Q-150 330-160 250Z', s < 0 ? C.acc : C.cab);
      if (s < 0) { o.shirt(k, -50, 190, 0.8, C.hi, -10); o.folded(k, 50, 248, 130, 2, [C.blue, '#FFFFFF']); }
      else { k.P('M-92 130H4L-10 248H-78Z', C.blue); k.L('M-88 134Q-44 40 0 134', C.steelD, 8); k.g(66, 248, { r: 10 }, function () { k.R(-8, -210, 16, 160, 6, C.woodD); k.P('M-34-60H34L48 0H-48Z', C.hi); }); }
    });
  });
}
function duty(k, e) {
  var C = k.C;
  bare(k, 1560);
  o.plant(k, 950, 1580, 1.1, e.t);
  k.R(90, 670, 900, 850, 34, C.woodD);
  k.R(122, 702, 836, 786, 18, '#FFFFFF');
  k.R(536, 730, 8, 730, 4, C.cerS);
  [[C.cab, 330], [C.acc, 750]].forEach(function (c, col) {
    k.R(c[1] - 160, 736, 320, 92, 30, c[0]);
    k.g(c[1], 786, { s: 0.6 }, function () { k.P(col ? STAR : HEART, '#FFFFFF'); });
    for (var i = 0; i < 3; i++) (function (n) {
      var from = col ? -420 : 420;
      var q = ease((e.t - 0.35 - (n * 2 + col) * 0.22) / 0.4);
      if (q > 0) k.g(c[1] + from * (1 - q) * 0.5, 940 + n * 184, { a: q * 2, r: (n % 2 ? 2 : -2) }, function () {
        k.R(-150, -72, 300, 144, 18, [C.hiL, '#D5EAD0', '#FFD8CB'][(n + col) % 3]);
        k.g(-88, 0, { s: 0.5 }, function () {
          if ((n + col) % 3 === 0) o.shirt(k, 0, 0, 1.2, c[0], 0);
          else if ((n + col) % 3 === 1) { k.E(0, 0, 74, 74, c[0]); k.E(0, 0, 46, 46, '#FFFFFF'); }
          else { k.P('M-56-40H56L40 70H-40Z', c[0]); k.L('M-52-40Q0-130 52-40', C.steelD, 10); }
        });
        k.R(-26, -24, 140, 16, 8, C.ink);
        k.R(-26, 10, 92, 14, 7, C.steel);
      });
    })(i);
  });
}
function slots(k, e) {
  var C = k.C;
  bare(k, 1600);
  o.plant(k, 950, 1620, 1, e.t);
  k.E(540, 1110, 400, 400, C.woodD);
  k.E(540, 1110, 366, 366, '#FFFFFF');
  [[-90, 55, C.hi], [10, 60, C.acc], [130, 70, C.leaf]].forEach(function (s, i) {
    var q = ease((e.t - 0.3 - i * 0.3) / 0.45);
    if (q <= 0) return;
    var a0 = (s[0] - 90) * Math.PI / 180;
    k.ctx.beginPath();
    k.ctx.moveTo(540, 1110);
    k.ctx.arc(540, 1110, 338, a0, a0 + s[1] * q * Math.PI / 180);
    k.ctx.closePath();
    k.ctx.fillStyle = s[2];
    k.ctx.fill();
    var mid = a0 + s[1] * Math.PI / 360;
    k.g(540 + Math.cos(mid) * 226, 1110 + Math.sin(mid) * 226, { s: 0.62 * inAt(e, 4 + i * 2) }, function () {
      k.E(0, 0, 92, 92, '#FFFFFF');
      if (i === 0) o.cup(k, 0, 44, 0, C.blue, false, 0.9);
      else if (i === 1) o.shirt(k, 0, 0, 0.9, C.cab, 0);
      else k.L(CHECK, C.leafD, 22);
    });
  });
  for (var h = 0; h < 12; h++) k.g(540, 1110, { r: h * 30 }, function () { k.R(-6, -356, 12, h % 3 ? 26 : 44, 5, C.ink); });
  k.g(540, 1110, { r: 300 }, function () { k.R(-10, -180, 20, 196, 10, C.ink); });
  k.g(540, 1110, { r: e.t * 40 }, function () { k.R(-7, -270, 14, 290, 7, C.ink); });
  k.E(540, 1110, 24, 24, C.accD);
}
function review(k, e) {
  var C = k.C;
  room(k, e, 1480);
  o.cup(k, 130, 1520, 0, C.blue, false, 1.3);
  o.plant(k, 960, 1500, 1.2, e.t);
  k.R(230, 720, 640, 810, 34, C.woodD);
  k.R(266, 780, 568, 716, 14, '#FFFFFF');
  k.R(430, 690, 240, 80, 22, C.steelD);
  k.R(310, 830, 250, 24, 12, C.acc);
  k.L('M320 900V1380H790', C.steel, 9);
  [[150, C.hi], [230, C.cab], [310, C.blue], [410, C.accD]].forEach(function (b, i) {
    var h = b[0] * ease((e.t - 0.3 - i * 0.22) / 0.5);
    k.R(350 + i * 110, 1376 - h, 78, h, 10, b[1]);
  });
  k.g(770, 900, { s: 1.1 * inAt(e, 10), r: Math.sin(e.t * 3) * 6 }, function () { k.P(STAR, C.hi); });
  k.L('M320 1440H640', C.cerS, 16);
}
function podium(k, e) {
  var C = k.C;
  bare(k, 1560);
  [[250, 300, C.blue, '3'], [830, 200, C.cab, '2'], [540, 430, C.acc, '1']].forEach(function (p, i) {
    var h = p[1] * inAt(e, i * 2);
    k.R(p[0] - 145, 1580 - h, 290, h, 14, p[2]);
    k.R(p[0] - 145, 1580 - h, 290, 28, 14, 'rgba(255,255,255,0.35)');
    k.g(p[0], 1580 - h + 118, { s: inAt(e, i * 2 + 1) }, function () { label(k, e, String([2, 3, 1][i]), 0, 0, 120, '#FFFFFF'); });
    k.g(p[0], 1580 - h - 130, { s: inAt(e, i * 2 + 4), r: Math.sin(e.t * 2 + i) * 4 }, function () {
      k.R(-88, -104, 176, 214, 18, '#FFFFFF');
      k.R(-60, -72, 80, 16, 8, C.acc);
      k.R(-60, -34, 120, 14, 7, C.cerS);
      k.R(-60, 0, 100, 14, 7, C.cerS);
      if (i === 2) k.g(0, 58, { s: 0.6 }, function () { k.P(STAR, C.hi); });
    });
  });
  if (e.t > 1.3) o.sparkles(k, e.t, [[360, 760, 36], [740, 780, 40], [540, 680, 30]]);
}
function spotlight(k, e) {
  var C = k.C;
  bare(k, 1460);
  [[200, 1280, C.cab, -10], [890, 1300, C.blue, 9]].forEach(function (c) { k.g(c[0], c[1], { a: 0.35, r: c[3] }, function () { k.R(-100, -130, 200, 270, 18, c[2]); }); });
  k.g(0, 0, { a: 0.5 + Math.sin(e.t * 3) * 0.04 }, function () { k.P('M470 760H610L860 1560H220Z', C.hiL); });
  k.R(532, 520, 16, 170, 4, C.steelD);
  k.P('M430 770Q440 670 540 666Q640 670 650 770Z', C.acc);
  k.E(540, 1580, 330, 44, SHADE);
  k.g(540, 1290, { s: pop(e.t / 0.5), r: -2 }, function () {
    k.R(-190, -240, 380, 480, 28, '#FFFFFF');
    label(k, e, '1', 0, -110, 170, C.accD);
    k.R(-120, 20, 240, 22, 11, C.ink);
    k.R(-120, 66, 170, 18, 9, C.cerS);
    k.R(-130, 150, 260, 34, 17, C.cerS);
    k.R(-130, 150, 260 * Math.max(0.14, clamp01(e.p * 1.25)), 34, 17, C.leaf);
  });
}
function pile(k, e) {
  var C = k.C;
  bare(k, 1520);
  o.cup(k, 170, 1560, 0, C.blue, false, 1.3);
  k.E(560, 1590, 300, 34, SHADE);
  var cs = ['#FFFFFF', C.hiL, '#FFD8CB', '#FFFFFF', '#D5E6F3', '#FFFFFF', C.hiL, '#FFFFFF', '#FFD8CB'];
  for (var i = 0; i < 9; i++) {
    var q = clamp01((e.t - i * 0.12) / 0.3);
    if (q > 0) k.g(560 + Math.sin(i * 2.3) * 34 + Math.sin(e.t * 2.4) * i * 2, 1550 - i * 82 - (1 - ease(q)) * 300, { r: Math.sin(i * 1.7) * 5, a: q * 3 }, function () {
      k.R(-250, -74, 500, 74, 10, 'rgba(60,40,20,0.18)');
      k.R(-250, -80, 500, 74, 10, cs[i]);
      k.R(-210, -52, 180, 14, 7, i % 3 ? C.steel : C.acc);
      k.R(-210, -28, 120, 10, 5, C.cerS);
    });
  }
  k.g(860, 800, { s: inAt(e, 8) * (1 + Math.sin(e.t * 6) * 0.05) }, function () { k.E(0, 0, 74, 74, C.accD); k.R(-10, -42, 20, 52, 10, '#FFFFFF'); k.E(0, 32, 13, 13, '#FFFFFF'); });
}
function reminder(k, e) {
  var C = k.C;
  room(k, e, 1500);
  o.plant(k, 960, 1520, 1.2, e.t);
  var ring = Math.sin(e.t * 16) * 13 * Math.max(0, 1 - ((e.t * 0.6) % 1) * 1.6);
  k.g(540, 760, { r: ring }, function () {
    k.L('M-34 0A34 34 0 1 1 34 0', C.hiD, 20);
    k.P('M-270 540Q-200 470-200 270Q-196 30 0 20Q196 30 200 270Q200 470 270 540Z', C.hi);
    k.L('M-130 250Q-124 130-50 96', C.hiL, 24);
    k.R(-290, 520, 580, 58, 28, C.hiD);
    k.E(-ring * 2, 622, 60, 50, C.accD);
  });
  [-1, 1].forEach(function (s) { k.g(540 + s * 330, 940, { a: Math.abs(ring) / 13, sx: s }, function () { k.L('M0-90Q56 0 0 90M56-130Q136 0 56 130', C.acc, 14); }); });
}

// ---------- anak ----------
function lamp(k, e) {
  var C = k.C;
  var glow = 1 - ease(e.p / 0.75) * 0.72;
  room(k, Object.assign({}, e, { night: true }), 1440);
  k.R(0, 0, 1080, 1920, 0, 'rgba(18,24,54,' + (0.5 - glow * 0.32).toFixed(3) + ')');
  k.g(0, 0, { a: glow * 0.55 }, function () { k.E(590, 960, 430, 430, C.hiL); k.P('M420 1060L230 1500H950L760 1060Z', C.hiL); });
  k.E(590, 1500, 190, 26, SHADE);
  k.P('M500 1500Q490 1330 560 1280V1060H620V1280Q690 1330 680 1500Z', C.cab);
  k.P('M390 1070L470 740H710L790 1070Z', C.hi);
  k.g(0, 0, { a: glow }, function () { k.P('M420 1050L490 760H690L760 1050Z', '#FFF1BF'); });
  // sakelar putar
  k.R(170, 1470, 150, 150, 34, '#FFFFFF');
  k.g(245, 1545, { r: 120 - ease(e.p / 0.75) * 200 }, function () { k.E(0, 0, 50, 50, C.acc); k.R(-6, -44, 12, 40, 6, '#FFFFFF'); });
}
function moon(k, e) {
  var C = k.C;
  k.R(0, 0, 1080, 1920, 0, C.dark ? C.wall : '#27375E');
  for (var i = 0; i < 16; i++) k.g(60 + ((i * 263) % 980), 640 + ((i * 197) % 720), { s: 0.5 + 0.35 * Math.sin(e.t * 2 + i) }, function () { o.spark(k, 0, 0, 24, '#F7E7B4'); });
  var bob = Math.sin(e.t * 1.2) * 14;
  k.E(540, 1050 + bob, 330, 330, 'rgba(247,227,161,0.12)');
  moonShape(k, 560, 1050 + bob, 1.25);
  // bintang gantung
  [[270, 300, C.acc], [830, 220, C.hi], [760, 420, C.blue]].forEach(function (s, j) {
    k.g(s[0], 600, { r: Math.sin(e.t * 1.4 + j) * 4 }, function () { k.R(-2, 0, 4, s[1], 0, 'rgba(255,255,255,0.5)'); k.g(0, s[1], { s: 0.8 }, function () { k.P(STAR, s[2]); }); });
  });
  var dx = Math.sin(e.t * 0.7) * 26;
  cloud(k, 270 + dx, 1390, 1.3, '#8FA3CC');
  cloud(k, 800 - dx, 1450, 1.5, '#B5C3E2');
  k.P('M0 1560Q270 1470 540 1550T1080 1530V1920H0Z', C.cabD);
}
function toybox(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  floor(k, 1420);
  k.E(560, 1660, 420, 50, SHADE);
  var open = ease(e.t / 0.5);
  k.g(230, 1230, { r: -62 * open }, function () { k.R(0, -80, 660, 90, 24, C.accD); });
  [['robot', 380, 1190], ['ball', 540, 1150], ['blocks', 690, 1190], ['car', 800, 1230]].forEach(function (t, i) {
    var q = clamp01((e.t - 0.4 - i * 0.18) / 0.5);
    if (q > 0) k.g(t[1], 1400 - ease(q) * (1400 - t[2]) - Math.sin(q * Math.PI) * 170, { r: Math.sin(e.t * 2 + i) * 6 }, function () {
      if (t[0] === 'robot') { k.R(-60, -110, 120, 150, 30, C.hi); k.R(-44, -160, 88, 70, 14, C.blue); k.R(-26, -78, 52, 44, 8, C.acc); } else o.toy(k, 0, 0, 1.7, t[0]);
    });
  });
  k.R(230, 1220, 660, 430, 34, C.acc);
  k.R(230, 1220, 660, 54, 24, C.accD);
  k.g(560, 1450, { s: 1.6 }, function () { k.P(STAR, C.hi); });
  k.R(262, 1330, 40, 180, 20, C.accD);
  k.R(818, 1330, 40, 180, 20, C.accD);
}
function costume(k, e) {
  var C = k.C;
  wall(k, false, false);
  floor(k, 1500);
  // istana kardus
  k.R(120, 1010, 560, 620, 8, '#D9AE78');
  for (var i = 0; i < 4; i++) k.R(120 + i * 160, 940, 80, 80, 4, '#D9AE78');
  k.P('M300 1630V1380Q300 1270 400 1270T500 1380V1630Z', '#8A5F38');
  k.R(190, 1110, 80, 100, 40, '#8A5F38');
  k.R(530, 1110, 80, 100, 40, '#8A5F38');
  k.L('M160 1050H640M160 1240H270M530 1250H640', '#B98C58', 8);
  k.g(400, 940, { r: Math.sin(e.t * 2) * 4 }, function () { k.R(-6, -180, 12, 190, 4, C.woodD); k.P('M6-176L130-136L6-92Z', C.acc); });
  k.g(840, 1150, { s: inAt(e, 1), r: Math.sin(e.t * 1.6) * 3 }, function () {
    k.L('M-90-210L0-260L90-210', C.steelD, 12);
    k.P('M-80-230Q0-190 80-230L150 270Q80 230 0 270T-150 270Z', C.accD);
    k.P('M-80-230Q0-190 80-230L70-170Q0-140-70-170Z', C.hi);
  });
  k.g(840, 780, { s: 1.15 * inAt(e, 4), r: Math.sin(e.t * 3) * 6 }, function () { k.P('M-110 60L-130-70L-60-10L0-100L60-10L130-70L110 60Z', C.hi); k.R(-110, 56, 220, 32, 10, C.hiD); k.E(0, 6, 17, 17, C.accD); });
  k.g(760, 1620, { s: inAt(e, 7), r: 32 + Math.sin(e.t * 4) * 12 }, function () { k.R(-9, -190, 18, 200, 8, C.woodD); k.g(0, -230, { s: 1.1 }, function () { k.P(STAR, C.hi); }); });
}
function idea(k, e) {
  var C = k.C;
  room(k, e, 1500);
  o.toy(k, 180, 1540, 1.5, 'book');
  o.plant(k, 950, 1520, 1.2, e.t);
  var on = ease((e.t - 0.5) / 0.35);
  for (var i = 0; i < 10; i++) k.g(540, 1010, { r: i * 36 + e.t * 6, a: on }, function () { k.R(-9, -400 - Math.sin(e.t * 4 + i) * 12, 18, 84, 9, C.hi); });
  k.g(540, 1010, { s: 1 + on * Math.sin(e.t * 5) * 0.012 }, function () {
    k.P('M-110 250Q-110 170-180 90A230 230 0 1 1 180 90Q110 170 110 250Z', on > 0.5 ? C.hi : '#E3EBEC');
    k.L('M-140-60Q-120-150-40-176', 'rgba(255,255,255,0.8)', 24);
    k.L('M-60 60L-20 0L20 60L60 0M-20 0V240M20 60V240', on > 0.5 ? C.accD : C.steelD, 12);
    k.R(-104, 250, 208, 46, 16, C.steelD);
    k.R(-94, 304, 188, 40, 16, C.steel);
    k.R(-60, 350, 120, 44, 20, C.steelD);
  });
}
function gradcap(k, e) {
  var C = k.C;
  room(k, e, 1480);
  o.plant(k, 960, 1500, 1.2, e.t);
  k.E(520, 1560, 330, 34, SHADE);
  [[C.blue, 300, 0], [C.acc, 270, 1], [C.cab, 285, 2]].forEach(function (b, i) {
    k.g(520 + (i % 2 ? 18 : -10), 1550 - i * 112, { s: inAt(e, i * 2) }, function () { k.R(-b[1], -106, b[1] * 2, 106, 18, b[0]); k.R(-b[1] + 34, -92, b[1] * 2 - 34, 78, 8, '#FFFFFF'); k.L('M' + (-b[1] + 60) + '-66H' + (b[1] - 30) + 'M' + (-b[1] + 60) + '-38H' + (b[1] - 30), C.cerS, 6); });
  });
  k.g(520, 1090 - (1 - pop((e.t - 0.8) / 0.45)) * 240, { a: (e.t - 0.75) * 6, r: -5 }, function () {
    k.P('M-150-10V90Q0 160 150 90V-10Z', C.ink);
    k.P('M0-150L320-30L0 90L-320-30Z', '#4A3F38');
    k.L('M0-30L230 20V130', C.hi, 12);
    k.g(230, 130, { r: Math.sin(e.t * 3) * 12 }, function () { k.R(-18, 0, 36, 90, 10, C.hi); });
  });
}

// ---------- dapur ----------
function menu(k, e) {
  var C = k.C;
  bare(k, 1540);
  var n = Math.max(3, Math.min(5, e.count || 4));
  k.R(200, 670, 680, 850, 40, C.accD);
  k.R(236, 706, 608, 778, 20, '#FFFBF0');
  k.g(540, 790, null, function () { k.P('M-90 20A90 90 0 0 1 90 20Z', C.hi); k.R(-110, 20, 220, 20, 10, C.hiD); k.E(0, -80, 15, 15, C.hiD); });
  for (var i = 0; i < n; i++) (function (j) {
    var y = 910 + j * (540 / n);
    k.g(330, y, { s: 0.62 * inAt(e, j * 2) }, function () {
      k.E(0, 0, 80, 80, C.cerS);
      k.E(0, 0, 62, 62, '#FFFFFF');
      if (j % 3 === 0) o.egg(k, 0, 0, 0.8); else if (j % 3 === 1) o.tomato(k, 0, 10, 0.7); else k.E(0, 0, 40, 34, C.leaf);
    });
    k.R(410, y - 18, (330 - (j % 2) * 70) * ease((e.t - 0.4 - j * 0.24) / 0.4), 20, 10, C.ink);
    k.R(410, y + 16, 190 * ease((e.t - 0.5 - j * 0.24) / 0.4), 13, 6, C.cerS);
  })(i);
}
function plate(k, e) {
  var C = k.C;
  bare(k, 760);
  k.E(540, 1240, 420, 400, SHADE);
  k.E(540, 1200, 410, 390, C.blue);
  k.E(540, 1200, 372, 352, '#FFFFFF');
  k.E(540, 1200, 300, 282, C.cerS);
  k.E(540, 1200, 288, 270, '#FFFFFF');
  put(k, e, 1, 420, 1190, function () { k.P('M-140 110Q-170-120 0-140Q170-120 140 110Q0 150-140 110Z', '#F4EFE2'); for (var i = 0; i < 12; i++) k.g(-90 + (i * 53) % 190, -80 + (i * 37) % 160, { r: i * 40 }, function () { k.R(-14, -5, 28, 10, 5, '#DDD5C1'); }); });
  put(k, e, 4, 680, 1140, function () { k.P('M-90 70Q-120-60 0-80Q110-60 90 70Q0 110-90 70Z', C.woodD); k.L('M-50-20Q0-50 50-20M-56 30Q0 0 56 30', '#8A5230', 10); });
  put(k, e, 6, 660, 1330, function () { k.E(-40, 0, 46, 40, C.leaf); k.E(10, -14, 50, 42, C.leafD); k.E(60, 6, 36, 34, C.acc); });
  k.g(70, 1200, null, function () { [-22, 0, 22].forEach(function (x) { k.R(x - 6, -230, 12, 120, 6, C.steelD); }); k.R(-28, -130, 56, 40, 18, C.steelD); k.R(-11, -110, 22, 350, 11, C.steelD); });
  k.g(1010, 1200, null, function () { k.E(0, -160, 40, 70, C.steelD); k.R(-11, -110, 22, 350, 11, C.steelD); });
}
function cleanplate(k, e) {
  var C = k.C;
  bare(k, 760);
  k.E(540, 1230, 390, 370, SHADE);
  k.E(540, 1190, 380, 360, C.acc);
  k.E(540, 1190, 344, 324, '#FFFFFF');
  k.E(540, 1190, 262, 246, C.cerS);
  k.E(540, 1190, 250, 234, '#FFFFFF');
  k.g(540, 1190, { r: 24 }, function () { [-22, 0, 22].forEach(function (x) { k.R(x - 60, -210, 12, 110, 6, C.steelD); }); k.R(-88, -120, 56, 40, 18, C.steelD); k.R(-65, -100, 22, 320, 11, C.steelD); k.E(56, -150, 40, 66, C.steel); k.R(45, -100, 22, 320, 11, C.steel); });
  k.g(800, 940, { s: 1.6 * inAt(e, 5) }, function () { k.E(0, 0, 60, 60, C.leaf); k.L(CHECK, '#FFFFFF', 14); });
  o.sparkles(k, e.t, [[260, 900, 44, '#FFFFFF'], [830, 1450, 40, '#FFFFFF'], [230, 1480, 30, '#FFFFFF']]);
}
function jars(k, e) {
  var C = k.C;
  room(k, e, 1440);
  var n = Math.max(2, Math.min(3, e.count || 2));
  for (var i = 0; i < n; i++) (function (j) {
    var x = 540 + (j - (n - 1) / 2) * 330;
    k.E(x, 1580, 160, 24, SHADE);
    k.g(x, 1570, { s: inAt(e, j * 2) }, function () {
      var fill = 330 * ease((e.t - 0.5 - j * 0.35) / 0.8);
      k.R(-140, -420, 280, 420, 54, 'rgba(235,246,248,0.95)');
      k.R(-122, -18 - fill, 244, fill, 40, [C.accD, C.hi, C.leaf][j]);
      k.L('M-104-340V-120', 'rgba(255,255,255,0.7)', 16);
      k.R(-126, -490, 252, 82, 22, [C.cab, C.blue, C.acc][j]);
      k.R(-90, -236, 180, 120, 14, '#FFFFFF');
      if (j) o.bulb(k, 0, -160, 0.6, '#C98BA8'); else o.chili(k, 0, -176, 0.7, 0);
    });
  })(i);
  o.bulb(k, 110, 1560, 1, '#FFFFFF');
  o.chili(k, 960, 1640, 1, 20);
}

// ---------- uang ----------
function paperStrip(k, x, top, w, h) {
  k.R(x - w / 2, top, w, h, 6, '#FFFFFF');
  for (var i = 0; i < w / 40; i++) k.P('M' + (x - w / 2 + i * 40) + ' ' + (top + h) + 'h40l-20 24Z', '#FFFFFF');
}
function receipt(k, e) {
  var C = k.C;
  bare(k, 1600);
  var h = 200 + ease(e.t / 1.6) * 560;
  k.R(300, 700, 480, 130, 30, C.cabD);
  k.R(340, 780, 400, 18, 9, C.ink);
  k.ctx.save();
  k.ctx.beginPath();
  k.ctx.rect(0, 788, 1080, 1100);
  k.ctx.clip();
  k.g(0, h - 760, null, function () {
    paperStrip(k, 540, 788, 360, 740);
    for (var i = 0; i < 7; i++) { k.R(396, 850 + i * 76, 150 - (i % 3) * 26, 18, 9, C.steel); k.R(610, 850 + i * 76, 74, 18, 9, i % 3 === 1 ? C.accD : C.ink); }
    k.R(396, 1392, 288, 6, 3, C.ink);
    k.R(396, 1424, 110, 30, 12, C.ink);
    k.R(560, 1424, 124, 30, 12, C.accD);
  });
  k.ctx.restore();
  for (var c = 0; c < 6; c++) k.g(0, 0, { a: inAt(e, c + 6) }, function () { coin(k, c % 2 ? 170 + c * 16 : 860 + c * 14, 1590 - Math.floor(c / 2) * 44, 1.2, c * 30); });
  k.g(830, 1010, { s: inAt(e, 9) * (1 + Math.sin(e.t * 6) * 0.05) }, function () { k.E(0, 0, 80, 80, C.accD); k.R(-11, -46, 22, 58, 11, '#FFFFFF'); k.E(0, 36, 14, 14, '#FFFFFF'); });
}
function crossout(k, e) {
  var C = k.C;
  bare(k, 1580);
  k.R(130, 670, 820, 860, 34, 'rgba(80,50,20,0.16)');
  k.R(120, 656, 820, 860, 34, '#FFFFFF');
  for (var i = 0; i < 4; i++) (function (j) {
    var y = 770 + j * 206;
    var no = j % 2 === 1;
    k.g(240, y, { s: 0.8 * inAt(e, j) }, function () {
      if (j === 0) { k.P('M-60-70H60L70 80H-70Z', C.hiL); k.E(0, 10, 34, 34, C.leaf); }
      if (j === 1) { k.P('M-54-60H54L38 84H-38Z', C.acc); k.R(-62, -78, 124, 26, 10, C.cer); k.L('M10-78L34-130', C.blue, 12); }
      if (j === 2) o.egg(k, 0, 0, 1.1);
      if (j === 3) { k.P('M-70-70L-50-84L-30-70L-10-84L10-70L30-84L50-70L64-80V80H-70Z', C.blue); k.E(0, 6, 38, 38, C.hi); }
    });
    k.R(350, y - 26, 330 - (j % 3) * 40, 24, 12, no ? C.steel : C.ink);
    k.R(350, y + 16, 200, 16, 8, C.cerS);
    if (no) {
      var q = ease((e.t - 0.8 - j * 0.25) / 0.35);
      if (q > 0) k.R(170, y - 8, 540 * q, 16, 8, C.accD);
      k.g(826, y, { s: inAt(e, j * 2 + 5) }, function () { k.E(0, 0, 50, 50, C.accD); k.L('M-18-18L18 18M18-18L-18 18', '#FFFFFF', 13); });
    } else tick(k, 826, y, inAt(e, j * 2 + 3));
  })(i);
}
function gauge(k, e) {
  var C = k.C;
  bare(k, 1470);
  o.plant(k, 950, 1490, 1.2, e.t);
  k.E(520, 1520, 380, 36, SHADE);
  k.R(130, 740, 780, 770, 120, C.cabD);
  k.R(160, 770, 720, 710, 100, '#FFFFFF');
  [[180, 60, C.leaf], [240, 60, C.hi], [300, 60, C.accD]].forEach(function (a) {
    k.ctx.beginPath();
    k.ctx.arc(520, 1200, 270, a[0] * Math.PI / 180 + 0.03, (a[0] + a[1]) * Math.PI / 180 - 0.03);
    k.ctx.lineCap = 'butt';
    k.ctx.lineWidth = 74;
    k.ctx.strokeStyle = a[2];
    k.ctx.stroke();
  });
  // jarum naik ke merah lalu turun ke batas aman
  var ang = e.t < 0.7 ? -80 + ease(e.t / 0.7) * 130 : 50 - ease((e.t - 0.7) / 0.7) * 86;
  k.g(520, 1200, { r: ang + Math.sin(e.t * 5) * 1.5 }, function () { k.P('M-18 0L0-250L18 0Z', C.ink); });
  k.E(520, 1200, 44, 44, C.ink);
  [420, 520, 620].forEach(function (x, i) { k.g(0, 0, { a: inAt(e, i + 7) }, function () { coin(k, x, 1360, 1.1, 0); }); });
}
function split(k, e) {
  var C = k.C;
  bare(k, 1450);
  [[220, C.cab], [540, C.acc], [860, C.blue]].forEach(function (j, i) {
    k.E(j[0], 1590, 140, 22, SHADE);
    k.R(j[0] - 130, 1130, 260, 450, 50, 'rgba(230,243,246,0.95)');
    var n = Math.floor(clamp01((e.t - 0.3 - i * 0.2) / 1.4) * [7, 5, 4][i]);
    for (var c = 0; c < n; c++) coin(k, j[0] - 50 + (c % 2) * 100, 1520 - Math.floor(c / 2) * 78, 1, c * 40);
    k.R(j[0] - 118, 1070, 236, 74, 20, j[1]);
    k.g(j[0], 1240, null, function () {
      k.E(0, 0, 68, 68, '#FFFFFF');
      if (i === 0) k.P('M-40 34V-4L0-40L40-4V34Z', j[1]);
      if (i === 1) k.P('M-36-14H36L26 36H-26ZM-26-14Q0-60 26-14Z', j[1]);
      if (i === 2) k.g(0, 2, { s: 0.55 }, function () { k.P(HEART, j[1]); });
    });
    var f = (e.t * 1.1 + i * 0.33) % 1;
    if (e.t < 2.2) coin(k, 540 + (j[0] - 540) * f, 720 + f * f * 300, 1.1, f * 260);
  });
  k.R(420, 640, 240, 110, 16, C.leafL);
  k.E(540, 695, 34, 34, C.leaf);
}
function bills(k, e) {
  var C = k.C;
  room(k, e, 1500);
  o.plant(k, 960, 1520, 1.1, e.t);
  [[290, 1190, -5], [780, 1190, 5], [540, 1250, 0]].forEach(function (b, i) {
    k.g(b[0], b[1], { s: inAt(e, i * 3), r: b[2] }, function () {
      k.R(-170, -270, 350, 560, 16, 'rgba(60,40,20,0.18)');
      paperStrip(k, 0, -280, 340, 550);
      k.R(-170, -280, 340, 60, 6, [C.blue, C.hi, C.acc][i]);
      k.g(0, -110, { s: 1.35 }, function () {
        if (i === 0) k.P('M0-62Q54 6 44 34Q32 66 0 66T-44 34Q-54 6 0-62Z', C.blue);
        if (i === 1) k.P('M14-70L-42 12H-4L-16 70L44-16H4Z', C.hi);
        if (i === 2) { k.P('M-66 0L0-58L66 0Z', C.accD); k.R(-46, -4, 92, 66, 6, C.acc); k.R(-13, 18, 26, 44, 4, '#FFFFFF'); }
      });
      k.R(-110, 50, 220, 20, 10, C.ink);
      k.R(-110, 92, 150, 16, 8, C.cerS);
      k.R(-110, 160, 220, 48, 24, C.cerS);
      k.g(80, 184, { s: 0.7 * inAt(e, i * 2 + 8) }, function () { k.E(0, 0, 50, 50, C.leaf); k.L(CHECK, '#FFFFFF', 14); });
    });
  });
}
function snack(k, e) {
  var C = k.C;
  bare(k, 1450);
  k.E(520, 1600, 420, 36, SHADE);
  put(k, e, 0, 320, 1590, function () { k.P('M-130-420H130L92 0H-92Z', 'rgba(255,255,255,0.7)'); k.P('M-122-330H122L92 0H-92Z', '#C98F5E'); for (var i = 0; i < 7; i++) k.E(-62 + (i % 4) * 40, -30 - Math.floor(i / 4) * 40, 19, 19, C.ink); k.R(-146, -456, 292, 48, 22, C.acc); k.L('M20-440L60-620', C.blue, 24); });
  put(k, e, 2, 610, 1600, function () { k.P('M-120-370L-96-392L-64-370L-32-392L0-370L32-392L64-370L96-392L120-370V0H-120Z', C.accD); k.E(0, -190, 74, 74, C.hi); k.R(-70, -80, 140, 20, 10, '#FFFFFF'); });
  put(k, e, 4, 840, 1600, function () { k.E(0, -90, 100, 90, C.woodD); k.E(0, -104, 90, 70, '#E9A6B9'); k.E(0, -104, 26, 20, C.woodD); for (var i = 0; i < 6; i++) k.g(Math.cos(i) * 56, -104 + Math.sin(i) * 42, { r: i * 50 }, function () { k.R(-9, -3, 18, 6, 3, ['#FFFFFF', C.hi, C.blue][i % 3]); }); });
  for (var c = 0; c < 6; c++) (function (j) {
    var f = (e.t * 0.5 + j * 0.167) % 1;
    k.g(180 + ((j * 263) % 720), 1130 - f * 440, { a: Math.min(1, (1 - f) * 3, f * 6) }, function () { coin(k, 0, 0, 1.1, 0); k.L('M-60 6Q-110-30-96-70M60 6Q110-30 96-70', '#FFFFFF', 12); });
  })(c);
}
function wait(k, e) {
  var C = k.C;
  room(k, e, 1480);
  k.E(430, 1590, 280, 34, SHADE);
  k.g(430, 1580, { s: pop(e.t / 0.5) }, function () {
    k.L('M-90-520Q-90-690 0-690T90-520', C.woodD, 22);
    k.P('M-220-540H220L250 0H-250Z', C.acc);
    k.P('M-220-540H220L226-440H-226Z', C.accD);
    k.g(0, -230, { s: 1.6 }, function () { k.P(HEART, '#FFFFFF'); });
  });
  k.g(790, 1010, { s: inAt(e, 4) }, function () { clockFace(k, 0, 0, 210, ease((e.t - 0.6) / 2) * 360 + 60, ease((e.t - 0.6) / 2) * 1440); });
  k.g(800, 1420, { s: inAt(e, 8) }, function () { k.R(-120, -120, 240, 240, 50, C.cab); k.R(-52, -62, 34, 124, 12, '#FFFFFF'); k.R(18, -62, 34, 124, 12, '#FFFFFF'); });
}

// ---------- hangat & kenangan ----------
function flower(k, x, y, s, color, r) {
  k.g(x, y, { s: s, r: r }, function () { for (var i = 0; i < 6; i++) k.g(0, 0, { r: i * 60 }, function () { k.E(0, -46, 30, 42, color); }); k.E(0, 0, 28, 28, k.C.hi); });
}
function bouquet(k, e) {
  var C = k.C;
  room(k, e, 1520);
  k.E(540, 1640, 260, 32, SHADE);
  var pts = [[540, 800, C.acc], [390, 880, '#FFFFFF'], [690, 880, C.hiD], [310, 1020, C.blue], [770, 1020, C.accD], [470, 980, C.accD], [620, 990, C.blue]];
  pts.forEach(function (p) { k.L('M540 1420Q' + (540 + p[0]) / 2 + ' ' + (p[1] + 260) + ' ' + p[0] + ' ' + p[1], C.leafD, 13); });
  [[420, 1130, -40], [660, 1130, 40], [540, 1110, 0]].forEach(function (l) { k.g(l[0], l[1], { r: l[2] }, function () { k.E(0, 0, 40, 96, C.leaf); }); });
  pts.forEach(function (p, i) { flower(k, p[0], p[1], 1.25 * inAt(e, i, 0.14), p[2], Math.sin(e.t * 1.6 + i) * 8); });
  k.P('M300 1130Q540 1250 780 1130L620 1630H460Z', C.hiL);
  k.P('M300 1130Q420 1190 540 1196L500 1630H460Z', C.hi);
  k.R(440, 1390, 200, 54, 20, C.accD);
  k.g(540, 1416, { r: Math.sin(e.t * 2) * 3 }, function () { k.P('M0 0Q-90-80-120-20T0 0Q90-80 120-20T0 0Z', C.acc); k.L('M-6 6L-60 110M6 6L60 110', C.acc, 18); });
}
function balloons(k, e) {
  var C = k.C;
  bare(k, 1500);
  [[300, 930, C.acc], [780, 900, C.blue], [450, 760, C.hi], [640, 800, C.cab], [540, 960, C.accD]].forEach(function (b, i) {
    var y = b[1] + Math.sin(e.t * 1.5 + i) * 16 + (1 - inAt(e, i)) * 500;
    k.L('M540 1440Q' + (b[0] + 20) + ' ' + Math.round(y + 330) + ' ' + b[0] + ' ' + Math.round(y + 120), 'rgba(90,70,50,0.55)', 5);
    k.g(b[0], y, { r: Math.sin(e.t * 1.5 + i) * 4 }, function () { k.E(0, 0, 100, 122, b[2]); k.P('M-16 134L0 114L16 134Z', b[2]); k.L('M-52-34Q-44-78-10-88', 'rgba(255,255,255,0.6)', 14); });
  });
  // balon terikat pada keranjang bunga
  k.E(540, 1650, 280, 30, SHADE);
  k.g(540, 1645, null, function () {
    o.basket(k, 0, 0, 1.1, false);
    [[-130, -270, C.acc], [-45, -300, C.hi], [50, -290, C.blue], [135, -265, C.acc]].forEach(function (f, i) { k.L('M' + f[0] * 0.6 + '-180L' + f[0] + ' ' + f[1], C.leafD, 9); k.g(f[0], f[1], { s: inAt(e, 3 + i) }, function () { for (var n = 0; n < 5; n++) k.g(0, 0, { r: n * 72 }, function () { k.E(0, -24, 19, 25, f[2]); }); k.E(0, 0, 16, 16, '#FFFFFF'); }); });
    o.basket(k, 0, 0, 1.1, true);
  });
}
function album(k, e) {
  var C = k.C;
  room(k, e, 1420);
  o.cup(k, 950, 1460, 0, C.acc, false, 1.3);
  k.E(540, 1640, 470, 40, SHADE);
  k.g(540, 1260, { s: pop(e.t / 0.5) }, function () {
    k.R(-460, -320, 920, 680, 30, C.cabD);
    k.R(-436, -300, 430, 640, 12, '#FFFBF0');
    k.R(6, -300, 430, 640, 12, '#FFFFFF');
    k.R(-10, -310, 20, 660, 8, C.cab);
  });
  [[330, 1090, 0, -4], [330, 1420, 1, 3], [750, 1100, 2, 4], [750, 1430, 3, -3]].forEach(function (s, i) { k.g(0, 0, { a: clamp01((e.t - 0.4 - i * 0.28) * 5) }, function () { snapshot(k, s[0], s[1], 0.92, s[3], s[2]); }); });
}
function piles(k, e) {
  var C = k.C;
  bare(k, 1440);
  windowPane(k, 60, 660, e);
  [[230, 4, C.acc], [545, 3, C.blue], [860, 2, C.cab]].forEach(function (p, i) {
    var q = inAt(e, i * 2);
    k.E(p[0], 1580, 150, 22, SHADE);
    k.g(p[0], 1570, { s: q }, function () {
      var w = 270 - i * 34;
      for (var r = 0; r < p[1]; r++) { k.R(-w / 2, -76 - r * 82, w, 74, 24, r % 2 ? '#FFFFFF' : p[2]); k.R(-w / 2, -40 - r * 82, w, 9, 4, 'rgba(0,0,0,0.12)'); }
      k.g(0, -p[1] * 82 - 44, { s: 1.15 - i * 0.16 }, function () { o.shirt(k, 0, -80, 1, p[2], 0); });
      k.g(w / 2 - 10, -60, { r: 14 + Math.sin(e.t * 2 + i) * 6 }, function () { k.R(-34, 0, 80, 110, 12, C.hiL); k.E(6, 20, 9, 9, C.woodD); label(k, e, String(i + 1), 6, 68, 58, C.accD); });
    });
  });
}
function key(k, e) {
  var C = k.C;
  wall(k, false, false);
  k.R(130, 600, 820, 1320, 20, C.cabD);
  k.R(170, 640, 740, 1280, 12, C.cab);
  k.R(240, 710, 600, 330, 14, C.cabL);
  k.R(240, 1540, 600, 330, 14, C.cabL);
  k.R(580, 1120, 230, 350, 50, C.hiD);
  k.E(695, 1210, 66, 66, C.hi);
  k.E(695, 1380, 26, 26, C.ink);
  k.P('M683 1380H707L716 1440H674Z', C.ink);
  var go = ease(e.t / 0.6);
  k.g(695 - (1 - go) * 420, 1386, { r: ease((e.t - 0.75) / 0.4) * 80 }, function () {
    k.R(-250, -13, 260, 26, 10, C.steel);
    k.O(-310, 0, 58, C.steel, 26);
    k.R(-60, 10, 20, 34, 4, C.steel);
    k.R(-24, 10, 20, 26, 4, C.steel);
  });
  k.g(330, 1200, { s: 1.7 * inAt(e, 7) }, function () { k.E(0, 0, 60, 60, C.leaf); k.L(CHECK, '#FFFFFF', 14); });
}

// ---------- pesan & waktu ----------
function flood(k, e) {
  var C = k.C;
  bare(k, 1580);
  var cs = ['#FFFFFF', C.hiL, C.cabL, '#FFFFFF', C.acc];
  for (var i = 0; i < 15; i++) (function (j) {
    var q = clamp01((e.t - j * 0.09) / 0.35);
    if (q <= 0) return;
    var row = Math.floor(j / 3);
    k.g(230 + (j % 3) * 300 + (row % 2) * 50, 1500 - row * 172 - (1 - ease(q)) * 420 + Math.sin(e.t * 2 + j) * 4, { r: Math.sin(j * 2.1) * 7, a: q * 3 }, function () {
      k.R(-150, -70, 300, 136, 44, 'rgba(60,40,20,0.14)');
      k.R(-154, -78, 300, 136, 44, cs[j % 5]);
      k.R(-116, -38, 190 - (j % 3) * 30, 18, 9, j % 5 === 4 ? '#FFFFFF' : C.steel);
      k.R(-116, -4, 120, 16, 8, j % 5 === 4 ? 'rgba(255,255,255,0.7)' : C.cerS);
    });
  })(i);
  k.g(800, 800, { s: inAt(e, 10) * (1 + Math.sin(e.t * 7) * 0.05) }, function () { k.R(-130, -72, 260, 144, 72, C.accD); label(k, e, '99+', 0, 6, 92, '#FFFFFF'); });
}
function clock(k, e) {
  var C = k.C;
  bare(k, 1580);
  o.plant(k, 920, 1600, 1.1, e.t);
  o.toy(k, 170, 1610, 1.6, 'book');
  k.g(540, 1090, null, function () {
    clockFace(k, 0, 0, 380, 118, ease(e.t / 1.1) * 360);
    k.g(0, 0, { a: ease((e.t - 0.9) / 0.4) * 0.6 }, function () { k.P('M0 0L152-262A304 304 0 0 1 304 0Z', C.hi); });
    k.g(250, -250, { s: 1.4 * inAt(e, 7) }, function () { k.E(0, 0, 62, 62, C.leaf); k.L(CHECK, '#FFFFFF', 14); });
  });
}
function alarm(k, e) {
  var C = k.C;
  room(k, Object.assign({}, e, { night: false }), 1420);
  o.cup(k, 170, 1470, 0, C.blue, false, 1.4);
  var shake = Math.sin(e.t * 46) * 5 * (e.t % 1.4 < 0.7 ? 1 : 0);
  k.E(580, 1540, 290, 34, SHADE);
  k.g(580, 1210, { r: shake }, function () {
    k.L('M-150 230L-200 320M150 230L200 320', C.woodD, 34);
    k.g(-170, -250, { r: -32 }, function () { k.P('M-90 20A90 90 0 0 1 90 20Z', C.hi); });
    k.g(170, -250, { r: 32 }, function () { k.P('M-90 20A90 90 0 0 1 90 20Z', C.hi); });
    k.R(-12, -330, 24, 90, 8, C.steelD);
    clockFace(k, 0, 0, 280, 150, 60);
  });
  if (shake) [-1, 1].forEach(function (s) { k.g(580 + s * 360, 1010, { sx: s }, function () { k.L('M0-60Q44 0 0 60M46-90Q108 0 46 90', C.accD, 14); }); });
}
function storm(k, e) {
  var C = k.C;
  wall(k, false, false);
  var calm = ease((e.p - 0.42) / 0.3);
  k.g(640, 940 - calm * 60, { a: calm }, function () { for (var i = 0; i < 12; i++) k.g(0, 0, { r: i * 30 + e.t * 8 }, function () { k.R(-9, -270, 18, 70, 9, C.hi); }); k.E(0, 0, 170, 170, C.hi); });
  k.g(0, 0, { a: 1 - calm }, function () { for (var i = 0; i < 14; i++) k.g(210 + ((i * 173) % 680), 1190 + ((e.t * 700 + i * 97) % 380), { r: 12 }, function () { k.R(-4, 0, 8, 54, 4, C.blue); }); });
  if (calm < 0.3 && e.t % 0.9 < 0.5) k.P('M560 1120L440 1340H540L480 1540L690 1270H580L650 1120Z', C.hi);
  cloud(k, 540 - calm * 130, 1050, 2.05, calm > 0.5 ? '#FFFFFF' : '#7C8799');
  cloud(k, 330 - calm * 140, 1120, 1.1, calm > 0.5 ? '#EEF3F5' : '#5F6A7D');
  k.P('M0 1640Q270 1560 540 1630T1080 1600V1920H0Z', C.leaf);
}
function pause(k, e) {
  var C = k.C;
  bare(k, 1600);
  var n = e.count || 3;
  var left = Math.max(1, n - Math.floor(clamp01(e.p) * n));
  k.E(540, 1090, 390, 390, C.cabD);
  k.E(540, 1090, 344, 344, '#FFFFFF');
  k.ctx.beginPath();
  k.ctx.arc(540, 1090, 367, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(e.p));
  k.ctx.strokeStyle = C.hi;
  k.ctx.lineWidth = 46;
  k.ctx.stroke();
  var beat = (clamp01(e.p) * n) % 1;
  k.g(540, 1100, { s: 1 + Math.max(0, 0.16 - beat * 0.5) }, function () { label(k, e, String(left), 0, 0, 380, C.accD); });
  o.plant(k, 130, 1620, 1.1, e.t);
  o.plant(k, 950, 1620, 1.1, e.t + 1);
}
function volume(k, e) {
  var C = k.C;
  bare(k, 1600);
  var low = ease((e.t - 0.4) / 1.2);
  k.R(130, 700, 820, 860, 90, C.cabD);
  k.R(160, 730, 760, 800, 70, C.cer);
  for (var i = 0; i < 9; i++) {
    var h = (60 + Math.abs(Math.sin(i * 1.3 + e.t * 5)) * 190) * (1 - low * 0.72);
    k.R(222 + i * 74, 910 - h / 2, 40, h, 20, i % 2 ? C.acc : C.hi);
  }
  for (var d = 0; d < 11; d++) k.g(540, 1310, { r: -130 + d * 26 }, function () { k.R(-7, -216, 14, 36, 7, d / 10 <= 0.9 - low * 0.65 ? C.accD : C.steel); });
  k.E(540, 1318, 160, 160, 'rgba(60,40,20,0.25)');
  k.E(540, 1310, 156, 156, C.cab);
  k.g(540, 1310, { r: 104 - low * 169 }, function () { k.R(-12, -138, 24, 74, 12, '#FFFFFF'); });
}
function candle(k, e) {
  var C = k.C;
  room(k, Object.assign({}, e, { night: true }), 1430);
  k.E(540, 1000, 420, 330, 'rgba(255,220,140,0.16)');
  [[330, 240, C.acc], [540, 380, C.cer], [740, 180, C.hiL]].forEach(function (c, i) {
    k.E(c[0], 1570, 116, 22, SHADE);
    k.R(c[0] - 88, 1560 - c[1], 176, c[1], 26, c[2]);
    k.E(c[0], 1566 - c[1], 82, 20, 'rgba(255,255,255,0.5)');
    k.R(c[0] - 4, 1520 - c[1], 8, 48, 3, C.ink);
    k.g(c[0], 1516 - c[1], { s: inAt(e, i * 2), sy: 1 + Math.sin(e.t * 8 + i * 2) * 0.1, r: Math.sin(e.t * 3 + i) * 5 }, function () { k.E(0, -40, 84, 84, 'rgba(255,220,140,0.25)'); k.P('M0-112Q50-40 34-6Q22 18 0 18T-34-6Q-50-40 0-112Z', C.hi); k.P('M0-60Q22-20 14-2Q8 10 0 10T-14-2Q-22-20 0-60Z', '#FFF6D8'); });
  });
  o.cup(k, 940, 1490, 0, C.blue, false, 1.5);
  o.steam(k, 940, 1330, 1, e.t);
}
function template(k, e) {
  var C = k.C;
  bare(k, 1580);
  o.plant(k, 960, 1600, 1.1, e.t);
  var n = Math.max(2, Math.min(5, e.count || 3));
  for (var i = 0; i < n; i++) (function (j) {
    k.g(540, 760 + (j + 0.5) * (800 / n) - 60, { s: inAt(e, j * 3) * (n > 4 ? 0.72 : n > 3 ? 0.86 : 1), r: j % 2 ? 1.5 : -1.5 }, function () {
      k.R(-390, -92, 800, 200, 40, 'rgba(60,40,20,0.15)');
      k.R(-400, -104, 800, 200, 40, j % 2 ? C.hiL : '#FFFFFF');
      k.E(-300, -4, 56, 56, [C.acc, C.blue, C.cab, C.accD, C.leaf][j]);
      label(k, e, String(j + 1), -300, 0, 68, '#FFFFFF');
      var q = ease((e.t - 0.5 - j * 0.4) / 0.5);
      k.R(-210, -44, (510 - j * 50) * q, 24, 12, C.ink);
      k.R(-210, 8, (380 - (j % 2) * 90) * q, 20, 10, C.steel);
    });
  })(i);
}

// ---------- ruangan rapi versi lain ----------
function nook(k, e) {
  var C = k.C;
  wall(k, false, false);
  floor(k, 1540);
  k.R(180, 720, 720, 860, 20, C.woodD);
  [[204, 744], [564, 744], [204, 1024], [564, 1024], [204, 1304], [564, 1304]].forEach(function (c, i) {
    k.R(c[0], c[1], 312, 252, 8, i % 3 === 1 ? C.woodL : C.wood);
    k.g(c[0] + 156, c[1] + 246, { s: inAt(e, i, 0.12) }, function () {
      if (i === 0) [[-110, 170, C.acc], [-66, 200, C.cab], [-22, 150, C.hi], [22, 186, C.blue]].forEach(function (b) { k.R(b[0], -b[1], 38, b[1], 5, b[2]); });
      if (i === 1) o.plant(k, 0, 0, 0.95, e.t);
      if (i === 2 || i === 5) { k.R(-116, -150, 232, 150, 20, i === 2 ? C.hi : C.acc); k.R(-40, -108, 80, 30, 14, 'rgba(255,255,255,0.8)'); }
      if (i === 3) { k.R(-80, -190, 160, 180, 8, C.cabD); k.R(-62, -172, 124, 144, 2, '#FFFFFF'); k.g(0, -98, { s: 0.7 }, function () { k.P(HEART, C.accD); }); }
      if (i === 4) o.folded(k, 0, 0, 210, 3, [C.blue, '#FFFFFF', C.cabL]);
    });
  });
  if (e.t > 0.9) o.sparkles(k, e.t, [[120, 820, 34], [960, 960, 38], [930, 1420, 30]]);
}
function hob(k, e) {
  var C = k.C;
  wall(k, false, true);
  k.R(140, 690, 800, 20, 10, C.steelD);
  [[230, C.accD], [380, C.steelD], [700, C.hi], [850, C.blue]].forEach(function (u, i) { k.g(u[0], 706, { r: Math.sin(e.t * 1.6 + i) * 3 }, function () { k.R(-7, 0, 14, 150, 7, C.woodD); if (i % 2) k.E(0, 180, 46, 56, u[1]); else k.R(-44, 140, 88, 100, 20, u[1]); }); });
  table(k, 1360);
  k.R(210, 1330, 660, 44, 16, C.ink);
  k.g(540, 1330, null, function () {
    k.L('M-130-200Q0-380 130-200', C.woodD, 26);
    k.P('M-190 0Q-210-200-100-230H100Q210-200 190 0Z', C.acc);
    k.L('M170-120Q250-130 270-210', C.acc, 40);
    k.E(0, -236, 104, 24, C.accD);
    k.E(0, -262, 22, 22, C.hi);
    k.L('M-130-60Q-134-150-80-180', 'rgba(255,255,255,0.6)', 18);
  });
  o.steam(k, 830, 1080, 1.1, e.t);
  o.plant(k, 960, 1380, 1.1, e.t);
  [330, 540, 750].forEach(function (x) { k.E(x, 1480, 46, 46, C.cer); k.R(x - 6, 1444, 12, 40, 6, C.ink); });
  o.sparkles(k, e.t, [[180, 1180, 36, '#FFFFFF'], [420, 960, 26, '#FFFFFF'], [760, 940, 30, '#FFFFFF']]);
}
function pages(k, e) {
  var C = k.C;
  room(k, e, 1420);
  o.plant(k, 950, 1440, 1.2, e.t);
  k.E(500, 1610, 380, 40, SHADE);
  openBook(k, 500, 1500, 1.15, 1);
  k.g(500, 1180, { s: 1.5 * inAt(e, 2) }, function () { k.P('M-70-150H70V130L0 74L-70 130Z', C.acc); label(k, e, String(e.count || 1), 0, -34, 130, '#FFFFFF'); });
}

export var SCENE_RECIPES = {
  steps: steps, route: route, weekline: weekline, balance: balance, duty: duty, slots: slots, review: review, podium: podium, spotlight: spotlight, pile: pile, reminder: reminder,
  lamp: lamp, moon: moon, toybox: toybox, costume: costume, idea: idea, gradcap: gradcap, menu: menu, plate: plate, cleanplate: cleanplate, jars: jars,
  receipt: receipt, crossout: crossout, gauge: gauge, split: split, bills: bills, snack: snack, wait: wait, bouquet: bouquet, balloons: balloons, album: album, piles: piles, key: key,
  flood: flood, clock: clock, alarm: alarm, storm: storm, pause: pause, volume: volume, candle: candle, template: template, nook: nook, hob: hob, pages: pages
};
