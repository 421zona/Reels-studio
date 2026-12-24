// Gambar kegiatan liburan: memilah barang untuk donasi, berkarya, memasak,
// ke perpustakaan, dan merawat barang. Hanya benda; tanpa orang atau hewan.
import * as o from './objects.js';
import {floor, table, wall, windowPane} from './places.js';
import {clamp01, ease, pop} from './pen.js';
import {HEART, SHADE, STAR, inAt, openBook, pencil, put, room} from './recipes-life.js';
import {label} from './recipes-alt.js';

var KRAFT = '#D9AE78';
var KRAFT_L = '#E8C799';
var KRAFT_D = '#B98C58';
var KRAFT_DD = '#8A5F38';
var CHECK = 'M-26 2L-6 24L28-20';

function heart(k, x, y, s, color) {
  k.g(x, y, { s: s }, function () { k.P(HEART, color || k.C.acc); });
}
function tick(k, x, y, s) {
  k.g(x, y, { s: s }, function () { k.E(0, 0, 58, 58, k.C.leaf); k.L(CHECK, '#FFFFFF', 15); });
}
// Kardus terbuka: bagian belakang dulu, isinya, lalu bagian depan.
function carton(k, x, y, w, h, front) {
  k.g(x, y, null, function () {
    if (!front) {
      k.P('M' + -w / 2 + ' ' + -h + 'L' + (-w / 2 + 50) + ' ' + (-h - 70) + 'H' + (w / 2 - 50) + 'L' + w / 2 + ' ' + -h + 'Z', KRAFT_DD);
      return;
    }
    k.R(-w / 2, -h, w, h, 10, KRAFT);
    k.R(-w / 2, -h, w, 16, 0, KRAFT_D);
    k.R(-w / 2, -30, w, 30, 8, KRAFT_D);
    k.P('M' + -w / 2 + ' ' + -h + 'L' + (-w / 2 - 90) + ' ' + (-h + 84) + 'L' + (-w / 2 - 40) + ' ' + (-h + 110) + 'L' + (-w / 2 + 6) + ' ' + (-h + 24) + 'Z', KRAFT_L);
    k.P('M' + w / 2 + ' ' + -h + 'L' + (w / 2 + 90) + ' ' + (-h + 84) + 'L' + (w / 2 + 40) + ' ' + (-h + 110) + 'L' + (w / 2 - 6) + ' ' + (-h + 24) + 'Z', KRAFT_L);
  });
}
// Kardus tertutup rapi dengan lakban.
function parcel(k, x, y, w, h) {
  k.g(x, y, null, function () {
    k.P('M' + -w / 2 + ' ' + -h + 'L' + (-w / 2 + 50) + ' ' + (-h - 80) + 'H' + (w / 2 - 50) + 'L' + w / 2 + ' ' + -h + 'Z', KRAFT_L);
    k.R(-w / 2, -h, w, h, 10, KRAFT);
    k.R(-w / 2, -h, w, 12, 0, KRAFT_D);
    k.P('M-34 ' + (-h - 80) + 'H34L42 ' + -h + 'H-42Z', k.C.hiL);
    k.R(-42, -h, 84, h * 0.32, 0, k.C.hi);
  });
}
function upright(k, x, y, w, h, color, band, rot) {
  k.g(x, y, { r: rot || 0 }, function () {
    k.R(-w / 2, -h, w, h, 8, color);
    k.R(-w / 2, -h + 34, w, 16, 0, band);
    k.R(-w / 2, -54, w, 16, 0, band);
    k.R(-w / 2 + 8, -h + 10, 7, h - 20, 3, 'rgba(255,255,255,0.3)');
  });
}
function lying(k, x, y, w, color) {
  k.R(x - w / 2, y - 62, w, 62, 12, color);
  k.R(x - w / 2 + 22, y - 50, w - 22, 38, 4, '#FFFDF4');
  k.L('M' + (x - w / 2 + 40) + ' ' + (y - 38) + 'H' + (x + w / 2 - 6) + 'M' + (x - w / 2 + 40) + ' ' + (y - 24) + 'H' + (x + w / 2 - 6), k.C.cerS, 4);
}
function backpack(k, x, y, s, r, fn) {
  var C = k.C;
  k.g(x, y, { s: s, r: r || 0 }, function () {
    k.L('M-60-470Q0-560 60-470', C.accD, 26);
    k.R(-236, -300, 60, 230, 28, C.accD);
    k.R(176, -300, 60, 230, 28, C.accD);
    k.P('M-200-300Q-200-490 0-490Q200-490 200-300V-40Q200 0 160 0H-160Q-200 0-200-40Z', C.acc);
    k.L('M-150-330Q0-390 150-330', C.accD, 12);
    k.R(-140, -230, 280, 180, 34, C.hi);
    k.L('M-110-180H110', C.hiD, 10);
    k.R(60, -184, 16, 44, 8, C.steel);
    if (fn) fn();
  });
}
function suds(k, e, list) {
  list.forEach(function (b, i) { o.bubble(k, b[0] + Math.sin(e.t * 1.4 + i) * 8, b[1] - ((e.t * 34 + i * 17) % 60), b[2]); });
}
function crayon(k, x, y, rot, color, s) {
  k.g(x, y, { r: rot, s: s || 1 }, function () {
    k.P('M-26-60L-10-6H10L26-60Z', color);
    k.R(-30, -270, 60, 214, 10, color);
    k.R(-30, -230, 60, 140, 0, 'rgba(255,255,255,0.45)');
    k.L('M-30-214H30M-30-106H30', 'rgba(0,0,0,0.25)', 7);
  });
}
function tag(k, x, y, r, fn) {
  k.g(x, y, { r: r }, function () {
    k.P('M-80-40L-40-80H110V80H-40L-80 40Z', '#FFFFFF');
    k.E(-46, 0, 13, 13, k.C.accD);
    fn();
  });
}

