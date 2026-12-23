// Gambar musiman: libur sekolah, Ramadhan, dan Lebaran. Hanya benda dan
// tempat; tidak ada orang, hewan, atau tulisan ayat.
import * as o from './objects.js';
import {floor, table, wall, windowPane} from './places.js';
import {clamp01, ease, pop} from './pen.js';
import {HEART, SHADE, coin, inAt, put, room} from './recipes-life.js';

var LEAF = 'M0 30C-34 4-24-40 0-58C24-40 34 4 0 30Z';

function outdoor(k, e, y) {
  var C = k.C;
  wall(k, false, false);
  k.E(850, 740, 82 + Math.sin(e.t * 1.6) * 4, 82 + Math.sin(e.t * 1.6) * 4, C.hi);
  puff(k, 250 + Math.sin(e.t * 0.5) * 24, 780, 0.9);
  puff(k, 640 - Math.sin(e.t * 0.5) * 20, 700, 0.6);
  k.P('M0 ' + (y - 130) + 'Q260 ' + (y - 260) + ' 560 ' + (y - 120) + 'T1080 ' + (y - 170) + 'V1920H0Z', C.leafL);
  k.P('M0 ' + y + 'Q300 ' + (y - 60) + ' 620 ' + y + 'T1080 ' + (y - 20) + 'V1920H0Z', C.leaf);
}
function puff(k, x, y, s) {
  k.g(x, y, { s: s, a: 0.92 }, function () { k.P('M-150 50Q-190 50-190 10Q-190-34-140-36Q-130-104-54-104Q-14-150 44-124Q80-110 90-70Q160-80 168-10Q172 50 120 50Z', '#FFFFFF'); });
}
function tree(k, x, y, s, t) {
  var C = k.C;
  k.g(x, y, { s: s }, function () {
    k.R(-22, -230, 44, 230, 12, C.woodD);
    k.g(0, -230, { r: Math.sin(t * 1.2 + x) * 1.6 }, function () { k.E(-80, -70, 110, 100, C.leafD); k.E(80, -70, 110, 100, C.leafD); k.E(0, -150, 130, 120, C.leaf); k.E(-36, -180, 40, 28, C.leafL); });
  });
}
function nightSky(k, e, warm) {
  var C = k.C;
  k.R(0, 0, 1080, 1920, 0, C.dark ? C.wall : warm ? '#3A3566' : '#23365E');
  for (var i = 0; i < 16; i++) k.g(60 + ((i * 263) % 980), 620 + ((i * 197) % 560), { s: 0.5 + 0.35 * Math.sin(e.t * 2 + i) }, function () { o.spark(k, 0, 0, 22, '#F7E7B4'); });
}
function crescent(k, x, y, s) {
  k.g(x, y, { s: s, r: -24 }, function () { k.P('M110-102A150 150 0 1 0 110 102A118 118 0 1 1 110-102Z', '#F7E3A1'); });
}
// Masjid: kubah, dua menara, pintu lengkung.
function masjid(k, x, y, s, body, dome, glow) {
  k.g(x, y, { s: s }, function () {
    [-1, 1].forEach(function (d) {
      k.R(d * 330 - 36, -560, 72, 560, 8, body);
      k.R(d * 330 - 50, -430, 100, 22, 8, dome);
      k.P('M' + (d * 330 - 44) + '-560Q' + (d * 330 - 44) + '-620 ' + d * 330 + '-690Q' + (d * 330 + 44) + '-620 ' + (d * 330 + 44) + '-560Z', dome);
      k.R(d * 330 - 12, -520, 24, 56, 12, glow);
    });
    k.R(-250, -300, 500, 300, 10, body);
    k.P('M-190-300Q-230-440-90-510Q-20-548 0-610Q20-548 90-510Q230-440 190-300Z', dome);
    k.R(-4, -680, 8, 74, 4, dome);
    k.g(2, -700, { s: 0.18, r: -20 }, function () { k.P('M110-102A150 150 0 1 0 110 102A118 118 0 1 1 110-102Z', '#F7E3A1'); });
    k.P('M-64 0V-130Q-64-190 0-226Q64-190 64-130V0Z', glow);
    [-160, 160].forEach(function (w) { k.P('M' + (w - 34) + '-70V-150Q' + (w - 34) + '-186 ' + w + '-208Q' + (w + 34) + '-186 ' + (w + 34) + '-150V-70Z', glow); });
  });
}
function lantern(k, x, top, len, s, color, t, lit) {
  k.g(x, top, { r: Math.sin(t * 1.4 + x) * 3 }, function () {
    k.R(-3, 0, 6, len, 0, k.C.hiD);
    k.g(0, len, { s: s }, function () {
      if (lit) k.E(0, 130, 150, 160, 'rgba(255,220,130,' + (0.16 + 0.05 * Math.sin(t * 5)).toFixed(3) + ')');
      k.O(0, 4, 18, k.C.hiD, 8);
      k.P('M-62 70Q-50 24 0 16Q50 24 62 70Z', k.C.hiD);
      k.P('M-70 70H70L52 210H-52Z', color);
      k.P('M-44 88H44L34 192H-34Z', lit ? '#FFF1BF' : k.C.cerS);
      k.g(0, 156, { sy: 1 + Math.sin(t * 9 + x) * 0.12 }, function () { k.P('M0-40Q26 0 0 22Q-26 0 0-40Z', '#F2A03D'); });
      k.L('M0 88V120', color, 7);
      k.R(-60, 208, 120, 22, 10, k.C.hiD);
      k.E(0, 242, 12, 12, k.C.hiD);
    });
  });
}
function ketupat(k, x, y, s, r) {
  k.g(x, y, { s: s, r: r || 0 }, function () {
    k.L('M0-120Q-30-190 10-250M-8 116Q-60 170-46 230M8 116Q50 176 90 210M0 118Q10 180-4 240', '#8DB04A', 15);
    k.g(0, 0, { r: 45 }, function () {
      k.R(-88, -88, 176, 176, 14, '#5E8A33');
      for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) k.R(-82 + a * 42, -82 + b * 42, 37, 37, 5, (a + b) % 2 ? '#A9C95A' : '#7FA83F');
    });
  });
}
function dateBowl(k, x, y, s) {
  k.g(x, y, { s: s }, function () {
    k.E(0, 6, 190, 26, SHADE);
    k.E(0, -118, 150, 40, '#5A2F17');
    [[-110, -120, 24], [-40, -134, -14], [36, -132, 18], [108, -120, -22], [-70, -168, -8], [4, -178, 12], [76, -166, 28], [-26, -214, -20], [42, -212, 8]].forEach(function (d, i) {
      k.g(d[0], d[1], { r: d[2] }, function () { k.E(0, 0, 44, 27, i % 2 ? '#6B3A1E' : '#82481F'); k.L('M-24-8Q-4-18 18-10', 'rgba(255,255,255,0.35)', 7); k.E(-40, 0, 7, 9, '#C99A5B'); });
    });
    k.P('M-180-124Q0-70 180-124Q172 0 60 0H-60Q-172 0-180-124Z', k.C.acc);
    k.L('M-178-120Q0-66 178-120', k.C.cer, 14);
  });
}
// Sajadah: motif lengkung polos, tanpa tulisan.
function rug(k, x, y, s, color) {
  k.g(x, y, { s: s }, function () {
    for (var i = 0; i < 9; i++) { k.R(-146 + i * 34, -330, 12, 24, 3, k.C.cer); k.R(-146 + i * 34, 306, 12, 24, 3, k.C.cer); }
    k.R(-160, -310, 320, 620, 10, color);
    k.R(-138, -288, 276, 576, 6, k.C.hi);
    k.R(-126, -276, 252, 552, 4, color);
    k.P('M-96 250V-110Q-96-190 0-256Q96-190 96-110V250Z', 'rgba(255,255,255,0.28)');
    k.L('M-96 250V-110Q-96-190 0-256Q96-190 96-110V250Z', k.C.hi, 9);
    k.R(-3, -200, 6, 70, 2, k.C.hi);
    k.P('M-30-130H30L20-70H-20Z', k.C.hi);
    [60, 150].forEach(function (d) { k.g(0, d, { r: 45 }, function () { k.R(-24, -24, 48, 48, 5, k.C.hi); }); });
  });
}
function ricebag(k, x, y, s, open) {
  var C = k.C;
  k.g(x, y, { s: s }, function () {
    k.E(0, 4, 230, 28, SHADE);
    if (open) { k.E(0, -386, 150, 40, '#FFFDF4'); k.P('M-130-386Q0-480 130-386Z', '#FFFDF4'); }
    k.P('M-160-390Q0-340 160-390Q236-190 200-20Q190 0 160 0H-160Q-190 0-200-20Q-236-190-160-390Z', '#EBD9B4');
    k.P('M-160-390Q0-340 160-390L172-346Q0-296-172-346Z', '#D7BF90');
    if (!open) { k.P('M-120-380Q-150-470-90-480Q0-440 90-480Q150-470 120-380Q0-340-120-380Z', '#EBD9B4'); k.R(-124, -400, 248, 26, 12, C.accD); }
    k.E(0, -180, 92, 92, '#FFFFFF');
    k.L('M0-120V-230M0-150Q-46-156-52-196M0-150Q46-156 52-196M0-190Q-34-196-40-230M0-190Q34-196 40-230', C.leafD, 12);
  });
}
function grains(k, e, x, top, bottom, n) {
  for (var i = 0; i < n; i++) (function (j) {
    var f = (e.t * 0.9 + j / n) % 1;
    k.g(x + ((j * 37) % 56) - 28, top + f * f * (bottom - top), { r: j * 40, a: Math.min(1, (1 - f) * 5, f * 8) }, function () { k.E(0, 0, 16, 10, '#D9C08A'); k.E(0, 0, 13, 7, '#FFFDF4'); });
  })(i);
}
function backMoon(k, x, y) {
  // Jendela malam: tanda sahur atau malam tanpa perlu tulisan.
  k.R(x, y, 330, 370, 18, k.C.cer);
  k.R(x + 22, y + 22, 286, 326, 8, '#23365E');
  crescent(k, x + 210, y + 140, 0.42);
  [[80, 90], [120, 220], [240, 270], [66, 300]].forEach(function (s, i) { o.spark(k, x + s[0], y + s[1], 14 + (i % 2) * 6, '#F7E7B4'); });
  k.R(x + 158, y + 22, 14, 326, 0, k.C.cer);
  k.R(x + 22, y + 174, 286, 14, 0, k.C.cer);
  k.R(x - 18, y + 362, 366, 28, 10, k.C.cerS);
}