// ---------- donasi ----------
// Isi kardus mengikuti naskah: buku, mainan, baju, atau campuran.
function donate(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(540, 1650, 400, 42, SHADE);
  carton(k, 540, 1640, 620, 400, false);
  var d = e.detail;
  var things = {
    books: [function () { upright(k, 0, 0, 90, 330, C.blue, C.hi); }, function () { upright(k, 0, 0, 74, 290, C.acc, '#FFFFFF'); }, function () { upright(k, 0, 0, 100, 350, C.leaf, C.hiL); }, function () { upright(k, 0, 0, 84, 300, C.hi, C.accD, 8); }],
    toys: [function () { o.toy(k, 0, -120, 1.8, 'ball'); }, function () { o.toy(k, 0, -130, 1.6, 'blocks'); }, function () { o.toy(k, 0, -150, 1.7, 'car'); }, function () { k.R(-12, -330, 24, 330, 8, C.woodD); [[C.acc, 90], [C.hi, 76], [C.blue, 62], [C.leaf, 48]].forEach(function (r, i) { k.R(-r[1], -190 - i * 40, r[1] * 2, 36, 18, r[0]); }); }],
    clothes: [function () { o.shirt(k, 0, -190, 1.25, C.blue, -8); }, function () { o.folded(k, 0, -80, 230, 3, [C.hi, '#FFFFFF', C.acc]); }, function () { o.shirt(k, 0, -200, 1.2, C.acc, 8); }, function () { o.folded(k, 0, -60, 170, 2, [C.leafL, C.cabL]); }]
  };
  var set = things[d] || [things.books[0], things.toys[0], things.clothes[0], things.books[3]];
  [[330, 0], [470, 1], [610, 2], [750, 3]].forEach(function (p, i) {
    var q = clamp01((e.t - 0.15 - i * 0.24) / 0.42);
    if (q > 0) k.g(p[0], 1420 - (1 - ease(q)) * 520, { a: q * 4, r: (1 - ease(q)) * (i % 2 ? 18 : -18) }, set[p[1]]);
  });
  carton(k, 540, 1640, 620, 400, true);
  k.E(540, 1450, 104, 104, '#FFFFFF');
  heart(k, 540, 1456, 1.25 + Math.sin(e.t * 3) * 0.07);
}
function deliver(k, e) {
  var C = k.C;
  wall(k, false, false);
  // teras tujuan: pintu, lampu, dan kardus yang sudah sampai
  k.R(350, 640, 380, 830, 16, C.cabD);
  k.R(382, 672, 316, 798, 8, C.cab);
  k.R(420, 716, 240, 250, 10, C.cabL);
  k.R(420, 1010, 240, 200, 10, C.cabL);
  k.E(664, 1090, 18, 18, C.hi);
  k.R(800, 760, 100, 150, 20, C.accD);
  k.g(0, 0, { a: 0.8 + 0.2 * Math.sin(e.t * 3) }, function () { k.R(818, 784, 64, 100, 12, C.hiL); });
  floor(k, 1460);
  o.plant(k, 150, 1520, 1.7, e.t);
  k.R(240, 1490, 600, 70, 20, C.accD);
  k.E(560, 1660, 380, 36, SHADE);
  put(k, e, 0, 450, 1650, function () { parcel(k, 0, 0, 400, 290); k.E(0, -90, 62, 62, '#FFFFFF'); heart(k, 0, -86, 0.75); });
  put(k, e, 3, 800, 1650, function () { parcel(k, 0, 0, 260, 200); });
  put(k, e, 5, 460, 1280, function () { parcel(k, 0, 0, 280, 180); k.E(0, -66, 40, 40, '#FFFFFF'); heart(k, 0, -63, 0.48); });
}
function toysort(k, e) {
  var C = k.C;
  room(k, e, 1450);
  // kiri: disimpan (bintang); kanan: dibagikan (hati)
  [[300, C.blue, 0], [780, C.acc, 1]].forEach(function (b, i) {
    k.E(b[0], 1650, 230, 30, SHADE);
    k.P('M' + (b[0] - 200) + ' 1340L' + (b[0] - 170) + ' 1290H' + (b[0] + 170) + 'L' + (b[0] + 200) + ' 1340Z', 'rgba(0,0,0,0.35)');
    (i ? [['car', -80], ['blocks', 70]] : [['ball', -70], ['book', 80]]).forEach(function (t, j) {
      var q = clamp01((e.t - 0.3 - (i * 2 + j) * 0.26) / 0.5);
      var from = 540 - b[0] - t[1];
      if (q > 0) k.g(b[0] + t[1] + (1 - ease(q)) * from, 1370 - Math.sin(q * Math.PI) * 280, { r: (1 - q) * 40, s: Math.min(1, q * 3) }, function () { o.toy(k, 0, 0, 1.55, t[0]); });
    });
    k.P('M' + (b[0] - 206) + ' 1340H' + (b[0] + 206) + 'L' + (b[0] + 170) + ' 1640H' + (b[0] - 170) + 'Z', b[1]);
    k.R(b[0] - 216, 1318, 432, 48, 20, i ? C.accD : 'rgba(0,0,0,0.25)');
    k.E(b[0], 1500, 78, 78, '#FFFFFF');
    if (i) heart(k, b[0], 1505, 0.95); else k.g(b[0], 1504, { s: 0.95 }, function () { k.P(STAR, C.hiD); });
  });
}
function toycheck(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(470, 1640, 330, 38, SHADE);
  k.g(470, 1630, { s: pop(e.t / 0.45) }, function () {
    k.P('M-150-240L-90-390H90L170-240Z', C.blue);
    k.P('M-116-240L-70-350H-14V-240Z', '#DDF0F5');
    k.P('M12-240V-350H74L126-240Z', '#DDF0F5');
    k.R(-300, -250, 610, 160, 56, C.hi);
    k.R(-300, -146, 610, 22, 0, C.hiD);
    k.E(282, -188, 20, 26, '#FFFFFF');
    [-170, 170].forEach(function (x) { k.g(x, -72, { r: e.t * 160 }, function () { k.E(0, 0, 80, 80, C.ink); k.E(0, 0, 42, 42, C.steel); [0, 60, 120].forEach(function (r) { k.g(0, 0, { r: r }, function () { k.R(-36, -5, 72, 10, 4, C.steelD); }); }); }); });
  });
  // kaca pembesar menyusuri mainan
  var x = 330 + ease((e.t - 0.4) / 1.8) * 320;
  k.g(x, 1380 + Math.sin(e.t * 2) * 10, null, function () {
    k.g(0, 0, { r: 42 }, function () { k.R(-22, 130, 44, 230, 20, C.woodD); });
    k.E(0, 0, 136, 136, 'rgba(255,255,255,0.35)');
    k.O(0, 0, 136, C.steelD, 26);
    k.L('M-84-40Q-64-84-20-92', '#FFFFFF', 14);
  });
  tick(k, 850, 1130, 1.7 * inAt(e, 9));
}
function toywash(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(540, 1650, 400, 40, SHADE);
  k.E(540, 1330, 380, 70, C.water);
  o.toy(k, 330, 1350, 1.9, 'ball');
  k.g(560, 1340 + Math.sin(e.t * 2.4) * 10, { r: Math.sin(e.t * 2) * 5 }, function () { o.toy(k, 0, 0, 1.8, 'blocks'); });
  k.g(780, 1350 - Math.sin(e.t * 2.4) * 10, { r: 10 }, function () { o.toy(k, 0, 0, 1.6, 'car'); });
  [230, 320, 420, 520, 620, 720, 810, 860].forEach(function (x, i) { k.E(x, 1350 + (i % 2) * 14, 56, 44, i % 3 ? '#FFFFFF' : '#EAF6FA'); });
  k.P('M130 1340H950L870 1600Q862 1640 820 1640H260Q218 1640 210 1600Z', C.blue);
  k.R(110, 1318, 860, 54, 26, 'rgba(255,255,255,0.45)');
  k.L('M210 1410L250 1570', 'rgba(255,255,255,0.4)', 18);
  suds(k, e, [[240, 1230, 40], [440, 1080, 30], [690, 1060, 44], [880, 1200, 34], [560, 960, 24]]);
}
function bookshelf(k, e) {
  var C = k.C;
  wall(k, false, false);
  floor(k, 1560);
  k.R(130, 640, 820, 960, 16, C.woodD);
  k.R(160, 670, 760, 900, 8, C.dark ? '#6B4B30' : '#8F6540');
  [670, 980, 1290].forEach(function (y, r) {
    var x = 176;
    for (var i = 0; i < 9; i++) {
      var w = [70, 86, 62, 78][(i + r) % 4];
      var h = [250, 220, 268, 236][(i * 3 + r) % 4];
      if (x + w > 912) break;
      var q = ease((e.t - 0.08 * i - r * 0.1) / 0.35);
      k.g(x + w / 2, y + 282, { sy: Math.max(0.02, q) }, function () { upright(k, 0, 0, w - 6, h, [C.acc, C.blue, C.hi, C.leaf, C.cab][(i + r * 2) % 5], i % 2 ? '#FFFFFF' : C.accD); });
      x += w;
    }
    k.R(150, y + 280, 780, 28, 4, C.wood);
  });
  // tidak muat lagi: buku ditumpuk di atas dan di lantai
  put(k, e, 6, 860, 1680, function () { lying(k, 0, 0, 260, C.acc); lying(k, -14, -62, 230, C.blue); lying(k, 10, -124, 210, C.hi); });
  put(k, e, 8, 200, 1690, function () { lying(k, 0, 0, 240, C.leaf); lying(k, 16, -62, 200, C.cab); });
}
function booksort(k, e) {
  var C = k.C;
  room(k, e, 1470);
  [[300, 4, 0], [780, 5, 1]].forEach(function (s, side) {
    k.E(s[0], 1640, 210, 28, SHADE);
    for (var i = 0; i < s[1]; i++) {
      var q = clamp01((e.t - 0.15 - (i * 2 + side) * 0.12) / 0.32);
      if (q > 0) k.g(s[0] + [0, 14, -10, 8, -4][i], 1630 - i * 66 - (1 - ease(q)) * 240, { a: q * 3 }, (function (n) { return function () { lying(k, 0, 0, 330 - n * 14, [C.acc, C.blue, C.hi, C.leaf, C.cab][(n + side * 2) % 5]); }; })(i));
    }
    k.g(s[0], side ? 1200 : 1260, { s: 1.35 * inAt(e, 9 + side * 2) }, function () { k.E(0, 0, 76, 76, '#FFFFFF'); if (side) heart(k, 0, 4, 0.95); else k.P(STAR, C.hiD); });
  });
}
// Tumpukan buku pilihan; jumlahnya mengikuti angka di naskah.
function favbooks(k, e) {
  var C = k.C;
  room(k, e, 1470);
  var n = Math.max(2, Math.min(5, e.count || 3));
  var gap = 660 / n;
  k.E(540, 1640, 420, 36, SHADE);
  k.R(130, 1610, 820, 34, 10, C.woodD);
  for (var i = 0; i < n; i++) (function (j) {
    var h = [430, 480, 400, 460, 420][j];
    var w = Math.min(200, gap - 16);
    put(k, e, j * 2, 210 + gap * (j + 0.5), 1610, function () {
      k.R(-w / 2, -h, w, h, 14, [C.acc, C.blue, C.leaf, C.cab, C.hi][j]);
      k.R(-w / 2, -h, 20, h, 10, 'rgba(0,0,0,0.2)');
      k.R(-w / 2 + 36, -h + 44, w - 56, 26, 8, 'rgba(255,255,255,0.75)');
      k.g(8, -h * 0.45, { s: w / 210, r: Math.sin(e.t * 2 + j) * 6 }, function () { k.E(0, 0, 84, 84, '#FFFFFF'); k.P(STAR, C.hiD); });
    });
  })(i);
  k.R(130, 1490, 34, 150, 10, C.woodD);
  k.R(916, 1490, 34, 150, 10, C.woodD);
}
function bookmend(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(540, 1640, 420, 38, SHADE);
  openBook(k, 540, 1440, 1.25, 1);
  // halaman lepas kembali ke tempatnya, lalu direkatkan
  var back = ease((e.t - 0.3) / 0.8);
  k.g(740 + (1 - back) * 110, 1390 - (1 - back) * 190, { r: (1 - back) * 22 }, function () { k.P('M-180-190Q-40-220 150-190V120Q-40 84-180 130Z', '#FFFFFF'); for (var i = 0; i < 4; i++) k.L('M-140 ' + (-130 + i * 56) + 'Q0 ' + (-154 + i * 56) + ' 110 ' + (-134 + i * 56), C.cerS, 13); });
  k.g(556, 1380, { s: clamp01((e.t - 1.1) * 4) }, function () { [-110, 40].forEach(function (y) { k.g(0, y, { r: -4 }, function () { k.R(-84, -28, 168, 56, 4, 'rgba(255,214,120,0.85)'); k.L('M-60-10H60', 'rgba(255,255,255,0.7)', 8); }); }); });
  put(k, e, 3, 880, 1590, function () { k.O(0, 0, 84, C.hi, 46); k.O(0, 0, 58, C.accD, 12); k.R(60, -106, 130, 40, 4, 'rgba(255,214,120,0.9)'); });
}
function smallshirt(k, e) {
  var C = k.C;
  room(k, e, 1600);
  k.L('M120 760H960', C.woodD, 20);
  k.g(330, 768, { r: Math.sin(e.t * 1.6) * 3, s: inAt(e, 0) }, function () { k.L('M0 0V50M-80 90L0 50L80 90', C.steelD, 10); o.shirt(k, 0, 250, 1.5, C.hi); });
  k.g(720, 768, { r: Math.sin(e.t * 1.6 + 1) * 2, s: inAt(e, 2) }, function () { k.L('M0 0V50M-130 120L0 50L130 120', C.steelD, 10); o.shirt(k, 0, 390, 2.6, C.blue); });
  // pita ukur: baju kecil vs ukuran sekarang
  var h = ease((e.t - 0.6) / 1) * 640;
  k.R(476, 830, 72, Math.max(20, h), 8, '#FFE08A');
  for (var i = 1; i * 40 < h; i++) k.R(476, 830 + i * 40, i % 2 ? 26 : 44, 7, 0, C.ink);
  k.L('M210 1190H450', C.accD, 10);
  put(k, e, 7, 330, 1330, function () { k.L('M0 70V-60M-46-14L0-64L46-14', C.leaf, 22); });
}
function sizebox(k, e) {
  var C = k.C;
  room(k, e, 1450);
  [[215, 'S', 230, 210], [510, 'M', 280, 270], [845, 'L', 330, 330]].forEach(function (b, i) {
    put(k, e, i * 2, b[0], 1640, function () {
      k.E(0, 4, b[2] * 0.6, 24, SHADE);
      k.g(0, -b[3] + 26, null, function () { o.folded(k, 0, 0, b[2] - 60, 3, [[C.acc, '#FFFFFF', C.hi], [C.blue, C.hiL, C.leafL], [C.cabL, C.acc, '#FFFFFF']][i]); });
      k.R(-b[2] / 2, -b[3], b[2], b[3], 10, KRAFT);
      k.R(-b[2] / 2, -b[3], b[2], 18, 0, KRAFT_D);
      k.R(-70, -b[3] / 2 - 56, 140, 130, 14, '#FFFFFF');
      label(k, e, b[1], 0, -b[3] / 2 + 14, 100, C.accD);
    });
  });
}

// ---------- berkarya ----------
function cardboard(k, e) {
  var C = k.C;
  room(k, e, 1450);
  k.E(540, 1650, 430, 40, SHADE);
  put(k, e, 0, 380, 1640, function () { k.R(-250, -330, 500, 330, 8, KRAFT); k.R(-250, -330, 500, 16, 0, KRAFT_D); k.P('M-250-330L-320-420H-60L-20-330ZM250-330L320-420H60L20-330Z', KRAFT_L); k.L('M-190-70V-130M-214-110L-190-134L-166-110M-140-70V-130M-164-110L-140-134L-116-110', KRAFT_DD, 9); });
  put(k, e, 3, 790, 1640, function () { k.R(-150, -220, 300, 220, 8, KRAFT_L); k.R(-150, -220, 300, 14, 0, KRAFT_D); k.R(-26, -220, 52, 90, 0, C.hiL); });
  put(k, e, 5, 390, 1230, function () { k.g(0, 0, { r: -5 }, function () { k.R(-140, -150, 280, 150, 8, KRAFT_L); k.R(-24, -150, 48, 60, 0, C.hiL); }); });
  put(k, e, 7, 810, 1420, function () { [-60, 10, 74].forEach(function (x, i) { k.g(x, 0, { r: -10 + i * 10 }, function () { k.R(-30, -230, 60, 230, 8, KRAFT); k.E(0, -230, 30, 11, KRAFT_DD); }); }); });
}
function boxhouse(k, e) {
  var C = k.C;
  room(k, e, 1480);
  k.E(540, 1650, 400, 40, SHADE);
  k.g(540, 1640, { s: pop(e.t / 0.5) }, function () {
    k.R(120, -790, 80, 180, 4, KRAFT_D);
    k.P('M-390-470L0-790L390-470Z', C.acc);
    for (var i = 0; i < 5; i++) k.L('M' + (-250 + i * 125) + '-500q30 40 62 0', C.accD, 10);
    k.R(-310, -480, 620, 480, 6, KRAFT);
    k.L('M-280-440V-30M280-440V-30', KRAFT_D, 8);
    k.g(-60, 0, { sx: 1 - 0.45 * ease((e.t - 0.6) / 0.6) }, function () { k.R(0, -270, 150, 270, 6, C.blue); k.E(118, -130, 12, 12, C.hi); });
    [-230, 140].forEach(function (x) { k.R(x, -390, 110, 110, 6, '#FFE9B5'); k.L('M' + (x + 55) + '-390V-280M' + x + '-335H' + (x + 110), '#FFFFFF', 9); });
    heart(k, 0, -590, 0.9, '#FFFFFF');
  });
  put(k, e, 6, 170, 1640, function () { k.R(-9, -130, 18, 130, 4, KRAFT_DD); k.E(0, -190, 84, 92, C.leaf); });
  put(k, e, 7, 940, 1650, function () { o.toy(k, 0, 0, 1.2, 'car'); });
}
function drawcard(k, e) {
  var C = k.C;
  room(k, e, 1500);
  k.g(520, 1130, { r: -2 }, function () {
    k.R(-370, -430, 760, 940, 12, 'rgba(60,40,20,0.22)');
    k.R(-380, -450, 760, 940, 12, KRAFT);
    k.L('M-350-420H350M-350 460H350', KRAFT_D, 7);
    var q = ease((e.t - 0.2) / 1.2);
    k.ctx.save();
    k.ctx.setLineDash([2400 * q, 3000]);
    k.L('M-110 460V60Q-110-40 0-40T110 60V460', KRAFT_DD, 15);
    k.ctx.restore();
    k.g(0, 0, { a: clamp01((e.t - 0.9) * 3) }, function () { [-300, 150].forEach(function (x) { k.L('M' + x + '-300H' + (x + 150) + 'V-150H' + x + 'ZM' + (x + 75) + '-300V-150M' + x + '-225H' + (x + 150), KRAFT_DD, 13); }); k.E(66, 250, 14, 14, KRAFT_DD); });
  });
  var s = clamp01((e.t - 0.2) / 1.2);
  pencil(k, 410 + s * 230 + Math.sin(e.t * 12) * (s < 1 ? 8 : 0), 1540 - Math.sin(s * Math.PI) * 440, 28, 1.5);
}
function scissors(k, e) {
  var C = k.C;
  room(k, e, 1430);
  var cut = ease((e.t - 0.3) / 2);
  k.R(120, 1090, 840, 480, 14, 'rgba(60,40,20,0.22)');
  k.R(110, 1070, 840, 230 - cut * 14, 12, KRAFT_L);
  k.R(110, 1314 + cut * 14, 840, 230, 12, KRAFT);
  k.R(110 + cut * 600, 1294, 840 - cut * 600, 26, 0, KRAFT);
  k.L('M' + (150 + cut * 600) + ' 1307H930', KRAFT_DD, 1);
  for (var i = 0; i < 14; i++) if (150 + i * 58 > 130 + cut * 600) k.R(150 + i * 58, 1302, 32, 9, 4, KRAFT_DD);
  var snip = 13 + Math.sin(e.t * 9) * 11 * (cut < 1 ? 1 : 0.2);
  k.g(110 + cut * 600, 1307, null, function () {
    [1, -1].forEach(function (d) {
      k.g(0, 0, { r: d * snip }, function () {
        k.P('M-10-20Q150-26 250 0Q150 18-10 20Z', d > 0 ? C.steel : C.steelD);
        k.L('M0 0L-110 ' + d * -30, C.acc, 34);
        k.g(-190, d * -58, { r: d * 16 }, function () { k.ctx.beginPath(); k.ctx.ellipse(0, 0, 94, 58, 0, 0, Math.PI * 2); k.ctx.strokeStyle = C.acc; k.ctx.lineWidth = 32; k.ctx.stroke(); });
      });
    });
    k.E(0, 0, 18, 18, C.hi);
  });
}
function crayons(k, e) {
  var C = k.C;
  room(k, e, 1470);
  // gambar pemandangan: matahari, bukit, rumah
  k.g(540, 1160, { r: -2 }, function () {
    k.R(-370, -350, 760, 620, 12, 'rgba(60,40,20,0.2)');
    k.R(-380, -366, 760, 620, 12, '#FFFFFF');
    k.g(230, -240, { s: inAt(e, 0) }, function () { k.E(0, 0, 62, 62, C.hi); for (var i = 0; i < 8; i++) k.g(0, 0, { r: i * 45 }, function () { k.R(-6, -104, 12, 28, 6, C.hi); }); });
    k.g(0, 0, { a: clamp01((e.t - 0.5) * 3) }, function () { k.P('M-350 224V60Q-190-70-20 60T350 20V224Z', C.leafL); for (var i = 0; i < 9; i++) k.L('M' + (-330 + i * 76) + ' 200l46-80', C.leaf, 10); });
    k.g(-90, 100, { s: inAt(e, 6) }, function () { k.R(-90, -130, 180, 130, 4, C.acc); k.P('M-120-126L0-230L120-126Z', C.blue); k.R(-26, -80, 52, 80, 4, '#FFFFFF'); });
  });
  [[190, -14, C.acc], [340, 6, C.hi], [490, -5, C.blue], [640, 10, C.leaf]].forEach(function (c, i) { put(k, e, i, c[0], 1650, function () { k.g(0, 0, { r: 78 + c[1] }, function () { crayon(k, 0, 0, 0, c[2], 0.8); }); }); });
  crayon(k, 780 + Math.sin(e.t * 6) * 34, 1390, 30, C.leaf, 1.35);
}