// ---------- libur sekolah ----------
function schoolgate(k, e) {
  var C = k.C;
  outdoor(k, e, 1430);
  k.R(200, 960, 680, 480, 8, C.cer);
  k.P('M160 970L540 760L920 970Z', C.accD);
  k.E(540, 890, 44, 44, C.cer);
  k.L('M540 890V862M540 890H560', C.ink, 7);
  for (var i = 0; i < 4; i++) { var x = i < 2 ? 240 + i * 100 : 660 + (i - 2) * 100; k.R(x, 1040, 72, 110, 6, C.blue); k.R(x + 32, 1040, 8, 110, 0, C.cer); k.R(x, 1220, 72, 110, 6, C.blue); k.R(x + 32, 1220, 8, 110, 0, C.cer); }
  k.R(455, 1150, 170, 290, 8, C.woodD);
  // pagar tertutup
  k.P('M420 1450H660L760 1920H320Z', C.topL);
  var shut = ease(e.t / 0.6);
  [-1, 1].forEach(function (d) {
    k.g(540 + d * 430, 1660, null, function () { k.R(-34, -330, 68, 340, 8, C.accD); k.R(-44, -356, 88, 34, 10, C.acc); });
    k.g(540 + d * (396 - 396 * shut * 0.5), 1650, { sx: 0.4 + 0.6 * shut }, function () { for (var b = 0; b < 6; b++) k.R(-190 + b * 68, -290, 18, 290, 6, C.steelD); k.R(-196, -260, 392, 20, 6, C.steelD); k.R(-196, -60, 392, 20, 6, C.steelD); });
  });
  k.g(540, 1420, { r: Math.sin(e.t * 2.2) * 4, s: inAt(e, 4) }, function () {
    k.L('M-90 10L0-50L90 10', C.woodD, 8);
    k.R(-150, 10, 300, 150, 18, C.hi);
    k.R(-134, 26, 268, 118, 10, '#FFFFFF');
    k.E(-60, 84, 34, 34, C.hi);
    for (var r = 0; r < 8; r++) k.g(-60, 84, { r: r * 45 + e.t * 20 }, function () { k.R(-4, -56, 8, 16, 4, C.hi); });
    k.P('M10 116Q30 60 60 84T116 116Z', C.leaf);
  });
}
function kite(k, e) {
  var C = k.C;
  outdoor(k, e, 1500);
  tree(k, 150, 1500, 1, e.t);
  var x = 620 + Math.sin(e.t * 1.1) * 60;
  var y = 940 + Math.cos(e.t * 1.4) * 40;
  k.L('M' + Math.round(x) + ' ' + Math.round(y + 180) + 'Q560 1380 420 1560', 'rgba(90,70,50,0.6)', 6);
  k.g(x, y, { r: 14 + Math.sin(e.t * 1.6) * 8, s: pop(e.t / 0.6) }, function () {
    k.P('M0-220L160-20L0 200L-160-20Z', C.acc);
    k.P('M0-220L160-20H0Z', C.hi);
    k.P('M0 200L-160-20H0Z', C.blue);
    k.L('M0-220V200M-160-20H160', C.woodD, 9);
    var s = Math.sin(e.t * 5) * 24;
    k.L('M0 200Q' + (40 + s) + ' 280 0 340T' + (20 - s) + ' 470', C.accD, 9);
    [270, 350, 430].forEach(function (d, i) { k.g(i % 2 ? 4 : 16, d, { r: s }, function () { k.P('M0 0L-34-18V18ZM0 0L34-18V18Z', [C.hi, C.blue, C.acc][i]); }); });
  });
  k.g(420, 1580, null, function () { k.E(0, 10, 90, 16, SHADE); k.R(-64, -46, 128, 56, 14, C.woodD); k.R(-44, -60, 88, 84, 10, C.hiL); k.L('M-40-40H40M-40-22H40M-40-4H40', C.wood, 6); });
}
function tent(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, Object.assign({}, e, { night: true }));
  floor(k, 1440);
  k.L('M430 700Q600 790 780 720T1080 740', C.steelD, 6);
  [[470, 730], [560, 762], [650, 762], [740, 734], [830, 716], [920, 726], [1010, 738]].forEach(function (p, i) { k.E(p[0], p[1] + 22, 17, 21, i % 2 ? C.hi : C.acc); k.g(0, 0, { a: 0.2 + 0.15 * Math.sin(e.t * 4 + i) }, function () { k.E(p[0], p[1] + 22, 38, 42, C.hiL); }); });
  k.E(540, 1640, 440, 44, SHADE);
  k.g(540, 1630, { s: pop(e.t / 0.55) }, function () {
    k.L('M0-680L-40-740M0-680L40-740', C.woodD, 20);
    k.P('M0-690L400 0H-400Z', C.acc);
    k.P('M0-690L400 0H250Z', C.accD);
    for (var i = 0; i < 4; i++) k.P('M0-690L' + (-400 + i * 100) + ' 0H' + (-360 + i * 100) + 'Z', 'rgba(255,255,255,0.35)');
    k.P('M0-520L170 0H-170Z', '#4A3A33');
    k.P('M0-430L130 0H-130Z', '#FFE2A0');
    k.P('M0-520L-170 0H-240Q-150-240 0-520ZM0-520L170 0H240Q150-240 0-520Z', C.cer);
    k.R(-120, -44, 240, 44, 20, C.blue);
    k.R(-60, -84, 120, 46, 22, '#FFFFFF');
  });
  o.sparkles(k, e.t, [[210, 1160, 32], [900, 1060, 36]]);
}
function blankets(k, e) {
  var C = k.C;
  room(k, e, 1480);
  k.E(540, 1640, 380, 40, SHADE);
  [[C.blue, 640], [C.hi, 600], [C.cabL, 620]].forEach(function (b, i) {
    var q = clamp01((e.t - 0.2 - i * 0.18) / 0.35);
    if (q > 0) k.g(540, 1630 - i * 112 - (1 - ease(q)) * 340, { a: q * 3 }, function () { k.R(-b[1] / 2, -108, b[1], 104, 44, b[0]); k.R(-b[1] / 2, -62, b[1] - 40, 12, 6, 'rgba(0,0,0,0.12)'); for (var j = 0; j < 5; j++) k.E(-220 + j * 110, -82, 12, 12, 'rgba(255,255,255,0.7)'); });
  });
  [[430, 1240, C.acc, -8], [650, 1230, '#FFFFFF', 9]].forEach(function (p, i) {
    var q = clamp01((e.t - 0.8 - i * 0.2) / 0.35);
    if (q > 0) k.g(p[0], p[1] - (1 - ease(q)) * 300, { r: p[3], a: q * 3 }, function () { k.P('M-190-110Q0-150 190-110Q160 0 190 110Q0 140-190 110Q-160 0-190-110Z', p[2]); k.L('M-150-80Q0-108 150-80', 'rgba(0,0,0,0.12)', 9); k.g(0, 6, { s: 0.7 }, function () { k.P(HEART, i ? C.acc : '#FFFFFF'); }); });
  });
}
function flashlight(k, e) {
  var C = k.C;
  k.R(0, 0, 1080, 1920, 0, C.dark ? C.wall : '#2A2F52');
  var on = clamp01((e.t - 0.35) * 5);
  k.g(0, 0, { a: on * (0.42 + Math.sin(e.t * 3) * 0.03) }, function () { k.P('M330 1330L800-20H1500V1260L400 1430Z', '#FFE8A3'); });
  table(k, 1500);
  k.E(300, 1580, 240, 28, SHADE);
  k.g(330, 1420, { r: -38 }, function () {
    k.R(-250, -56, 270, 112, 26, C.acc);
    for (var i = 0; i < 4; i++) k.R(-220 + i * 34, -56, 12, 112, 4, C.accD);
    k.R(-60, -76, 44, 30, 10, C.hi);
    k.P('M10-60L100-104V104L10 60Z', C.accD);
    k.E(102, 0, 26, 104, on ? '#FFF6D2' : C.steel);
  });
  put(k, e, 4, 640, 1590, function () { k.P('M-120-230L120-230L92 0H-92Z', C.cer); [-80, -26, 28].forEach(function (x) { k.P('M' + x + '-230h32l-6 230h-24Z', C.acc); }); [[-90, -250], [-40, -276], [14, -262], [66, -280], [96, -246], [-10, -304], [40, -308], [-62, -300]].forEach(function (p) { k.E(p[0], p[1], 36, 32, '#FFF3CF'); k.E(p[0] - 8, p[1] - 6, 12, 10, '#F6DB95'); }); });
  put(k, e, 6, 890, 1590, function () { k.R(-92, -190, 184, 190, 26, C.blue); k.R(-104, -214, 208, 40, 18, C.hi); [[-40, -90], [20, -120], [34, -56], [-16, -44]].forEach(function (p) { k.E(p[0], p[1], 27, 27, '#D9A066'); k.E(p[0] - 6, p[1] - 4, 5, 5, C.ink); k.E(p[0] + 9, p[1] + 7, 5, 5, C.ink); }); });
}
function picnic(k, e) {
  var C = k.C;
  outdoor(k, e, 1380);
  tree(k, 180, 1380, 1.25, e.t);
  k.g(560, 1560, { s: pop(e.t / 0.5) }, function () {
    k.P('M-420 130L-280-150H330L450 130Z', C.cer);
    for (var i = 0; i < 4; i++) k.P('M' + (-350 + i * 220) + ' 130L' + (-245 + i * 160) + '-150h72L' + (-240 + i * 225) + ' 130Z', C.acc);
    [-90, 0, 76].forEach(function (y, i) { k.R(-322 - i * 42, y - 14, 680 + i * 78, 30, 4, 'rgba(217,87,59,0.35)'); });
  });
  put(k, e, 2, 470, 1580, function () { k.E(0, 0, 190, 22, SHADE); k.L('M-120-150Q0-380 120-150', C.woodD, 24); o.basket(k, 0, 0, 0.8, false); k.P('M-150-164L-60-232L10-176L90-226L154-164Z', '#FFFFFF'); k.P('M-150-164L-60-232L-20-164Z', C.hi); o.basket(k, 0, 0, 0.8, true); });
  put(k, e, 5, 760, 1590, function () { k.R(-46, -210, 92, 210, 26, '#F6B04A'); k.R(-32, -244, 64, 44, 10, C.cabD); k.R(-30, -180, 12, 110, 6, 'rgba(255,255,255,0.6)'); });
  put(k, e, 7, 880, 1600, function () { k.P('M-90 0A90 90 0 0 1 90 0Z', '#3E8E4B'); k.P('M-74 0A74 74 0 0 1 74 0Z', '#E8584B'); [[-34, -20], [0, -44], [34, -20]].forEach(function (p) { k.E(p[0], p[1], 5, 9, C.ink); }); });
}
function park(k, e) {
  var C = k.C;
  outdoor(k, e, 1400);
  tree(k, 160, 1400, 1.35, e.t);
  tree(k, 940, 1380, 1.1, e.t);
  k.P('M380 1410Q520 1560 300 1920H760Q640 1600 500 1410Z', C.hiL);
  k.L('M390 1460L450 1000H730L790 1460', C.woodD, 26);
  var a = Math.sin(e.t * 2) * 16;
  k.g(590, 1010, { r: a }, function () { k.L('M-62 0V310M62 0V310', C.steelD, 8); k.R(-90, 300, 180, 32, 12, C.acc); });
  k.g(300, 1640, { s: inAt(e, 3) }, function () { k.E(0, 6, 200, 24, SHADE); k.R(-170, -150, 340, 34, 10, C.wood); k.R(-170, -200, 340, 34, 10, C.wood); k.R(-190, -92, 380, 36, 10, C.woodL); k.R(-150, -60, 24, 66, 6, C.steelD); k.R(126, -60, 24, 66, 6, C.steelD); });
  k.g(840, 1660, { s: inAt(e, 6) }, function () { o.toy(k, 0, 0, 1.5, 'ball'); });
}
function bottles(k, e) {
  var C = k.C;
  room(k, e, 1480);
  [[250, C.acc, 1], [470, C.blue, 0.86], [670, C.hi, 0.92], [860, C.cab, 0.78]].forEach(function (b, i) {
    put(k, e, i * 2, b[0], 1610, function () {
      k.g(0, 0, { s: b[2] * 1.2 }, function () {
        var fill = clamp01((e.t - 0.6 - i * 0.3) / 0.8);
        k.E(0, 4, 100, 18, SHADE);
        k.R(-76, -300, 152, 300, 40, 'rgba(255,255,255,0.75)');
        k.R(-66, -20 - 230 * fill, 132, 10 + 230 * fill, 30, C.water);
        k.R(-76, -190, 152, 86, 0, b[1]);
        k.g(0, -146, { s: 0.42 }, function () { k.P(HEART, '#FFFFFF'); });
        k.R(-58, -360, 116, 70, 18, b[1]);
        k.L('M-30-372Q0-430 30-372', b[1], 16);
      });
    });
  });
}
function trash(k, e) {
  var C = k.C;
  outdoor(k, e, 1420);
  [[330, C.leafD], [740, C.hiD]].forEach(function (b, i) {
    k.g(b[0], 1640, { s: inAt(e, i * 2) }, function () {
      k.E(0, 6, 200, 26, SHADE);
      k.P('M-160-400H160L132 0H-132Z', b[1]);
      k.L('M-76-350L-64-50M0-350V-50M76-350L64-50', 'rgba(255,255,255,0.25)', 16);
      k.R(-182, -440, 364, 54, 20, b[1]);
      k.R(-182, -404, 364, 18, 8, 'rgba(0,0,0,0.18)');
      k.E(0, -200, 70, 70, '#FFFFFF');
      if (i) k.g(0, -196, { s: 0.6 }, function () { k.R(-34, -52, 68, 116, 16, C.blue); k.R(-20, -78, 40, 30, 6, C.blue); }); else k.g(0, -186, { s: 1.1, r: 28 }, function () { k.P(LEAF, C.leaf); k.L('M0 26V-30', '#FFFFFF', 4); });
    });
  });
  [[330, 0, C.leafL], [740, 0.45, C.cer], [330, 0.8, C.woodD]].forEach(function (d, i) {
    var q = clamp01((e.t - 0.1 - d[1]) / 0.6);
    if (q > 0 && q < 1) k.g(d[0] + (1 - q) * (i % 2 ? 190 : -170), 1200 - Math.sin(q * Math.PI) * 280 + q * 30, { r: q * 300 }, function () { if (i === 1) { k.R(-26, -56, 52, 112, 14, C.water); k.R(-14, -78, 28, 26, 6, C.blue); } else k.P(LEAF, d[2]); });
  });
}
function watering(k, e) {
  var C = k.C;
  room(k, e, 1480);
  [[330, 1.5], [560, 1.8], [790, 1.4]].forEach(function (p) { k.E(p[0], 1610, 120, 20, SHADE); o.plant(k, p[0], 1620, p[1], e.t); });
  var tilt = -8 - 20 * ease(e.t / 0.6);
  for (var i = 0; i < 16; i++) (function (j) {
    var f = (e.t * 1.1 + j / 16) % 1;
    if (e.t > 0.5) k.g(500 - f * 90 + ((j * 31) % 90) - 20, 960 + f * f * 420, { a: Math.min(1, (1 - f) * 4), r: 12 }, function () { k.P('M0-22Q16 6 0 16Q-16 6 0-22Z', C.water); });
  })(i);
  k.g(760, 900, { r: tilt }, function () {
    k.L('M120-80Q280-90 220 60Q190 130 110 110', C.accD, 24);
    k.L('M-110 70L-230-50', C.accD, 34);
    k.g(-240, -60, { r: 45 }, function () { k.R(-16, -52, 32, 104, 12, C.hi); });
    k.P('M-120-120H120L140 150H-140Z', C.acc);
    k.E(0, -120, 120, 26, C.accD);
    k.L('M-100-60L-108 100', 'rgba(255,255,255,0.45)', 16);
  });
}
function garden(k, e) {
  var C = k.C;
  outdoor(k, e, 1340);
  k.R(120, 1330, 840, 300, 20, C.woodD);
  k.R(150, 1350, 780, 120, 16, '#6B4630');
  k.R(120, 1450, 840, 190, 20, C.wood);
  k.L('M130 1540H950', C.woodD, 8);
  for (var i = 0; i < 6; i++) k.g(220 + i * 128, 1380 + (i % 2) * 34, { s: inAt(e, i, 0.18) * 1.3, r: Math.sin(e.t * 2 + i) * 4 }, function () {
    if (i % 3 === 2) { k.L('M0 0V-150', C.leafD, 10); k.E(-34, -96, 34, 17, C.leaf); k.E(34, -120, 34, 17, C.leafL); k.E(18, -62, 24, 24, C.red); k.E(-20, -40, 21, 21, C.red); }
    else { k.g(-20, -20, { r: -40 }, function () { k.E(0, -34, 18, 46, C.leaf); }); k.g(20, -20, { r: 40 }, function () { k.E(0, -34, 18, 46, C.leaf); }); k.E(0, -56, 20, 52, C.leafL); }
  });
  k.g(860, 1260, { r: 24, s: inAt(e, 5) }, function () { k.R(-16, -230, 32, 130, 14, C.acc); k.R(-9, -110, 18, 50, 4, C.steelD); k.P('M-44-66H44V20Q30 74 0 92Q-30 74-44 20Z', C.steel); });
}
// Satu pot, empat tahap: kosong, tanah, biji, tumbuh.
function pot(k, e) {
  var C = k.C;
  var stage = { soil: 1, seed: 2, grow: 3 }[e.detail] || 0;
  room(k, e, 1470);
  k.E(540, 1630, 280, 36, SHADE);
  var fill = stage === 0 ? 0 : stage === 1 ? ease((e.t - 0.5) / 1.6) : 1;
  k.g(540, 1620, null, function () {
    k.E(0, -400, 236, 50, C.accD);
    k.E(0, -396, 212, 38, '#5A2F1E');
    if (fill > 0) k.E(0, -396 + (1 - fill) * 30, 212 * (0.8 + 0.2 * fill), 38 * fill, '#6B4630');
    if (stage === 1) k.P('M-150-398Q0-' + Math.round(398 + 90 * fill) + ' 150-398Z', '#6B4630');
    if (stage === 3) {
      var up = ease((e.t - 0.3) / 1.7);
      k.g(0, -396, { r: Math.sin(e.t * 1.5) * 2, s: 0.25 + 0.75 * up }, function () {
        k.L('M0 0Q-14-180 0-420', C.leafD, 18);
        [[-1, -120, 1.5], [1, -200, 1.7], [-1, -290, 1.5], [1, -350, 1.2]].forEach(function (l, i) { k.g(l[0] * 6, l[1], { s: l[2] * clamp01(up * 5 - i), r: l[0] * 62 }, function () { k.g(0, -30, null, function () { k.P(LEAF, i % 2 ? C.leafL : C.leaf); }); }); });
        k.g(0, -420, { s: 1.2 * clamp01(up * 5 - 4) }, function () { k.P(LEAF, C.leafL); });
      });
    }
    k.P('M-236-400Q0-330 236-400L176-20Q170 0 150 0H-150Q-170 0-176-20Z', C.acc);
    k.P('M-236-400Q0-330 236-400L228-340Q0-270-228-340Z', C.accD);
    k.L('M-170-260L-140-60', 'rgba(255,255,255,0.4)', 18);
  });
  if (stage === 1) k.g(790 - ease(e.t / 0.6) * 60, 1010, { r: -40 + Math.sin(e.t * 3) * 6 }, function () {
    k.R(60, -22, 210, 44, 20, C.woodD);
    k.P('M80-70Q-130-90-160 0Q-130 90 80 70Z', C.steel);
    k.P('M50-50Q-90-66-120-20Q-60-60 50-50Z', '#6B4630');
  });
  if (stage === 1) for (var i = 0; i < 9; i++) (function (j) { var f = (e.t * 1.2 + j / 9) % 1; if (e.t > 0.5 && e.t < 2.3) k.E(560 + ((j * 47) % 80), 1070 + f * f * 130, 13, 11, '#6B4630'); })(i);
  if (stage === 2) {
    k.g(800, 900, { r: 38 + Math.sin(e.t * 2) * 5, s: inAt(e, 0) }, function () { k.R(-110, -150, 220, 300, 14, C.cer); k.R(-110, -150, 220, 70, 14, C.leaf); k.g(0, 40, { s: 1.4 }, function () { k.P(LEAF, C.leaf); }); k.P('M-110 150L-80 130L-50 150L-20 130L10 150L40 130L70 150L110 130V110H-110Z', C.cerS); });
    for (var s = 0; s < 7; s++) (function (j) { var f = (e.t * 0.7 + j / 7) % 1; if (e.t > 0.5) k.g(700 - f * 150 + ((j * 29) % 50), 1040 + f * f * 170, { r: j * 50 + f * 160, a: Math.min(1, (1 - f) * 6) }, function () { k.P('M0-22Q16 2 0 18Q-16 2 0-22Z', '#8A5A2E'); }); })(s);
  }
  if (stage === 0) o.sparkles(k, e.t, [[260, 1160, 40], [830, 1120, 46], [780, 1540, 28]]);
  if (stage === 3) o.sparkles(k, e.t, [[250, 900, 40], [840, 860, 44], [860, 1260, 30]]);
}

// ---------- Ramadhan ----------
function ramadhan(k, e) {
  var C = k.C;
  nightSky(k, e, true);
  crescent(k, 540, 830 + Math.sin(e.t) * 10, 0.95);
  masjid(k, 540, 1590, 0.8, C.cabD, C.hiD, '#FFE2A0');
  k.P('M0 1590Q270 1530 540 1580T1080 1560V1920H0Z', C.dark ? C.topD : '#241F45');
  lantern(k, 170, 600, 250, 1.1, C.acc, e.t, true);
  lantern(k, 920, 600, 150, 1, C.blue, e.t + 1, true);
}
function mosque(k, e) {
  var C = k.C;
  wall(k, false, false);
  var up = ease(e.p / 0.7);
  k.E(540, 1100 - up * 120, 250, 250, C.hiL);
  k.E(540, 1100 - up * 120, 190, 190, C.hi);
  puff(k, 210 + Math.sin(e.t * 0.6) * 20, 800, 0.8);
  puff(k, 880 - Math.sin(e.t * 0.6) * 20, 880, 0.7);
  masjid(k, 540, 1540, 1, C.cer, C.cab, C.cabD);
  k.P('M0 1540Q270 1490 540 1530T1080 1510V1920H0Z', C.leaf);
  k.P('M480 1530H600L760 1920H320Z', C.hiL);
  [130, 950].forEach(function (x) { k.g(x, 1540, { s: 0.8 }, function () { k.R(-12, -120, 24, 130, 6, C.woodD); k.E(0, -210, 78, 130, C.leafD); k.E(-18, -240, 34, 60, C.leaf); }); });
}
function prayer(k, e) {
  var C = k.C;
  room(k, Object.assign({}, e, { night: false }), 1500);
  k.g(690, 1180, { s: pop(e.t / 0.5) }, function () { k.R(-210, -350, 420, 20, 10, C.woodD); rug(k, 0, 0, 1, C.cabD); });
  // rak kecil: mukena terlipat, tasbih, dan parfum
  k.E(260, 1640, 190, 24, SHADE);
  k.R(90, 1330, 340, 26, 8, C.woodD);
  k.R(90, 1500, 340, 26, 8, C.woodD);
  k.R(90, 1330, 24, 310, 6, C.wood);
  k.R(406, 1330, 24, 310, 6, C.wood);
  put(k, e, 3, 230, 1500, function () { o.folded(k, 0, 0, 220, 3, ['#FFFFFF', C.hiL, '#FFFFFF']); });
  put(k, e, 5, 210, 1330, function () { o.folded(k, 0, 0, 190, 2, [C.accD, C.hi]); });
  k.g(360, 1330, { s: inAt(e, 6) }, function () { for (var i = 0; i < 14; i++) k.g(0, -62, { r: i * 360 / 14 }, function () { k.E(0, -46, 9, 9, C.woodD); }); k.L('M0-14V10', C.acc, 9); });
  o.plant(k, 960, 1640, 1.3, e.t);
}
function dates(k, e) {
  var C = k.C;
  room(k, e, 1450);
  put(k, e, 0, 400, 1600, function () { dateBowl(k, 0, 0, 1.35); });
  put(k, e, 3, 800, 1600, function () {
    var f = ease((e.t - 0.8) / 1.2);
    k.E(0, 6, 120, 20, SHADE);
    k.P('M-96-330H96L78 0H-78Z', 'rgba(255,255,255,0.55)');
    k.P('M' + (-80 - 12 * f) + ' ' + (-30 - 240 * f) + 'H' + (80 + 12 * f) + 'L76-8H-76Z', C.water);
    k.L('M-66-290L-56-60', 'rgba(255,255,255,0.8)', 12);
  });
  put(k, e, 6, 610, 1650, function () { k.g(0, 0, { r: -16 }, function () { k.E(0, 0, 50, 30, '#82481F'); k.L('M-26-10Q-4-20 20-12', 'rgba(255,255,255,0.35)', 7); }); });
}
function market(k, e) {
  var C = k.C;
  wall(k, false, false);
  floor(k, 1560);
  k.R(130, 820, 26, 760, 6, C.woodD);
  k.R(924, 820, 26, 760, 6, C.woodD);
  k.R(110, 1330, 860, 320, 16, C.wood);
  k.L('M120 1430H960M120 1540H960', C.woodD, 8);
  for (var i = 0; i < 8; i++) k.g(100 + i * 110, 760, { sy: ease(e.t / 0.5) }, function () { var c = i % 2 ? '#FFFFFF' : C.acc; k.R(0, 0, 110, 170, 0, c); k.E(55, 170, 55, 40, c); });
  k.R(90, 740, 900, 34, 12, C.accD);
  [[250, 'tom'], [450, 'green'], [650, 'egg'], [850, 'chili']].forEach(function (b, i) {
    put(k, e, i, b[0], 1340, function () {
      [[-46, -60], [0, -66], [46, -60], [-24, -100], [24, -100]].forEach(function (p, j) { if (b[1] === 'tom') o.tomato(k, p[0], p[1] + 30, 0.6); else if (b[1] === 'egg') o.egg(k, p[0], p[1] + 34, 0.7); else if (b[1] === 'chili') o.chili(k, p[0], p[1], 0.6, j * 30); else if (j < 3) o.greens(k, p[0], p[1] + 40, 0.7, false); });
      k.P('M-96-56H96L78 6H-78Z', C.woodL);
      k.L('M-90-36H90M-84-14H84', C.woodD, 5);
    });
  });
  k.g(540, 1010, { r: Math.sin(e.t * 1.6) * 5 }, function () { k.R(-4, -90, 8, 80, 0, C.steelD); k.E(0, 20, 84, 84, C.steel); k.E(0, 20, 66, 66, '#FFFFFF'); k.g(0, 20, { r: Math.sin(e.t * 2) * 40 }, function () { k.R(-4, -50, 8, 56, 4, C.acc); }); k.P('M-80 122H80Q70 170 0 170T-80 122Z', C.steelD); });
}
function suhoor(k, e) {
  var C = k.C;
  wall(k, false, false);
  backMoon(k, 90, 680);
  lantern(k, 820, 560, 130, 0.95, C.acc, e.t, true);
  table(k, 1400);
  k.E(520, 1600, 330, 40, SHADE);
  k.E(520, 1560, 330, 62, C.cerS);
  k.E(520, 1548, 310, 54, '#FFFFFF');
  var lift = ease((e.t - 0.5) / 0.7) * 120;
  k.E(520, 1520, 200, 60, '#FFFDF4');
  k.E(420, 1530, 66, 34, C.leaf);
  k.E(620, 1526, 70, 36, C.accD);
  k.E(520, 1500, 56, 34, '#FFFFFF');
  k.E(520, 1496, 26, 18, C.hi);
  k.g(520, 1530 - lift, { r: lift / 14 }, function () { k.P('M-250 0Q-240-230 0-236Q240-230 250 0Z', C.woodL); k.L('M-200-60Q0-110 200-60M-160-130Q0-176 160-130', C.woodD, 8); k.R(-262, -14, 524, 28, 12, C.woodD); k.E(0, -250, 28, 24, C.woodD); });
  if (lift > 60) o.steam(k, 520, 1390, 1.1, e.t);
  put(k, e, 3, 910, 1590, function () { o.glass(k, 0, 0, 1.5); });
}
function ricecooker(k, e) {
  var C = k.C;
  wall(k, false, true);
  windowPane(k, 90, 680, Object.assign({}, e, { night: true }));
  table(k, 1430);
  k.E(500, 1620, 330, 40, SHADE);
  k.g(500, 1610, { s: pop(e.t / 0.5) }, function () {
    k.P('M-270-340H270Q290-120 230-30Q220 0 180 0H-180Q-220 0-230-30Q-290-120-270-340Z', C.cer);
    k.R(-284, -360, 568, 44, 20, C.steel);
    k.P('M-270-360Q-250-520 0-530Q250-520 270-360Z', C.acc);
    k.R(-60, -556, 120, 40, 18, C.accD);
    k.E(120, -470, 18, 10, C.ink);
    k.R(-90, -220, 180, 130, 24, C.steelD);
    k.E(-40, -155, 20, 20, C.red);
    k.g(40, -155, { a: 0.6 + 0.4 * Math.sin(e.t * 5) }, function () { k.E(0, 0, 20, 20, C.hi); });
  });
  o.steam(k, 620, 1080, 1.2, e.t);
  put(k, e, 4, 880, 1610, function () { k.E(0, 4, 120, 18, SHADE); k.P('M-120-116Q0-80 120-116Q110 0 44 0H-44Q-110 0-120-116Z', C.blue); k.P('M-112-112Q-80-200 0-204Q80-200 112-112Q0-84-112-112Z', '#FFFDF4'); });
}
function iftar(k, e) {
  var C = k.C;
  wall(k, false, false);
  // langit magrib
  k.R(90, 650, 900, 640, 30, C.cer);
  k.R(120, 680, 840, 580, 14, '#F3A36B');
  k.R(120, 680, 840, 200, 14, '#7A5A93');
  k.R(120, 830, 840, 130, 0, '#C97B7F');
  k.E(540, 1150 + ease(e.p) * 60, 110, 110, '#F9D36B');
  k.ctx.save();
  k.ctx.beginPath();
  k.ctx.rect(120, 680, 840, 580);
  k.ctx.clip();
  masjid(k, 800, 1262, 0.4, '#5C3F63', '#4A3357', '#F9D36B');
  k.P('M120 1262V1200Q300 1150 540 1220T960 1210V1262Z', '#5C3F63');
  k.ctx.restore();
  k.R(533, 680, 14, 580, 0, C.cer);
  table(k, 1360);
  put(k, e, 0, 250, 1610, function () { dateBowl(k, 0, 0, 0.9); });
  put(k, e, 2, 590, 1620, function () { k.E(0, 4, 160, 22, SHADE); k.E(0, -120, 160, 40, '#E9A24B'); k.E(-50, -124, 34, 14, '#FFF3CF'); k.E(40, -118, 30, 12, C.leaf); k.P('M-164-120Q0-66 164-120Q150 0 50 0H-50Q-150 0-164-120Z', C.cer); });
  o.steam(k, 590, 1450, 0.9, e.t);
  put(k, e, 4, 850, 1610, function () { o.glass(k, 0, 0, 1.4); });
}
function halfday(k, e) {
  var C = k.C;
  wall(k, false, false);
  var q = ease((e.t - 0.3) / 1.8);
  k.g(540, 1180, null, function () {
    k.E(0, 0, 380, 380, C.accD);
    k.E(0, 0, 346, 346, C.cer);
    k.ctx.beginPath();
    k.ctx.moveTo(0, 0);
    k.ctx.arc(0, 0, 330, Math.PI, Math.PI + Math.PI * 0.5 * q);
    k.ctx.closePath();
    k.ctx.fillStyle = C.hi;
    k.ctx.fill();
    k.P('M-330 0A330 330 0 0 0 330 0Z', '#33466F');
    crescent(k, 0, 170, 0.45);
    [[-150, 130], [150, 130], [-90, 240], [96, 236]].forEach(function (s) { o.spark(k, s[0], s[1], 18, '#F7E7B4'); });
    k.g(0, 0, { r: -90 + 90 * q }, function () {
      k.g(0, -190, null, function () { k.E(0, 0, 58, 58, '#FFFFFF'); k.E(0, 0, 46, 46, C.acc); for (var i = 0; i < 8; i++) k.g(0, 0, { r: i * 45 }, function () { k.R(-6, -92, 12, 24, 6, C.acc); }); });
    });
    k.R(-346, -7, 692, 14, 0, C.accD);
    k.E(0, 0, 26, 26, C.accD);
  });
  o.sparkles(k, e.t, [[150, 860, 36], [930, 900, 40], [900, 1560, 30]]);
}
// Mushaf di atas rehal. Tertutup: sampul bermotif; terbuka: garis polos.
function mushaf(k, e) {
  var C = k.C;
  wall(k, false, false);
  table(k, 1480);
  lantern(k, 880, 560, 120, 0.9, C.acc, e.t, true);
  k.E(520, 1640, 330, 34, SHADE);
  k.L('M330 1630L700 1330M710 1630L340 1330', C.woodD, 44);
  k.L('M330 1630L700 1330M710 1630L340 1330', C.wood, 24);
  if (e.detail === 'open') {
    k.g(520, 1330, { s: pop(e.t / 0.5) }, function () {
      k.P('M-370-150Q-180-60 0 0Q180-60 370-150V-190H-370Z', '#1F6B55');
      k.P('M-350-190Q-170-250 0-40Q-150-60-350-120Z', '#E2D9C8');
      k.P('M-356-420Q-170-420 0-250V-20Q-170-150-356-190Z', '#FFFDF4');
      k.P('M356-420Q170-420 0-250V-20Q170-150 356-190Z', '#F6F0E0');
      k.L('M-326-392Q-170-392-30-250V-70Q-170-170-326-214ZM326-392Q170-392 30-250V-70Q170-170 326-214Z', C.hiD, 8);
      for (var i = 0; i < 4; i++) k.g(0, i * 36, { a: clamp01(e.t * 2 - 0.6 - i * 0.4) }, function () { k.L('M-296-352Q-170-344-62-232M296-352Q170-344 62-232', '#CFC4AC', 9); });
    });
  } else {
    k.g(520, 1140, { s: pop(e.t / 0.5), r: -4 }, function () {
      k.R(-196, -260, 404, 540, 18, '#E2D9C8');
      k.R(-210, -274, 404, 540, 20, '#1F6B55');
      k.R(-184, -248, 352, 488, 10, C.hi);
      k.R(-174, -238, 332, 468, 8, '#1F6B55');
      for (var r = 0; r < 8; r++) k.g(-8, -4, { r: r * 45 }, function () { k.P('M0-120Q36-60 0 0Q-36-60 0-120Z', C.hi); });
      k.E(-8, -4, 34, 34, '#1F6B55');
      [[-140, -204], [124, -204], [-140, 196], [124, 196]].forEach(function (c) { k.g(c[0], c[1], { r: 45 }, function () { k.R(-17, -17, 34, 34, 4, C.hi); }); });
      k.R(60, 266, 26, 110, 4, C.acc);
    });
  }
  o.sparkles(k, e.t, [[200, 1080, 30], [820, 1240, 34]]);
}
function charity(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(540, 1640, 330, 38, SHADE);
  for (var i = 0; i < 3; i++) (function (j) { var f = clamp01((e.t - 0.05 - j * 0.7) / 0.6); if (f > 0 && f < 1) k.g(540, 860 + ease(f) * 220, null, function () { coin(k, 0, 0, 1.25, f * 60); }); })(i);
  k.g(540, 1630, { s: pop(e.t / 0.45) }, function () {
    k.P('M-260-470L-200-560H200L260-470Z', C.cabL);
    k.R(-90, -528, 180, 22, 11, C.ink);
    k.R(-260, -470, 520, 470, 24, C.cab);
    k.R(-260, -470, 520, 40, 14, C.cabD);
    k.E(0, -210, 140, 140, '#FFFFFF');
    k.g(0, -204, { s: 1.6 + Math.sin(e.t * 3) * 0.08 }, function () { k.P(HEART, C.acc); });
  });
  put(k, e, 5, 880, 1650, function () { coin(k, 0, -20, 1.1, 0); coin(k, -60, 0, 1.1, 0); });
}
function rantang(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(500, 1640, 260, 34, SHADE);
  for (var i = 0; i < 3; i++) {
    var q = clamp01((e.t - 0.2 - i * 0.22) / 0.35);
    if (q > 0) k.g(500, 1630 - i * 172 - (1 - ease(q)) * 260, { a: q * 3 }, function () {
      k.R(-190, -166, 380, 166, 34, ['#FFFFFF', C.hiL, '#FFFFFF'][i]);
      k.R(-200, -174, 400, 30, 12, C.steel);
      [-110, 0, 110].forEach(function (x) { k.g(x, -72, { s: 0.6 }, function () { for (var f = 0; f < 5; f++) k.g(0, 0, { r: f * 72 }, function () { k.E(0, -34, 20, 30, [C.acc, C.blue, C.accD][i]); }); k.E(0, 0, 18, 18, C.hi); }); });
    });
  }
  k.g(500, 1114, { s: inAt(e, 6) }, function () { k.P('M-196 0Q-180-90 0-96Q180-90 196 0Z', C.steel); k.E(0, -100, 26, 20, C.steelD); });
  k.g(0, 0, { a: clamp01((e.t - 1.1) * 4) }, function () { k.L('M286 1600V1010Q286 900 500 900T714 1010V1600', C.steelD, 20); k.R(400, 878, 200, 44, 20, C.woodD); });
  put(k, e, 7, 890, 1620, function () { dateBowl(k, 0, 0, 0.55); });
}