// ---------- dapur ----------
function apron(k, e) {
  var C = k.C;
  wall(k, false, true);
  table(k, 1620);
  k.R(130, 690, 820, 44, 14, C.woodD);
  [[350, 1.25, C.acc, C.hi], [740, 0.85, C.blue, '#FFFFFF']].forEach(function (a, i) {
    k.E(a[0], 740, 18, 26, C.steelD);
    k.g(a[0], 750, { s: a[1] * inAt(e, i * 3), r: Math.sin(e.t * 1.7 + i) * 3 }, function () {
      k.L('M-86 150Q-70 10 0 0Q70 10 86 150', a[3], 18);
      k.L('M-160 330Q-230 380-210 470M160 330Q230 380 210 470', a[3], 16);
      k.P('M-100 140H100Q106 270 170 320V600Q170 640 130 640H-130Q-170 640-170 600V320Q-106 270-100 140Z', a[2]);
      k.R(-100, 134, 200, 26, 8, a[3]);
      k.R(-94, 390, 188, 140, 20, a[3]);
      heart(k, 0, 460, 0.7, a[2]);
    });
  });
  k.g(560, 735, { r: Math.sin(e.t * 2) * 5, s: inAt(e, 6) }, function () { k.L('M0 0V200', C.woodD, 20); k.E(0, 250, 40, 60, C.wood); });
}
function handwash(k, e) {
  var C = k.C;
  wall(k, false, true);
  table(k, 1400);
  k.E(480, 1640, 360, 34, SHADE);
  k.E(480, 1400, 360, 74, C.cerS);
  k.E(480, 1400, 316, 54, '#CFE7EE');
  o.faucet(k, 330, 1350, 1.9, 270, e.t);
  k.P('M120 1404Q480 1520 840 1404Q820 1640 600 1640H360Q140 1640 120 1404Z', C.cer);
  put(k, e, 2, 880, 1420, function () {
    k.R(-84, -270, 168, 270, 40, C.acc);
    k.R(-54, -190, 108, 110, 18, '#FFFFFF');
    k.g(0, -132, { s: 1.2 }, function () { k.P('M0-34Q26 6 0 26Q-26 6 0-34Z', C.water); });
    k.R(-22, -330, 44, 70, 8, C.cer);
    k.g(0, Math.max(0, Math.sin(e.t * 4)) * 18, null, function () { k.L('M0-350H-90V-326', C.cer, 28); });
  });
  suds(k, e, [[540, 1330, 44], [640, 1250, 34], [440, 1190, 28], [700, 1120, 40], [580, 1020, 24]]);
}
function mixbowl(k, e) {
  var C = k.C;
  wall(k, false, true);
  table(k, 1440);
  put(k, e, 1, 170, 1520, function () { o.egg(k, -40, 0, 1.1); o.egg(k, 60, 20, 1.1); });
  put(k, e, 3, 920, 1510, function () { k.R(-100, -260, 200, 260, 20, '#FFFFFF'); k.P('M-100-240L-60-300H60L100-240Z', C.cerS); k.R(-100, -170, 200, 90, 0, C.blue); k.g(0, -126, { s: 0.5 }, function () { k.P(HEART, '#FFFFFF'); }); });
  k.E(540, 1650, 300, 36, SHADE);
  k.E(540, 1250, 320, 76, C.cerS);
  k.E(540, 1256, 296, 62, '#F6DD9C');
  var a = e.t * 4;
  k.g(540, 1256, null, function () { k.ctx.beginPath(); k.ctx.ellipse(0, 0, 190, 34, 0, a, a + 4.4); k.ctx.strokeStyle = '#E3BE6C'; k.ctx.lineWidth = 16; k.ctx.lineCap = 'round'; k.ctx.stroke(); });
  k.g(540 + Math.cos(a) * 130, 1250 + Math.sin(a) * 24, { r: 16 + Math.cos(a) * 10 }, function () {
    k.L('M0 0Q-80-130-14-230M0 0Q80-130 14-230M0 0V-230M0 0Q-40-120-6-230M0 0Q40-120 6-230', C.steelD, 11);
    k.R(-22, -510, 44, 290, 20, C.acc);
  });
  k.P('M220 1250Q540 1400 860 1250Q850 1500 690 1620Q670 1640 640 1640H440Q410 1640 390 1620Q230 1500 220 1250Z', C.cab);
  k.L('M222 1262Q540 1410 858 1262', C.cabL, 20);
  k.L('M300 1390Q330 1510 410 1570', 'rgba(255,255,255,0.4)', 20);
}
function oven(k, e) {
  var C = k.C;
  wall(k, false, true);
  floor(k, 1620);
  k.R(170, 760, 740, 880, 30, C.cer);
  k.R(170, 760, 740, 170, 30, C.cerS);
  [290, 420].forEach(function (x, i) { k.g(x, 846, { r: 40 + i * 60 }, function () { k.E(0, 0, 44, 44, C.steelD); k.R(-6, -40, 12, 40, 5, '#FFFFFF'); }); });
  k.R(560, 806, 280, 80, 16, '#20302A');
  k.g(0, 0, { a: 0.6 + 0.4 * Math.sin(e.t * 4) }, function () { k.E(610, 846, 14, 14, C.hi); k.R(646, 838, 160, 16, 8, '#B8F2A8'); });
  k.R(230, 980, 620, 34, 16, C.steelD);
  k.R(230, 1050, 620, 500, 26, '#33261E');
  k.R(256, 1076, 568, 448, 16, '#7A3E1C');
  k.g(0, 0, { a: 0.55 + Math.sin(e.t * 3) * 0.12 }, function () { k.R(256, 1076, 568, 448, 16, '#F2A03D'); });
  k.L('M266 1450H814M266 1500H814', C.steelD, 9);
  var up = ease(e.p / 0.7);
  [350, 540, 730].forEach(function (x) { k.g(x, 1444, null, function () { k.E(0, -84 - up * 20, 76, 38 + up * 34, '#E9B25C'); k.E(-20, -104 - up * 32, 24, 11, '#F8D28A'); k.P('M-76-84H76L56 0H-56Z', C.acc); k.L('M-36-74L-28-8M0-74V-8M36-74L28-8', 'rgba(255,255,255,0.4)', 7); }); });
  k.P('M290 1100H390L300 1400H270V1120Z', 'rgba(255,255,255,0.16)');
}
function muffins(k, e) {
  var C = k.C;
  room(k, e, 1440);
  k.E(540, 1650, 420, 38, SHADE);
  k.P('M440 1540H640L700 1640H380Z', C.cerS);
  k.E(540, 1540, 420, 60, C.cerS);
  k.E(540, 1526, 420, 56, '#FFFFFF');
  function muffin(x, y, s, top, i) {
    put(k, e, i, x, y, function () {
      k.g(0, 0, { s: s }, function () {
        k.P('M-110-130H110L80 0H-80Z', C.acc);
        k.L('M-60-116L-46-12M0-116V-12M60-116L46-12', 'rgba(255,255,255,0.4)', 10);
        k.P('M-130-130Q-150-210-80-220Q-70-300 0-300Q70-300 80-220Q150-210 130-130Q0-96-130-130Z', '#D99A4E');
        k.P('M-90-200Q-70-280 0-280Q70-280 90-200Q50-160 0-190Q-50-160-90-200Z', top);
        [[-40, -230], [10, -250], [46, -222]].forEach(function (p) { k.E(p[0], p[1], 9, 9, C.red); });
      });
    });
  }
  muffin(400, 1330, 0.95, C.hiL, 4);
  muffin(680, 1330, 0.95, '#FFFFFF', 5);
  muffin(260, 1540, 1.1, '#FFFFFF', 0);
  muffin(540, 1550, 1.15, C.hiL, 1);
  muffin(820, 1540, 1.1, '#6B3A1E', 2);
  o.steam(k, 540, 1000, 1, e.t);
}

// ---------- perpustakaan dan jurnal ----------
function library(k, e) {
  var C = k.C;
  wall(k, false, false);
  floor(k, 1560);
  [90, 560].forEach(function (x0, c) {
    k.R(x0, 640, 430, 960, 12, C.woodD);
    for (var r = 0; r < 4; r++) {
      k.R(x0 + 22, 664 + r * 228, 386, 206, 4, C.dark ? '#6B4B30' : '#8F6540');
      for (var i = 0; i < 6; i++) if ((i + r * 2 + c) % 7 !== 6) (function (n) {
        k.g(x0 + 58 + n * 62, 870 + r * 228, { sy: Math.max(0.02, ease((e.t - 0.05 * (n + r + c * 3)) / 0.35)) }, function () { upright(k, 0, 0, 54, 150 + ((n * 37 + r * 23) % 42), [C.acc, C.blue, C.hi, C.leaf, C.cabL][(n + r * 3 + c) % 5], n % 2 ? '#FFFFFF' : C.accD); });
      })(i);
    }
  });
  // tangga geser
  k.g(640 - ease(e.t / 1) * 90, 0, null, function () { k.L('M0 760L-60 1660M170 760L230 1660', C.wood, 28); for (var i = 0; i < 6; i++) k.L('M' + (-8 - i * 9) + ' ' + (890 + i * 132) + 'H' + (178 + i * 9), C.woodL, 24); });
  put(k, e, 7, 890, 1690, function () { lying(k, 0, 0, 250, C.acc); lying(k, 10, -62, 220, C.hi); lying(k, -8, -124, 200, C.blue); });
}
function totebag(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(500, 1650, 340, 38, SHADE);
  k.L('M370 1200Q370 900 500 900T630 1200', C.accD, 30);
  put(k, e, 1, 380, 1330, function () { upright(k, 0, 0, 100, 320, C.blue, C.hi, -6); });
  put(k, e, 2, 500, 1330, function () { upright(k, 0, 0, 90, 360, C.leaf, '#FFFFFF', 2); });
  put(k, e, 3, 610, 1330, function () { upright(k, 0, 0, 100, 310, C.acc, C.hiL, 7); });
  k.P('M230 1190H770L800 1600Q800 1640 760 1640H240Q200 1640 200 1600Z', '#F3E6CC');
  k.L('M236 1230H764', '#D9C49B', 9);
  k.L('M340 1250Q330 980 500 980T660 1250', C.hi, 30);
  k.g(500, 1440, { s: 1.15 }, function () { k.P('M-120-70Q-60-96 0-60Q60-96 120-70V56Q60 30 0 66Q-60 30-120 56Z', C.acc); k.L('M0-56V58', '#F3E6CC', 9); });
  put(k, e, 5, 900, 1640, function () { k.E(0, 4, 90, 16, SHADE); k.R(-66, -300, 132, 300, 36, C.blue); k.R(-66, -190, 132, 70, 0, '#FFFFFF'); k.R(-48, -356, 96, 66, 16, C.accD); });
}
// Tertutup: sampul jurnal; 'open': halaman tempel tiket dan daun.
function journal(k, e) {
  var C = k.C;
  room(k, e, 1470);
  if (e.detail !== 'open') {
    k.E(540, 1650, 320, 36, SHADE);
    k.g(540, 1240, { s: pop(e.t / 0.5), r: -5 }, function () {
      k.R(-250, -340, 540, 740, 24, '#E2D9C8');
      k.R(-280, -360, 540, 740, 28, C.acc);
      k.R(-280, -360, 74, 740, 24, C.accD);
      for (var i = 0; i < 7; i++) { k.E(-244, -290 + i * 98, 15, 15, C.cer); k.L('M-244 ' + (-290 + i * 98) + 'H-312', C.steel, 13); }
      k.R(-140, -250, 330, 210, 18, '#FFFFFF');
      k.g(25, -146, { s: 0.95 * inAt(e, 3) }, function () { k.E(0, 0, 60, 60, C.hi); for (var i = 0; i < 8; i++) k.g(0, 0, { r: i * 45 + e.t * 16 }, function () { k.R(-6, -98, 12, 24, 6, C.hi); }); });
      k.L('M-90 60H140M-90 120H80', 'rgba(255,255,255,0.7)', 16);
      k.R(196, -360, 30, 740, 0, C.hi);
    });
    pencil(k, 890, 1600, 14, 1.35);
    return;
  }
  k.E(540, 1650, 440, 36, SHADE);
  k.g(540, 1330, null, function () {
    k.R(-460, -310, 920, 620, 20, C.acc);
    k.R(-440, -330, 436, 610, 10, '#FFFFFF');
    k.R(4, -330, 436, 610, 10, '#FBF5E8');
    k.L('M0-330V280', C.cerS, 10);
    k.g(-220, -180, { s: inAt(e, 1), r: -6 }, function () { k.R(-160, -76, 320, 152, 14, C.hi); k.R(-136, -52, 190, 104, 8, '#FFFFFF'); for (var i = 0; i < 6; i++) k.E(84, -56 + i * 23, 6, 6, '#FFFFFF'); k.g(-40, 0, { s: 0.6 }, function () { k.P(STAR, C.accD); }); });
    k.g(-220, 90, { s: inAt(e, 4), r: 4 }, function () { k.R(-150, -100, 300, 210, 8, C.blue); k.P('M-150 110V50L-60-30L20 50L70 10L150 80V110Z', C.leaf); k.E(80, -44, 30, 30, C.hiL); });
    [[130, -160, -20, C.leaf], [300, -120, 24, '#C98A3C'], [220, 60, 6, C.accD]].forEach(function (l, i) {
      k.g(l[0], l[1], { s: 2.1 * inAt(e, 6 + i * 2), r: l[2] }, function () { k.P('M0 44C-48 6-34-46 0-70C34-46 48 6 0 44Z', l[3]); k.L('M0 60V-50M0 10L-18-8M0 10L18-8M0-14L-14-30M0-14L14-30', 'rgba(255,255,255,0.6)', 4); });
      k.g(l[0], l[1] + 96, { s: inAt(e, 7 + i * 2), r: l[2] }, function () { k.R(-46, -16, 92, 32, 3, 'rgba(255,214,120,0.8)'); });
    });
  });
}