// ---------- Lebaran ----------
function zakat(k, e) {
  var C = k.C;
  room(k, e, 1460);
  put(k, e, 0, 370, 1620, function () { ricebag(k, 0, 0, 1.15, false); });
  put(k, e, 3, 800, 1640, function () { ricebag(k, 0, 0, 0.78, true); });
  k.g(800, 1230, { s: inAt(e, 6) }, function () { k.g(0, -40 + Math.sin(e.t * 3) * 8, { s: 1.3 }, function () { k.P(HEART, C.acc); }); });
}
function ricemeasure(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(560, 1640, 380, 36, SHADE);
  // timbangan dengan baskom beras
  k.g(500, 1630, null, function () {
    k.P('M-220-230H220L260 0H-260Z', C.acc);
    k.E(0, -112, 100, 100, '#FFFFFF');
    for (var i = 0; i < 8; i++) k.g(0, -112, { r: i * 45 }, function () { k.R(-4, -90, 8, 18, 3, C.ink); });
    k.g(0, -112, { r: -120 + ease((e.t - 0.5) / 2) * 190 }, function () { k.R(-5, -76, 10, 84, 5, C.accD); });
    k.R(-40, -270, 80, 46, 8, C.steelD);
    var f = ease((e.t - 0.5) / 2);
    k.P('M-220-370Q0-' + Math.round(380 + 130 * f) + ' 220-370Z', '#FFFDF4');
    k.P('M-270-380Q0-330 270-380Q240-270 120-264H-120Q-240-270-270-380Z', C.steel);
  });
  if (e.t > 0.5 && e.t < 2.7) grains(k, e, 520, 960, 1190, 14);
  k.g(690, 900, { r: -24 }, function () { k.R(70, -20, 220, 40, 18, C.woodD); k.P('M-150-70H90V60Q90 90 60 90H-120Q-150 90-150 60Z', C.hi); k.E(-30, -70, 120, 28, '#FFFDF4'); });
}
function shoes(k, e) {
  var C = k.C;
  wall(k, false, false);
  k.R(330, 660, 420, 780, 16, C.cabD);
  k.R(360, 690, 360, 750, 10, C.cab);
  k.R(400, 740, 280, 230, 10, C.cabL);
  k.R(400, 1020, 280, 330, 10, C.cabL);
  k.E(680, 1080, 22, 22, C.hi);
  o.plant(k, 900, 1440, 1.7, e.t);
  floor(k, 1430);
  k.R(200, 1470, 680, 70, 18, C.accD);
  // sepasang sandal per anggota keluarga, besar ke kecil
  [[190, 1.25, C.woodD], [430, 1.05, C.acc], [650, 0.85, C.blue], [840, 0.66, C.hi]].forEach(function (s, i) {
    put(k, e, i * 2 + 1, s[0], 1650, function () {
      k.g(0, 0, { s: s[1] }, function () { [-46, 46].forEach(function (x) { k.g(x, 0, null, function () { k.P('M-36-90Q-40-150 0-152Q40-150 36-90Q30-40 34 30Q34 62 0 62T-34 30Q-30-40-36-90Z', C.ink); k.P('M-28-90Q-30-140 0-142Q30-140 28-90Q22-40 26 28Q26 52 0 52T-26 28Q-22-40-28-90Z', s[2]); k.L('M-32-50L0-104L32-50', C.cer, 14); }); }); });
    }, 0.2);
  });
}
function ketupats(k, e) {
  var C = k.C;
  wall(k, false, false);
  [[250, 300, 1.15], [540, 420, 1.5], [830, 270, 1.1]].forEach(function (p, i) {
    k.g(p[0], 560, { r: Math.sin(e.t * 1.6 + i * 1.3) * 5 }, function () { var y = p[1] - (1 - inAt(e, i * 2)) * 400; k.R(-3, 0, 6, y, 0, C.hiD); ketupat(k, 0, y + 90, p[2]); });
  });
  table(k, 1470);
  k.E(540, 1640, 340, 36, SHADE);
  k.E(540, 1600, 340, 54, C.cerS);
  k.E(540, 1588, 320, 46, '#FFFFFF');
  [[390, 1550, 0.75, -20], [690, 1550, 0.75, 18], [540, 1530, 0.9, 0]].forEach(function (p, i) { put(k, e, 4 + i, 0, 0, function () { ketupat(k, p[0], p[1], p[2], p[3]); }); });
}
function cookies(k, e) {
  var C = k.C;
  room(k, e, 1480);
  [[250, 330, C.acc, 'nastar'], [540, 400, C.hi, 'putri'], [820, 330, C.blue, 'kastengel']].forEach(function (j, n) {
    put(k, e, n * 2, j[0], 1620, function () {
      k.E(0, 4, 160, 24, SHADE);
      k.R(-130, -j[1], 260, j[1], 34, 'rgba(255,255,255,0.72)');
      for (var i = 0; i < 12; i++) {
        var x = -78 + (i % 3) * 78;
        var y = -44 - Math.floor(i / 3) * 74;
        if (-y > j[1] - 34) continue;
        if (n === 0) { k.E(x, y, 36, 34, '#EDB04A'); k.E(x - 8, y - 10, 12, 8, '#F8D28A'); k.R(x - 3, y - 38, 6, 14, 3, C.woodD); }
        if (n === 1) k.P('M' + (x + 14) + ' ' + (y - 34) + 'A34 34 0 1 0 ' + (x + 14) + ' ' + (y + 34) + 'A40 40 0 0 1 ' + (x + 14) + ' ' + (y - 34) + 'Z', '#FFF3DC');
        if (n === 2) { k.R(x - 34, y - 24, 68, 48, 10, '#E6A94E'); k.R(x - 26, y - 16, 40, 8, 4, '#F8D28A'); }
      }
      k.L('M-104-' + (j[1] - 50) + 'V-50', 'rgba(255,255,255,0.9)', 13);
      k.R(-142, -j[1] - 40, 284, 62, 20, j[2]);
      k.E(0, -j[1] - 46, 30, 18, j[2]);
    });
  });
}
function outfit(k, e) {
  var C = k.C;
  room(k, e, 1500);
  k.L('M200 1610V850H880V1610', C.woodD, 22);
  k.R(150, 1600, 100, 26, 10, C.woodD);
  k.R(830, 1600, 100, 26, 10, C.woodD);
  [[360, 0], [560, 1], [750, 2]].forEach(function (p, i) {
    k.g(p[0], 850, { r: Math.sin(e.t * 1.5 + i) * 2.4, s: inAt(e, i * 2) }, function () {
      k.L('M0 0Q26 10 0 40', C.steelD, 9);
      if (i === 0) { // baju koko
        k.P('M-46 44H46L112 80L150 330L98 344L84 220V440H-84V220L-98 344L-150 330L-112 80Z', '#FFFFFF');
        k.R(-14, 44, 28, 210, 6, C.hiL);
        k.R(-34, 36, 68, 22, 10, C.hi);
        [90, 140, 190, 240].forEach(function (y) { k.E(0, y, 6, 6, C.accD); });
        k.R(-84, 424, 168, 16, 4, C.hiL);
      }
      if (i === 1) { // gamis
        k.P('M-40 44H40L92 78L126 310L82 322L66 200L126 640H-126L-66 200L-82 322L-126 310L-92 78Z', C.acc);
        k.P('M-126 640L-118 590H118L126 640Z', C.hi);
        k.L('M-60 220Q0 240 60 220', C.hi, 12);
        k.R(-7, 60, 14, 140, 6, C.hi);
      }
      if (i === 2) { // sarung terlipat di gantungan
        k.L('M-90 60H90', C.woodD, 16);
        k.R(-88, 60, 176, 420, 10, C.cab);
        [100, 180, 260, 340, 420].forEach(function (y) { k.R(-88, y, 176, 14, 0, C.hiL); });
        [-50, 0, 50].forEach(function (x) { k.R(x - 5, 60, 10, 420, 0, 'rgba(255,255,255,0.45)'); });
      }
    });
  });
  o.sparkles(k, e.t, [[250, 780, 34], [900, 760, 30], [880, 1450, 34]]);
}
function iron(k, e) {
  var C = k.C;
  room(k, e, 1640);
  k.L('M330 1420L640 1700M700 1420L390 1700', C.steelD, 20);
  k.P('M90 1370Q90 1330 140 1330H860Q960 1330 1010 1370Q960 1430 860 1430H140Q90 1430 90 1370Z', C.blue);
  k.R(150, 1316, 640, 56, 20, '#FFFFFF');
  k.P('M150 1340Q230 1420 200 1540H470Q500 1420 460 1340Z', '#FFFFFF');
  k.L('M300 1370L290 1530M390 1370L385 1530', C.cerS, 9);
  var x = 470 + Math.sin(e.t * 1.9) * 190;
  k.g(x, 1318, null, function () {
    k.P('M-180 0Q-170-110-40-124H120Q176-120 180 0Z', C.acc);
    k.R(-186, -16, 372, 24, 8, C.steel);
    k.L('M-70-126Q-60-220 30-220H90Q136-216 134-126', C.accD, 34);
    k.E(-30, -66, 24, 24, C.hi);
  });
  o.steam(k, x - 190, 1270, 1, e.t);
  o.steam(k, x + 200, 1280, 0.8, e.t + 0.5);
  put(k, e, 3, 880, 1330, function () { o.folded(k, 0, 0, 180, 3, [C.hi, '#FFFFFF', C.cabL]); });
}
function roadtrip(k, e) {
  var C = k.C;
  outdoor(k, e, 1430);
  k.R(0, 1500, 1080, 420, 0, C.dark ? '#3A3F52' : '#6A6D75');
  k.R(0, 1500, 1080, 14, 0, '#FFFFFF');
  for (var i = 0; i < 5; i++) k.R(((i * 280 - e.t * 420) % 1400 + 1400) % 1400 - 200, 1690, 150, 20, 6, C.hi);
  k.g(((1100 - e.t * 160) % 1500 + 1500) % 1500 - 200, 1440, { s: 0.7 }, function () { tree(k, 0, 0, 1, e.t); });
  k.g(540 - (1 - ease(e.t / 0.7)) * 800, 1620 + Math.sin(e.t * 14) * 3, { s: 1.15 }, function () {
    k.E(0, 6, 340, 26, SHADE);
    // barang bawaan di atap
    k.R(-160, -410, 130, 92, 14, C.woodD); k.R(-110, -430, 34, 24, 8, C.woodD); k.R(-20, -390, 110, 72, 12, C.hi); k.R(-90, -470, 150, 66, 14, C.blue);
    k.L('M-170-320L-90-474M100-320L40-474', C.ink, 6);
    k.R(-190, -322, 320, 14, 6, C.steelD);
    k.P('M-210-170Q-196-306-130-310H90Q140-306 196-176Z', C.acc);
    k.P('M-176-180Q-164-280-120-284H-36V-180Z', '#CDE8F0');
    k.P('M-14-180V-284H84Q118-276 158-180Z', '#CDE8F0');
    k.P('M-320-60Q-324-176-220-180H200Q320-172 326-60Q326-36 300-36H-300Q-320-36-320-60Z', C.acc);
    k.R(-322, -92, 648, 22, 8, C.accD);
    k.E(304, -124, 20, 24, '#FFF1BF');
    k.R(-20, -150, 50, 12, 6, C.accD);
    [-190, 190].forEach(function (x) { k.g(x, -30, { r: e.t * 300 }, function () { k.E(0, 0, 66, 66, C.ink); k.E(0, 0, 34, 34, C.steel); [0, 90].forEach(function (r) { k.g(0, 0, { r: r }, function () { k.R(-30, -5, 60, 10, 4, C.steelD); }); }); }); });
  });
}
function unplug(k, e) {
  var C = k.C;
  wall(k, false, false);
  k.R(0, 1560, 1080, 30, 0, C.cerS);
  floor(k, 1600);
  k.R(180, 860, 420, 420, 60, C.cer);
  k.R(206, 886, 368, 368, 46, C.cerS);
  k.E(390, 1070, 140, 140, C.cer);
  k.E(340, 1070, 22, 22, C.ink);
  k.E(440, 1070, 22, 22, C.ink);
  var out = ease((e.t - 0.5) / 0.4);
  var sway = Math.sin(e.t * 3) * 6 * (e.t > 0.9 ? 1 : 0);
  k.g(390 + out * 330, 1070 + out * 90, { r: out * 26 + sway }, function () {
    k.L('M110 0Q300 10 300 200T200 560', C.ink, 26);
    if (out > 0.05) { k.R(-150, -62, 90, 24, 8, C.steel); k.R(-150, 38, 90, 24, 8, C.steel); }
    k.P('M-90-110H40Q120-100 130 0Q120 100 40 110H-90Z', C.acc);
    k.L('M-40-60V60M6-60V60', C.accD, 14);
  });
  // lampu ikut padam
  k.g(830, 560, null, function () { k.R(-4, 0, 8, 120, 0, C.steelD); k.P('M-120 230Q-100 116 0 112Q100 116 120 230Z', C.cab); k.E(0, 236, 46, 40, out > 0.6 ? C.steel : '#FFF1BF'); if (out < 0.6) k.g(0, 0, { a: 0.3 }, function () { k.P('M-110 240L-220 700H220L110 240Z', C.hiL); }); });
}
function feast(k, e) {
  var C = k.C;
  room(k, e, 1380);
  put(k, e, 0, 330, 1500, function () { k.E(0, 40, 260, 30, SHADE); k.E(0, 0, 250, 62, '#FFFFFF'); k.E(0, -6, 220, 48, C.cerS); [[-110, -40], [0, -54], [110, -40]].forEach(function (p, i) { ketupat(k, p[0], p[1], 0.62, i * 14 - 14); }); });
  put(k, e, 2, 770, 1500, function () { k.E(0, 46, 230, 28, SHADE); k.E(0, -90, 220, 54, '#F2C46A'); k.E(-70, -96, 56, 26, '#C97B3C'); k.E(40, -104, 66, 28, '#B96A30'); k.E(110, -82, 40, 20, '#C97B3C'); k.E(-10, -72, 20, 9, C.leaf); k.P('M-226-90Q0-20 226-90Q206 50 80 50H-80Q-206 50-226-90Z', C.acc); });
  o.steam(k, 770, 1350, 1.1, e.t);
  put(k, e, 4, 300, 1690, function () { k.E(0, 20, 150, 20, SHADE); k.P('M-144-60Q0-14 144-60Q130 24 40 24H-40Q-130 24-144-60Z', '#FFFFFF'); k.E(0, -60, 140, 36, '#C9442C'); [[-50, -66], [10, -72], [56, -60]].forEach(function (p) { k.E(p[0], p[1], 24, 14, '#E9A24B'); }); });
  put(k, e, 5, 600, 1700, function () { [[-60, 0, -10], [0, -16, 6], [60, 0, 14]].forEach(function (p) { k.g(p[0], p[1], { r: p[2] }, function () { k.E(0, 0, 66, 44, '#F6DFA6'); k.E(-14, -10, 22, 12, '#FFF3CF'); }); }); });
  put(k, e, 6, 870, 1690, function () { o.glass(k, 0, 0, 1.2); });
}
function boilpot(k, e) {
  var C = k.C;
  wall(k, false, true);
  table(k, 1480);
  k.R(230, 1450, 620, 40, 16, C.ink);
  for (var f = 0; f < 6; f++) k.g(330 + f * 84, 1454, { sy: 1 + Math.sin(e.t * 12 + f) * 0.25 }, function () { k.P('M0-54Q30-14 0 6Q-30-14 0-54Z', '#3F8FD0'); });
  [[380, 0], [540, 1], [700, 2]].forEach(function (p) { ketupat(k, p[0], 1010 + Math.sin(e.t * 2.4 + p[1]) * 16 + (1 - inAt(e, p[1] * 2)) * -300, 0.95, p[1] * 16 - 16); });
  k.E(540, 1090, 300, 40, 'rgba(154,211,227,0.75)');
  k.R(230, 1070, 620, 370, 40, C.steel);
  k.R(210, 1060, 660, 36, 16, C.steelD);
  k.R(150, 1160, 90, 34, 16, C.ink);
  k.R(840, 1160, 90, 34, 16, C.ink);
  k.L('M290 1140V1380', 'rgba(255,255,255,0.55)', 22);
  for (var b = 0; b < 7; b++) k.g(320 + b * 72, 1070 - ((e.t * 60 + b * 23) % 50), { a: 0.8 }, function () { k.E(0, 0, 12 + (b % 3) * 4, 12 + (b % 3) * 4, 'rgba(255,255,255,0.8)'); });
  o.steam(k, 250, 1000, 1.3, e.t);
  o.steam(k, 840, 980, 1.3, e.t + 0.7);
}
function teatable(k, e) {
  var C = k.C;
  room(k, e, 1440);
  k.E(530, 1640, 470, 40, SHADE);
  k.E(530, 1610, 470, 58, C.woodD);
  k.E(530, 1596, 460, 50, C.wood);
  put(k, e, 0, 430, 1590, function () {
    k.L('M130-150Q230-160 200-60Q180-10 110-30', C.accD, 24);
    k.L('M-120-90Q-200-110-230-220', C.accD, 32);
    k.P('M-130-60Q-150-240 0-250Q150-240 130-60Q120 0 60 0H-60Q-120 0-130-60Z', C.acc);
    k.E(0, -246, 80, 18, C.accD);
    k.E(0, -272, 22, 20, C.hi);
    k.L('M-84-60Q-94-160-50-200', 'rgba(255,255,255,0.5)', 14);
  });
  [[180, 0], [700, 1], [880, 2]].forEach(function (c) { put(k, e, 2 + c[1], c[0], 1610, function () { k.E(0, 0, 90, 18, '#FFFFFF'); k.P('M-56-90H56Q54-6 24-4H-24Q-54-6-56-90Z', C.cer); k.E(0, -90, 56, 14, '#C98F4E'); k.L('M54-70Q92-66 84-40Q76-20 46-28', C.cer, 12); }); o.steam(k, c[0], 1490, 0.6, e.t + c[1]); });
  put(k, e, 6, 950, 1420, function () { k.g(0, 0, { s: 0.9 }, function () { o.plant(k, 0, 0, 1.4, e.t); }); });
}
function hamper(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(540, 1650, 360, 40, SHADE);
  put(k, e, 1, 370, 1500, function () { k.R(-76, -260, 152, 260, 24, 'rgba(255,255,255,0.8)'); for (var i = 0; i < 6; i++) k.E(-36 + (i % 2) * 72, -50 - Math.floor(i / 2) * 66, 30, 28, '#EDB04A'); k.R(-84, -290, 168, 46, 14, C.acc); });
  put(k, e, 2, 550, 1500, function () { k.R(-84, -340, 168, 340, 14, C.cab); k.R(-94, -360, 188, 50, 12, C.cabD); k.E(0, -200, 62, 62, C.hiL); k.g(-14, -204, { r: 20 }, function () { k.E(0, 0, 32, 20, '#82481F'); }); k.g(22, -184, { r: -20 }, function () { k.E(0, 0, 32, 20, '#6B3A1E'); }); });
  put(k, e, 3, 740, 1470, function () { [[-50, -60, C.accD], [40, -56, '#F2A03D'], [-6, -130, C.leafL]].forEach(function (f) { k.E(f[0], f[1], 58, 56, f[2]); k.E(f[0] - 16, f[1] - 18, 14, 9, 'rgba(255,255,255,0.55)'); k.L('M' + f[0] + ' ' + (f[1] - 54) + 'v-18', C.woodD, 7); }); });
  k.g(540, 1650, null, function () { o.basket(k, 0, 0, 1.55, true); });
  k.g(540, 1400, { s: inAt(e, 6), r: Math.sin(e.t * 2) * 3 }, function () { k.P('M0 0Q-150-120-190-20T0 0Q150-120 190-20T0 0Z', C.acc); k.L('M-6 10L-80 150M6 10L80 150', C.acc, 24); k.E(0, 0, 32, 32, C.accD); });
  k.g(810, 1500, { s: inAt(e, 8), r: 10 }, function () { k.R(-60, -40, 130, 90, 12, '#FFFFFF'); k.g(5, 6, { s: 0.5 }, function () { k.P(HEART, C.acc); }); });
}
function greet(k, e) {
  // Pintu terbuka dan amplop maaf: menyapa keluarga, tanpa gambar orang.
  var C = k.C;
  wall(k, false, false);
  floor(k, 1500);
  k.R(290, 700, 500, 810, 18, C.cabD);
  k.R(326, 736, 428, 770, 8, '#FFE9B5');
  k.E(540, 1010, 130 + Math.sin(e.t * 2) * 6, 130 + Math.sin(e.t * 2) * 6, 'rgba(255,255,255,0.6)');
  var open = ease(e.t / 0.7);
  k.g(326, 736, { sx: 1 - open * 0.72 }, function () { k.R(0, 0, 428, 770, 6, C.cab); k.R(56, 60, 316, 260, 10, C.cabL); k.R(56, 390, 316, 310, 10, C.cabL); k.E(388, 400, 20, 20, C.hi); });
  k.R(300, 1530, 480, 80, 20, C.accD);
  k.g(540, 640, { r: Math.sin(e.t * 1.6) * 2 }, function () { ketupat(k, -300, 180, 0.8); ketupat(k, 320, 180, 0.8); });
  put(k, e, 5, 580, 1380, function () { k.g(0, 0, { s: 2.2 + Math.sin(e.t * 3) * 0.1 }, function () { k.P(HEART, C.acc); }); });
  o.plant(k, 170, 1600, 1.7, e.t);
  o.plant(k, 910, 1600, 1.7, e.t);
}

export var SEASON_RECIPES = {
  schoolgate: schoolgate, kite: kite, tent: tent, blankets: blankets, flashlight: flashlight, picnic: picnic, park: park, bottles: bottles, trash: trash, watering: watering, garden: garden, pot: pot,
  ramadhan: ramadhan, mosque: mosque, prayer: prayer, dates: dates, market: market, suhoor: suhoor, ricecooker: ricecooker, iftar: iftar, halfday: halfday, mushaf: mushaf, charity: charity, rantang: rantang,
  zakat: zakat, ricemeasure: ricemeasure, shoes: shoes, ketupat: ketupats, cookies: cookies, outfit: outfit, iron: iron, roadtrip: roadtrip, unplug: unplug, feast: feast, boilpot: boilpot, teatable: teatable, hamper: hamper, greet: greet
};