// ---------- merawat barang sekolah ----------
function bagwash(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(520, 1650, 330, 38, SHADE);
  var clean = ease((e.t - 0.6) / 1.8);
  backpack(k, 520, 1640, 1.35, 0, function () { [[-120, -390, 0.8], [110, -120, 0.9], [-80, -110, 0.7], [90, -340, 0.6]].forEach(function (s) { o.splat(k, s[0], s[1], s[2], C.grimeD, 0.85 * (1 - clean)); }); });
  var x = 520 + Math.sin(e.t * 3.2) * 170;
  k.g(x, 1330 + Math.sin(e.t * 1.6) * 60, { r: -10 }, function () { k.R(-130, -60, 260, 70, 26, C.blue); k.R(-110, -110, 220, 60, 26, C.blue); for (var i = 0; i < 9; i++) k.R(-116 + i * 27, 8, 14, 46, 5, '#FFFFFF'); });
  [[330, 1610, 60], [430, 1640, 50], [610, 1640, 56], [720, 1610, 60]].forEach(function (b) { k.E(b[0], b[1], b[2], b[2] * 0.7, '#FFFFFF'); });
  suds(k, e, [[230, 1300, 42], [820, 1240, 48], [300, 1030, 30], [760, 1000, 34], [900, 1440, 30]]);
}
function emptybag(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(560, 1640, 420, 38, SHADE);
  backpack(k, 540, 700, 1.02, 180 + Math.sin(e.t * 9) * (e.t < 1.6 ? 5 : 0));
  var things = [
    [200, 1610, -70, function () { pencil(k, 0, 0, 0, 0.75); }],
    [400, 1630, 0, function () { lying(k, 0, 0, 240, C.blue); }],
    [640, 1620, 14, function () { k.P('M-60 10L-76-40L-30-84L20-70L66-92L80-30L40 14Z', '#FFFFFF'); k.L('M-40-20L0-54L30-20L56-60', C.cerS, 9); }],
    [800, 1640, -8, function () { k.R(-60, -80, 120, 80, 14, C.hi); k.R(-60, -80, 120, 30, 10, C.blue); }],
    [930, 1600, 0, function () { k.E(0, -10, 34, 34, C.hiD); k.E(0, -10, 24, 24, C.hi); }],
    [530, 1540, 78, function () { crayon(k, 0, 0, 0, C.acc, 0.6); }]
  ];
  things.forEach(function (t, i) {
    var q = clamp01((e.t - 0.35 - i * 0.16) / 0.5);
    if (q > 0) k.g(540 + (t[0] - 540) * ease(q), 1230 + (t[1] - 1230) * q * q, { r: t[2] + (1 - q) * 160 }, t[3]);
  });
}
function shoebrush(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(480, 1650, 400, 38, SHADE);
  var clean = ease((e.t - 0.5) / 1.8);
  k.g(440, 1630, { s: 3.6 }, function () {
    k.P('M-84-92Q-54-100-20-88Q0-50 50-40Q92-30 92-8V0H-84Z', C.ink);
    k.P('M-84-92Q-54-100-20-88L-26-70Q-54-80-84-74Z', C.blue);
    k.R(-90, -14, 188, 20, 9, '#FFFFFF');
    k.L('M-22-66L2-78M-10-52L16-64M6-40L32-52', '#FFFFFF', 7);
    k.g(0, 0, { a: 1 - clean }, function () { o.splat(k, -40, -36, 0.4, C.grime, 0.9); o.splat(k, 46, -20, 0.34, C.grime, 0.9); o.splat(k, 20, -2, 0.3, C.grimeD, 0.8); });
  });
  k.g(560 + Math.sin(e.t * 7) * 70, 1420 + Math.sin(e.t * 7) * 36, { r: 22 }, function () { for (var i = 0; i < 8; i++) k.R(-112 + i * 29, 0, 18, 60, 5, '#FFF3CF'); k.R(-130, -50, 260, 60, 22, C.woodD); k.R(110, -44, 220, 42, 20, C.woodD); });
  put(k, e, 3, 900, 1640, function () { k.R(-90, -86, 180, 86, 26, C.hi); k.R(-56, -62, 112, 38, 16, C.hiL); });
  [[250, 1640, 50], [350, 1652, 42], [600, 1650, 54], [700, 1640, 44]].forEach(function (b) { k.E(b[0], b[1], b[2], b[2] * 0.6, '#FFFFFF'); });
  suds(k, e, [[230, 1210, 36], [720, 1160, 44], [860, 1300, 32], [420, 1080, 26]]);
}
function drying(k, e) {
  var C = k.C;
  wall(k, false, false);
  k.R(0, 1420, 1080, 500, 0, C.leafL);
  k.P('M0 1420Q300 1370 620 1420T1080 1400V1920H0Z', C.leaf);
  // peneduh bergaris: tas dan sepatu diangin-anginkan
  k.R(110, 800, 26, 860, 8, C.woodD);
  k.R(944, 800, 26, 860, 8, C.woodD);
  for (var i = 0; i < 8; i++) { var c = i % 2 ? '#FFFFFF' : C.hi; k.R(70 + i * 118, 680, 118, 150, 0, c); k.E(129 + i * 118, 830, 59, 38, c); }
  k.R(60, 656, 960, 36, 12, C.accD);
  k.P('M150 868H930V1420H150Z', 'rgba(40,40,70,0.1)');
  k.L('M124 930Q540 990 956 930', C.steelD, 9);
  k.g(370, 960, { r: Math.sin(e.t * 1.7) * 4 }, function () { backpack(k, 0, 520, 1, 0); });
  k.g(740, 972, { r: Math.sin(e.t * 1.7 + 1) * 5 }, function () { k.L('M-60 170Q-40 40 0 0Q40 40 60 170', '#FFFFFF', 9); [-62, 62].forEach(function (x, j) { k.g(x, 180, { r: j ? -78 : -102 }, function () { o.shoe(k, -70, 24, 1.7, C.blue, true); }); }); });
  for (var d = 0; d < 5; d++) (function (n) { var f = (e.t * 0.9 + n / 5) % 1; k.g(300 + n * 38, 1500 + f * f * 130, { a: (1 - f) * 0.9 }, function () { k.P('M0-22Q16 6 0 16Q-16 6 0-22Z', C.water); }); })(d);
}

// ---------- puzzle, tukar, hafalan ----------
var PIECE = 'M-100-100H-34C-52-140-34-164 0-164S52-140 34-100H100V-34C140-52 164-34 164 0S140 52 100 34V100H-100V34C-60 52-36 34-36 0S-60-52-100-34Z';
function piece(k, x, y, s, r, color) {
  k.g(x, y, { s: s, r: r }, function () {
    k.g(5, 9, null, function () { k.P(PIECE, 'rgba(50,30,15,0.25)'); });
    k.P(PIECE, color);
    k.L(PIECE, 'rgba(255,255,255,0.4)', 6);
  });
}
function puzzle(k, e) {
  var C = k.C;
  var edge = e.detail === 'edge';
  wall(k, false, false);
  table(k, 1000);
  var colors = [C.acc, C.blue, C.hi, C.leaf];
  k.R(130, 690, 820, 960, 24, C.woodD);
  k.R(160, 720, 760, 900, 12, C.hiL);
  // papan 4x5 kotak; versi tepi hanya mengisi bingkainya
  var w = 180;
  for (var r = 0; r < 5; r++) for (var c = 0; c < 4; c++) (function (r, c) {
    var rim = r === 0 || c === 0 || r === 4 || c === 3;
    if (edge ? !rim : r * 4 + c > 14) return;
    var n = edge ? (r === 0 ? c : c === 3 ? 3 + r : r === 4 ? 10 - c : 14 - r) : r * 4 + c;
    var q = clamp01((e.t - 0.1 - n * 0.09) / 0.3);
    if (q <= 0) return;
    var x = 180 + c * w;
    var y = 730 + r * 176;
    k.g(0, -(1 - ease(q)) * 130, { a: q * 3 }, function () {
      var col = colors[(r * 2 + c + (r % 2)) % 4];
      k.R(x, y, w - 4, 172, 8, col);
      if (c < 3) k.E(x + w + 8, y + 86, 26, 26, col);
      if (r < 4) k.E(x + 88, y + 182, 26, 26, col);
    });
  })(r, c);
  piece(k, 850 + Math.sin(e.t * 1.8) * 12, edge ? 1240 : 1490 - Math.sin(e.t * 1.8) * 12, 0.95, 16 + Math.sin(e.t * 2) * 6, C.acc);
  if (edge) piece(k, 480, 1180, 0.8, -20 + Math.sin(e.t * 2) * 4, C.blue);
}
function puzzlebox(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(520, 1650, 380, 40, SHADE);
  k.g(520, 1640, { s: pop(e.t / 0.45) }, function () {
    k.R(-330, -170, 660, 170, 14, C.accD);
    k.g(0, -120, { r: -7 }, function () {
      k.R(-350, -560, 700, 520, 20, C.acc);
      k.R(-310, -520, 620, 440, 10, '#CDE8F0');
      k.P('M-310-80V-210L-130-360L20-220L130-310L310-170V-80Z', C.leaf);
      k.E(190, -430, 50, 50, C.hi);
      if (e.count) { k.g(240, -100, { s: inAt(e, 4) }, function () { k.E(0, 0, 96, 96, C.hi); label(k, e, String(e.count), 0, 5, e.count > 99 ? 76 : 96, C.ink); }); }
    });
  });
  [[180, 1600, C.hi, 12], [860, 1590, C.blue, -18], [930, 1400, C.leaf, 30]].forEach(function (p, i) { put(k, e, 5 + i * 2, p[0], p[1], function () { piece(k, 0, 0, 0.55, p[3], p[2]); }); });
}
function swap(k, e) {
  var C = k.C;
  room(k, e, 1470);
  var q = ease((e.t - 0.5) / 0.9);
  [[290, 'ball', 0], [790, 'blocks', 1]].forEach(function (b, i) { k.E(b[0], 1650, 200, 28, SHADE); carton(k, b[0], 1640, 320, 230, false); });
  k.g(290 + 500 * q, 1440 - Math.sin(q * Math.PI) * 330, null, function () { o.toy(k, 0, 0, 2, 'ball'); });
  k.g(790 - 500 * q, 1440 - Math.sin(q * Math.PI) * 130, null, function () { o.toy(k, 0, 0, 1.8, 'blocks'); });
  carton(k, 290, 1640, 320, 230, true);
  carton(k, 790, 1640, 320, 230, true);
  heart(k, 290, 1530, 0.9);
  heart(k, 790, 1530, 0.9, C.blue);
  k.g(540, 900, { s: inAt(e, 1) }, function () {
    k.L('M-210 40Q0-130 200 20M200 20L190-70M200 20L108 14', C.acc, 28);
    k.L('M210 130Q0 260-200 140M-200 140L-186 226M-200 140L-110 150', C.blue, 28);
  });
}
function nametag(k, e) {
  var C = k.C;
  room(k, e, 1470);
  k.E(480, 1650, 340, 36, SHADE);
  k.g(470, 1640, { s: pop(e.t / 0.45) }, function () { o.toy(k, 0, 0, 4.4, 'blocks'); });
  k.g(690, 1180, { s: 1.5 * inAt(e, 4), r: Math.sin(e.t * 2) * 4 }, function () {
    k.L('M-46 0Q-120 20-150 90', C.accD, 9);
    tag(k, 0, 0, 8, function () { var q = ease((e.t - 1) / 0.9); if (q > 0) { k.R(-14, -36, 104 * q, 18, 9, C.accD); k.R(-14, 14, 70 * q, 18, 9, C.cerS); } });
  });
  if (e.t > 0.9) pencil(k, 760 + ease((e.t - 1) / 0.9) * 110, 1160 + Math.sin(e.t * 13) * (e.t < 1.9 ? 8 : 0), 24, 1.05);
}
function listen(k, e) {
  var C = k.C;
  room(k, e, 1480);
  k.E(540, 1650, 330, 38, SHADE);
  for (var i = 0; i < 3; i++) (function (j) { var f = (e.t * 0.6 + j / 3) % 1; [-1, 1].forEach(function (d) { k.g(540 + d * (330 + f * 90), 1370, { a: Math.sin(f * Math.PI) * 0.9, sx: d }, function () { k.L('M0-90Q56 0 0 90', C.hi, 20); }); }); })(i);
  k.g(540, 1640, { s: pop(e.t / 0.5) }, function () {
    k.L('M-250-300V-420Q-250-690 0-690T250-420V-300', C.ink, 56);
    k.L('M-150-622Q-80-662 0-662', 'rgba(255,255,255,0.35)', 14);
    [-1, 1].forEach(function (d) { k.R(d * 236 - 74, -400, 148, 300, 64, C.acc); k.R(d * 190 - 44, -380, 88, 260, 40, C.accD); });
  });
  // mushaf kecil di antara headphone: yang disimak bacaan Quran
  k.g(540, 1640, { s: inAt(e, 4) }, function () { k.R(-104, -300, 216, 290, 10, '#E2D9C8'); k.R(-112, -310, 216, 290, 12, '#1F6B55'); k.R(-94, -292, 180, 254, 6, C.hi); k.R(-86, -284, 164, 238, 5, '#1F6B55'); for (var r = 0; r < 8; r++) k.g(-4, -165, { r: r * 45 }, function () { k.P('M0-60Q18-30 0 0Q-18-30 0-60Z', C.hi); }); });
}

export var HOLIDAY_RECIPES = {
  donate: donate, deliver: deliver, toysort: toysort, toycheck: toycheck, toywash: toywash, bookshelf: bookshelf, booksort: booksort, favbooks: favbooks, bookmend: bookmend, smallshirt: smallshirt, sizebox: sizebox,
  cardboard: cardboard, boxhouse: boxhouse, drawcard: drawcard, scissors: scissors, crayons: crayons, apron: apron, handwash: handwash, mixbowl: mixbowl, oven: oven, muffins: muffins,
  library: library, totebag: totebag, journal: journal, bagwash: bagwash, emptybag: emptybag, shoebrush: shoebrush, drying: drying, puzzle: puzzle, puzzlebox: puzzlebox, swap: swap, nametag: nametag, listen: listen
};
