// Resep gambar: satu fungsi per tindakan/benda di naskah.
// e = {t: detik sejak adegan mulai, p: 0..1 adegan, dirty, night, count, place, detail, iconId, drawIcon, font}
import * as o from './objects.js';
import {PLACES, floor, table, wall, windowPane} from './places.js';
import {clamp01, ease, pop} from './pen.js';
import {chalkboard, dayPages, digital, hourglass, notes} from './recipes-alt.js';
import {SCENE_RECIPES} from './recipes-scene.js';
import {HOLIDAY_RECIPES} from './recipes-holiday.js';
import {SEASON_RECIPES} from './recipes-season.js';
import {LIFE_RECIPES, savings, wallet} from './recipes-life.js';

function inAt(e, i, gap) {
  return pop((e.t - 0.25 - i * (gap || 0.13)) / 0.45);
}
function backWall(k, e, y) {
  wall(k, false, e.place === 'kitchen' || e.place === 'laundry');
  table(k, y);
}
function drawPlace(k, e) {
  (PLACES[e.place] || PLACES.living)(k, e);
}

function focus(k, e) {
  drawPlace(k, Object.assign({}, e, { dirty: true }));
  var ctx = k.ctx;
  var cx = 540;
  var cy = e.place === 'kitchen' ? 1150 : 1230;
  var r = 330 + (1 - ease(e.t / 0.7)) * 900 + Math.sin(e.t * 3) * 6;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1080, 1920);
  ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(42,34,28,' + 0.74 * clamp01(e.t / 0.5) + ')';
  ctx.fill();
  ctx.setLineDash([34, 24]);
  ctx.lineDashOffset = -e.t * 40;
  ctx.lineCap = 'round';
  k.O(cx, cy, r, k.C.hi, 10);
  ctx.restore();
  k.g(cx, cy - 440 + Math.sin(e.t * 5) * 14, { s: inAt(e, 4) }, function () { k.L('M0-70V50M-40 12L0 56L40 12', k.C.hi, 18); });
}

function timer(k, e) {
  if (k.set.variant) return (k.set.variant === 1 ? hourglass : digital)(k, e);
  var C = k.C;
  backWall(k, e, 1300);
  if (e.place === 'kitchen') {
    o.stack(k, 160, 1332, 230, 5, e.dirty);
    o.cup(k, 945, 1338, 0, C.blue, e.dirty, 1.3);
  } else {
    o.toy(k, 140, 1340, 1.3, 'book');
    o.plant(k, 960, 1340, 1.1, e.t);
  }
  var n = e.count || 15;
  var sweep = ease((e.t - 0.35) / 0.9);
  var left = n * sweep;
  var ang = left * 6;
  var cy = 1010;
  var ring = e.t > 1.2 ? Math.sin(e.t * 30) * 0.7 : 0;
  k.E(540, 1338, 290, 34, 'rgba(100,60,30,0.4)');
  k.g(540, cy, { r: ring }, function () {
    k.L('M-150 230L-200 314M150 230L200 314', C.accD, 44);
    k.R(-26, -366, 52, 70, 10, C.steelD);
    k.R(-70, -402, 140, 54, 24, C.accD);
    k.E(0, 0, 304, 304, C.accD);
    k.E(0, -6, 294, 294, C.acc);
    k.E(0, 0, 264, 264, C.cer);
    var ctx = k.ctx;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 190, -Math.PI / 2, -Math.PI / 2 + Math.min(359.9, ang) * Math.PI / 180);
    ctx.closePath();
    ctx.fillStyle = C.hi;
    ctx.fill();
    for (var i = 0; i < 60; i++) k.g(0, 0, { r: i * 6 }, function () { k.R(i % 5 ? -2.5 : -5, -246, i % 5 ? 5 : 10, i % 5 ? 16 : 36, 3, C.ink); });
    k.g(0, 0, { r: ang }, function () { k.R(-10, -205, 20, 215, 10, C.ink); });
    k.E(0, 0, 30, 30, C.ink);
    if (e.count) {
      var aside = n > 15 && n < 30 ? -30 : n > 30 && n < 45 ? 30 : 0;
      ctx.font = '800 ' + (aside ? 80 : 92) + 'px ' + e.font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = C.ink;
      // Angka menyingkir dari jarum.
      ctx.fillText(Math.round(left) + ':00', aside, n === 30 ? -70 : 150);
    }
  });
  k.g(540, cy, { a: 0.3 + 0.3 * Math.sin(e.t * 9) }, function () { k.L('M-350-190q-50 80 0 170M-400-230q-70 110 0 250M350-190q50 80 0 170M400-230q70 110 0 250', C.acc, 12); });
}

function wash(k, e) {
  var C = k.C;
  wall(k, false, true);
  o.stack(k, 950, 1206, 210, 6, true);
  k.R(0, 1200, 1080, 60, 0, C.wood);
  k.R(0, 1260, 1080, 660, 0, C.cab);
  o.faucet(k, 170, 1206, 2.05, 175, e.t);
  var a = e.t * 4.2;
  var clean = clamp01((e.p - 0.15) / 0.7);
  o.plate(k, 620, 1010, 232, -8 + Math.sin(a) * 2, false);
  o.splat(k, 530, 1070, 0.95 * (1 - clean), C.accD, 0.85);
  o.splat(k, 500, 930, 0.5 * (1 - clean), C.grimeD, 0.8);
  o.splat(k, 700, 890, 0.45 * (1 - clean), C.hiD, 0.9);
  if (clean > 0.6) o.sparkles(k, e.t, [[520, 900, 40 * clean], [640, 1080, 30 * clean]]);
  k.g(Math.cos(a) * 34, Math.sin(a) * 26, null, function () {
    k.g(680, 960, { r: -14 }, function () { k.R(-92, -66, 190, 132, 30, C.acc); k.R(-92, -66, 190, 44, 22, C.cabL); });
    o.glove(k, 730, 970, 16, 0.98);
  });
  k.P('M90 1190H990V1560Q990 1660 890 1660H190Q90 1660 90 1560Z', C.cer);
  k.R(66, 1176, 948, 52, 26, C.cerS);
  k.R(66, 1170, 948, 44, 22, C.cer);
  k.P('M110 1176Q100 1120 164 1124Q180 1066 248 1092Q300 1040 360 1088Q420 1060 458 1110Q520 1074 570 1118Q640 1080 690 1122Q760 1086 806 1128Q900 1100 930 1140Q980 1140 972 1176Z', '#FFFFFF');
  k.P('M140 1176Q150 1140 210 1148Q260 1110 330 1144Q420 1120 480 1152Q560 1124 640 1154Q740 1130 800 1156Q880 1140 930 1176Z', '#DDF1F5');
  for (var i = 0; i < 11; i++) {
    var life = (e.t * (0.16 + (i % 4) * 0.04) + i * 0.137) % 1;
    o.bubble(k, 180 + ((i * 173) % 760) + Math.sin(e.t * 1.7 + i) * 18, 1130 - life * 470, (16 + (i * 7) % 26) * Math.min(1, life * 6, (1 - life) * 5));
  }
}

function wipe(k, e) {
  var C = k.C;
  wall(k, false, e.place === 'kitchen');
  o.plant(k, 170, 1000, 1.5, e.t);
  if (e.place === 'kitchen') {
    o.jar(k, 930, 1000, 190, C.hi);
    o.jar(k, 830, 1000, 150, C.acc);
  } else {
    o.toy(k, 860, 1000, 1.3, 'book');
    o.cup(k, 990, 1000, 0, C.blue, false, 1.1);
  }
  table(k, 1000);
  // Lap maju-mundur ke kanan; noda hilang setelah terlewati.
  var go = clamp01((e.p - 0.06) / 0.76);
  var x = 160 + go * 860 + Math.sin(e.t * 5) * 34;
  k.g(0, 0, { sx: (x + 60) / 700 }, function () { k.P('M0 1190C260 1130 520 1180 700 1230V1510C480 1580 240 1560 0 1600Z', C.woodL); });
  [[250, 1290, 0.8, C.acc], [420, 1440, 0.7, C.grimeD], [600, 1240, 0.9, C.acc], [760, 1430, 1, C.hiD], [860, 1200, 1.1, C.acc], [960, 1330, 0.6, C.grimeD], [900, 1560, 0.8, C.acc], [700, 1610, 0.4, C.grimeD]].forEach(function (s) {
    o.splat(k, s[0], s[1], s[2] * clamp01((s[0] - x + 40) / 120), s[3], 0.9);
  });
  o.sparkles(k, e.t, [[120, 1250, 48, '#FFFFFF'], [Math.min(330, x - 150), 1500, 40, '#FFFFFF'], [Math.min(260, x - 220), 1380, 30, '#FFFFFF']]);
  k.g(x - 580, Math.cos(e.t * 5) * 14, null, function () {
    k.P('M420 1220C480 1180 640 1190 760 1220C800 1300 780 1440 740 1500C640 1530 500 1520 430 1490C390 1420 390 1290 420 1220Z', '#FFFFFF');
    k.P('M420 1220C480 1180 640 1190 760 1220C768 1236 772 1250 775 1266C640 1236 500 1236 404 1270C408 1250 412 1236 420 1220Z', C.acc);
    k.L('M400 1430Q560 1470 762 1440', C.acc, 22);
    o.glove(k, 600, 1350, 14, 1.02);
  });
}

function sweep(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 90, 680, e);
  o.plant(k, 960, 1400, 1.5, e.t);
  floor(k, 1400);
  var a = Math.sin(e.t * 4.4);
  var gone = clamp01((e.p - 0.1) / 0.8);
  for (var i = 0; i < 16; i++) {
    var dx = 180 + ((i * 97) % 420);
    if (i / 16 >= gone) k.E(dx - gone * 60 + a * 8, 1610 + ((i * 53) % 110), 10 + (i % 3) * 6, 8 + (i % 2) * 4, C.grime);
  }
  k.g(170, 1700, { r: -6 }, function () { k.P('M-120 0L-80-120H110L130 0Z', C.acc); k.R(90, -90, 170, 26, 13, C.accD); o.splat(k, 0, -30, 0.8 * gone, C.grime, 0.9); });
  k.g(640 + a * 70, 1660, { r: 16 + a * 9 }, function () {
    k.R(-11, -820, 22, 620, 11, C.woodD);
    k.P('M-60-210H60L118 0Q0 34-118 0Z', C.hi);
    k.L('M-50-120L-76 0M-18-120L-26 8M18-120L26 8M50-120L76 0', C.hiD, 7);
    k.R(-68, -240, 136, 44, 14, C.acc);
  });
  o.sparkles(k, e.t, [[800, 1560, 38 * gone], [420, 1520, 30 * gone]]);
}

function basket(k, e) {
  var C = k.C;
  wall(k, e.dirty, false);
  windowPane(k, 680, 660, e);
  floor(k, 1400);
  o.basket(k, 540, 1620, 1.5, false);
  var items = [
    function () { o.toy(k, 0, 0, 1.5, 'blocks'); }, function () { o.shirt(k, 0, -40, 1.1, C.acc, 12); }, function () { o.toy(k, 0, 0, 1.6, 'ball'); },
    function () { o.toy(k, 0, 0, 1.3, 'book'); }, function () { o.toy(k, 0, 0, 1.4, 'car'); }, function () { o.cloth(k, 0, 0, 1.3, C.blue, 0); }
  ];
  if (e.detail === 'toys') {
    items[1] = function () { o.toy(k, 0, 0, 1.4, 'car'); };
    items[4] = items[0];
    items[5] = items[2];
  }
  var slots = [[390, 1330], [660, 1360], [540, 1340], [300, 1400], [760, 1410], [500, 1430]];
  var from = [[60, 900], [1040, 1000], [200, 720], [30, 1300], [1060, 1240], [540, 640]];
  items.forEach(function (fn, i) {
    var q = clamp01((e.t - 0.2 - i * 0.22) / 0.6);
    var m = ease(q);
    if (q <= 0) return;
    k.g(from[i][0] + (slots[i][0] - from[i][0]) * m, from[i][1] + (slots[i][1] - from[i][1]) * m - Math.sin(q * Math.PI) * 170, { r: (1 - m) * (i % 2 ? 200 : -200), s: 1 }, fn);
  });
  o.basket(k, 540, 1620, 1.5, true);
}

function list(k, e) {
  if (k.set.variant) return (k.set.variant === 1 ? notes : chalkboard)(k, e);
  var C = k.C;
  backWall(k, e, 1380);
  if (e.place === 'kitchen') {
    o.jar(k, 110, 1384, 170, C.acc);
    o.tomato(k, 950, 1400, 1.1);
  } else {
    o.cup(k, 110, 1400, 0, C.blue, false, 1.2);
    o.plant(k, 960, 1400, 1.2, e.t);
  }
  var n = e.count || 3;
  var gap = Math.min(170, 640 / n);
  k.g(540, 1080, { r: -2, s: 0.9 + 0.1 * pop(e.t / 0.5) }, function () {
    k.R(-300, -400, 620, 830, 34, 'rgba(90,60,30,0.18)');
    k.R(-310, -420, 620, 830, 34, C.woodD);
    k.R(-276, -376, 552, 752, 14, '#FFFFFF');
    k.R(-110, -456, 220, 84, 22, C.steelD);
    k.E(0, -440, 22, 22, C.cer);
    k.R(-230, -316, 260, 26, 13, C.acc);
    for (var i = 0; i < n; i++) {
      var y = -210 + (560 - gap * n) / 2 + gap * (i + 0.4);
      var w = [330, 260, 300, 230, 280][i];
      var wr = ease((e.p - 0.05 - i * (0.7 / n)) / (0.5 / n));
      var ck = pop((e.p - 0.05 - (i + 0.6) * (0.7 / n)) / 0.09);
      k.R(-230, y - 30, 64, 64, 14, C.cerS);
      k.R(-222, y - 22, 48, 48, 9, '#FFFFFF');
      k.g(-198, y, { s: ck }, function () { k.R(-32, -30, 64, 64, 14, C.cab); k.L('M-16 2L-4 16L18-12', '#FFFFFF', 11); });
      k.R(-130, y - 18, Math.max(1, w * wr), 18, 9, C.ink);
      k.R(-130, y + 14, Math.max(1, w * 0.62 * wr), 12, 6, C.cerS);
    }
  });
  var row = Math.min(n - 1, Math.floor(clamp01((e.p - 0.05) / 0.7) * n));
  var py = 1080 - 210 + (560 - gap * n) / 2 + gap * (row + 0.4);
  k.g(800 + Math.sin(e.t * 9) * 26, py + 30, { r: 34 }, function () {
    k.R(-24, -330, 48, 250, 6, C.hi);
    k.R(-24, -356, 48, 40, 12, C.acc);
    k.P('M-24-82H24L0 0Z', C.skin);
    k.P('M-9-28H9L0 0Z', C.ink);
  });
}

function calendar(k, e) {
  if (k.set.variant) return dayPages(k, e);
  var C = k.C;
  backWall(k, e, 1430);
  o.plant(k, 960, 1450, 1.3, e.t);
  if (e.place === 'laundry') o.folded(k, 150, 1450, 220, 3, [C.acc, C.cer, C.blue]);
  else o.cup(k, 130, 1450, 0, C.blue, false, 1.2);
  var marks = [[1, 0], [3, 0], [5, 0], [1, 1], [3, 1], [5, 1], [1, 2], [3, 2], [5, 2], [1, 3], [3, 3]];
  if (e.count) marks = [[1, 1], [3, 1], [5, 1], [0, 1], [2, 1], [4, 1], [6, 1]].slice(0, e.count);
  k.g(540, 1060, { s: 0.92 + 0.08 * pop(e.t / 0.5) }, function () {
    k.R(-380, -330, 772, 700, 40, 'rgba(90,60,30,0.16)');
    k.R(-390, -350, 780, 700, 40, '#FFFFFF');
    k.P('M-390-220V-310Q-390-350-350-350H350Q390-350 390-310V-220Z', C.acc);
    [-230, 230].forEach(function (x) { k.R(x - 14, -400, 28, 100, 14, C.steelD); });
    k.R(-120, -300, 240, 26, 13, C.cer);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 7; c++) k.R(-350 + c * 101, -180 + r * 126, 92, 106, 18, c > 4 ? '#F3EADB' : '#F8F3EA');
    marks.forEach(function (m, i) {
      k.g(-304 + m[0] * 101, -127 + m[1] * 126, { s: inAt(e, i + 1, e.count ? 0.3 : 0.12) }, function () {
        k.R(-46, -53, 92, 106, 18, i % 3 === 1 && !e.count ? C.hi : C.cab);
        k.L('M-22 2L-6 20L24-16', '#FFFFFF', 13);
      });
    });
  });
}

function sort(k, e) {
  var C = k.C;
  wall(k, false, true);
  floor(k, 1400);
  var left = [C.acc, C.blue, C.hi];
  [280, 800].forEach(function (x, side) {
    o.basket(k, x, 1600, 1.08, false);
    for (var i = 0; i < 4; i++) {
      var q = clamp01((e.t - 0.2 - i * 0.28 - side * 0.14) / 0.55);
      if (!q) continue;
      var m = ease(q);
      var tx = x + (i % 2 ? 80 : -80) * (i > 1 ? 0.4 : 1);
      var ty = 1430 - Math.floor(i / 2) * 60;
      var col = side ? ['#FFFFFF', '#F1EADF'][i % 2] : left[i % 3];
      k.g(540 + (tx - 540) * m, 780 + (ty - 780) * m - Math.sin(q * Math.PI) * 120, { r: (1 - m) * (side ? 160 : -160) }, function () {
        if (side) o.cloth(k, 0, 0, 1.3, col, 0);
        else o.shirt(k, 0, -50, 0.95, col, i * 14 - 20);
      });
    }
    o.basket(k, x, 1600, 1.08, true);
  });
  k.g(540, 1190, { s: inAt(e, 3) }, function () { k.L('M-26-20L-96-20M-96-20L-66-50M-96-20L-66 10M26-20L96-20M96-20L66-50M96-20L66 10', C.accD, 14); });
}

function fold(k, e) {
  var C = k.C;
  wall(k, false, true);
  k.L('M0 770Q540 830 1080 770', C.woodD, 9);
  [[150, C.acc], [370, C.cer], [600, C.hi], [830, C.blue]].forEach(function (s, i) {
    k.g(s[0], 794 + (i % 3 ? 14 : 0), { r: Math.sin(e.t * 1.7 + i) * 4 }, function () {
      o.shirt(k, 0, 142, 0.95, s[1], 0);
      k.R(-52, -16, 14, 44, 5, C.woodL);
      k.R(38, -16, 14, 44, 5, C.woodL);
    });
  });
  table(k, 1360);
  k.E(520, 1420, 280, 30, 'rgba(100,60,30,0.3)');
  o.folded(k, 520, 1420, 460, 5, [C.cab, '#FFFFFF', C.acc, C.hiL, C.blue], ease((e.p - 0.05) / 0.75));
  k.g(900, 1410 + Math.sin(e.t * 3) * 4, { s: 1.1 }, function () {
    k.P('M-120-20Q-110-110 0-116H90L110-20Z', C.cabD);
    k.R(-130, -24, 250, 24, 10, C.steel);
    k.L('M-50-120Q-46-170 0-170H70Q94-170 90-120', C.ink, 24);
  });
}

function drink(k, e) {
  var C = k.C;
  backWall(k, e, 1320);
  windowPane(k, 90, 680, e);
  k.E(540, 1420, 430, 76, C.woodD);
  k.E(540, 1408, 430, 76, C.cabL);
  k.E(540, 1406, 380, 60, C.cab);
  var tip = Math.sin(clamp01((e.t - 0.6) / 1.6) * Math.PI);
  k.g(650, 1400 - tip * 90, { r: -tip * 24, s: 1.25 }, function () {
    k.L('M130-150C220-170 220-30 110-40', C.accD, 26);
    k.P('M-120-130L-220-200L-206-216L-190-220L-90-170Z', C.accD);
    k.P('M-120-180Q0-240 120-180Q160-40 90 0H-90Q-160-40-120-180Z', C.acc);
    k.E(0, -200, 78, 20, C.accD);
    k.E(0, -226, 20, 20, C.hi);
    k.L('M-94-150Q-112-90-90-46', 'rgba(255,255,255,0.45)', 14);
  });
  if (tip > 0.75) k.R(322, 1170, 14, 170, 7, '#B9713A');
  o.cup(k, 330, 1420, 0, C.cer, false, 1.35);
  o.cup(k, 850, 1440, 0, C.cer, false, 1.25);
  o.steam(k, 330, 1270, 1, e.t);
  o.steam(k, 850, 1300, 0.9, e.t + 0.7);
  [0, 1, 2].forEach(function (i) { k.g(500 + i * 60, 1450 - i * 8, { s: inAt(e, i + 2) }, function () { k.E(0, 0, 52, 24, C.woodD); k.E(0, -8, 52, 24, C.woodL); }); });
}

function shelf(k, e) {
  var C = k.C;
  wall(k, false, true);
  k.R(110, 660, 860, 900, 26, C.woodD);
  k.R(140, 690, 800, 840, 12, '#EBD3B2');
  [960, 1240].forEach(function (y) { k.R(140, y, 800, 26, 0, C.woodD); });
  var cols = [C.cab, C.acc, C.hi, C.blue, C.cabL];
  [0, 1, 2, 3, 4].forEach(function (i) { k.g(230 + i * 155, 960, { s: inAt(e, i, 0.1) }, function () { o.bottle(k, 0, 0, cols[i], 0.98); }); });
  [0, 1, 2, 3, 4, 5].forEach(function (i) { k.g(210 + i * 132, 1240, { s: inAt(e, i + 4, 0.1) }, function () { o.glass(k, 0, 0, 1.25); }); });
  [0, 1, 2].forEach(function (i) { k.g(250 + i * 175, 1530, { s: inAt(e, i + 9, 0.1) }, function () { o.cup(k, 0, 0, 0, cols[(i + 1) % 5], false, 1.3); }); });
  k.g(800, 1530, { s: inAt(e, 12, 0.1) }, function () { o.stack(k, 0, -8, 210, 5, false); });
  k.R(0, 1660, 1080, 260, 0, C.cab);
  k.R(0, 1620, 1080, 44, 0, C.wood);
  if (e.t > 1.6) o.sparkles(k, e.t, [[320, 760, 30, '#FFFFFF'], [860, 1080, 30, '#FFFFFF'], [540, 1380, 28, '#FFFFFF']]);
}

function fridge(k, e) {
  var C = k.C;
  wall(k, false, true);
  floor(k, 1560);
  k.R(230, 640, 520, 1000, 40, C.cab);
  k.R(262, 672, 456, 936, 22, '#F4FAFB');
  k.g(490, 1100, { a: 0.5 }, function () { k.E(0, 0, 230, 420, '#FFF6D2'); });
  [880, 1080, 1290].forEach(function (y) { k.R(262, y, 456, 14, 0, '#C9DFE5'); });
  var put = function (i, x, y, fn) { k.g(x, y, { s: inAt(e, i, 0.09) }, fn); };
  put(0, 330, 880, function () { o.bottle(k, 0, 0, C.acc, 0.72); });
  put(1, 440, 880, function () { o.bottle(k, 0, 0, '#FFFFFF', 0.72); });
  put(2, 610, 880, function () { o.boxFood(k, 0, 0, 170, 100, [C.hi, C.acc], 1, { color: C.blue }); });
  [330, 410, 490].forEach(function (x, i) { put(3 + i, x, 1080, function () { o.egg(k, 0, 0, 0.8); }); });
  put(6, 625, 1080, function () { o.greens(k, 0, 0, 0.85, false); });
  put(7, 345, 1290, function () { o.tomato(k, 0, 0, 0.95); });
  put(8, 480, 1290, function () { o.tomato(k, 0, 0, 0.85); });
  put(9, 625, 1290, function () { o.bulb(k, 0, 0, 1, '#C78AA0'); });
  k.R(276, 1350, 428, 240, 18, '#DCEFF3');
  put(10, 400, 1575, function () { o.carrot(k, 0, 0, 0.95, -20, false); });
  put(11, 510, 1575, function () { o.carrot(k, 0, 0, 0.95, 8, false); });
  put(12, 625, 1575, function () { o.greens(k, 0, 0, 1, false); });
  k.g(0, 0, { a: 0.35 }, function () { k.R(276, 1430, 428, 160, 18, '#BFE0E8'); });
  // pintu terbuka
  var open = ease(e.t / 0.6);
  k.g(740, 0, { sx: 1 - 0.0 * open }, function () {
    k.P('M0 640L230 580V1700L0 1640Z', C.cabD);
    k.P('M14 672L206 620V1656L14 1606Z', '#E4F0F2');
    [[900, 0], [1160, 1], [1420, 2]].forEach(function (s) {
      k.P('M14 ' + s[0] + 'L206 ' + (s[0] + 18) + 'V' + (s[0] + 66) + 'L14 ' + (s[0] + 40) + 'Z', '#C9DFE5');
      o.bottle(k, 70, s[0] + 14, [C.hi, C.leaf, C.acc][s[1]], 0.62);
      o.bottle(k, 146, s[0] + 24, [C.blue, C.acc, C.hi][s[1]], 0.62);
    });
  });
}

function shop(k, e) {
  var C = k.C;
  backWall(k, e, 1400);
  k.E(540, 1500, 330, 40, 'rgba(100,60,30,0.3)');
  var b = Math.sin(e.t * 2.4) * 6;
  var up = function (i, x, y, fn) { k.g(x, y + (1 - inAt(e, i, 0.14)) * 330 + b * (i % 2 ? 1 : -1), null, fn); };
  up(0, 380, 1130, function () { k.g(0, 0, { r: -10 }, function () { k.R(-44, -330, 88, 400, 44, C.woodL); k.L('M-20-250L20-280M-20-180L20-210M-20-110L20-140', C.woodD, 9); }); });
  up(1, 690, 1120, function () { o.greens(k, 0, 60, 1.9, false); });
  up(2, 535, 1180, function () { o.carrot(k, 0, 40, 1.5, 4, false); });
  up(3, 450, 1130, function () { o.tomato(k, 0, 0, 1.05); });
  up(4, 610, 1130, function () { o.tomato(k, 0, 0, 0.95); });
  k.P('M290 1090H790L826 1470Q828 1500 798 1500H282Q252 1500 254 1470Z', C.hi);
  k.P('M290 1090H790L795 1140H285Z', C.hiD);
  k.L('M420 1130Q420 1260 540 1260T660 1130', C.woodD, 20);
  k.g(540, 1380, { s: 1.1 }, function () { k.P('M0 50C-70 0-60-60-24-60Q-6-60 0-40Q6-60 24-60C60-60 70 0 0 50Z', C.cer); });
  k.g(170, 1470, { s: inAt(e, 5) }, function () { o.boxFood(k, 0, 0, 170, 170, [C.acc, C.hi], 1, { color: C.cab }); });
  k.g(930, 1480, { s: inAt(e, 6) }, function () { o.bottle(k, 0, 0, C.blue, 1.15); });
}

function lunchbox(k, e) {
  var C = k.C;
  backWall(k, e, 900);
  o.plant(k, 940, 910, 1.1, e.t);
  o.bottle(k, 130, 960, C.blue, 1.1);
  k.g(540, 1230, { s: 1, r: -3 }, function () {
    k.R(-400, -260, 810, 560, 80, 'rgba(90,60,30,0.25)');
    k.R(-400, -280, 800, 560, 80, C.cabD);
    k.R(-376, -256, 752, 512, 64, C.cabL);
    k.R(-346, -226, 380, 452, 44, C.cer);
    k.R(62, -226, 284, 214, 40, C.cer);
    k.R(62, 12, 284, 214, 40, C.cer);
    var put = function (i, x, y, fn) { k.g(x, y, { s: inAt(e, i, 0.16) }, fn); };
    put(0, -156, 10, function () {
      k.P('M-140 60C-170-40-110-150 0-150S170-40 140 60C120 130-120 130-140 60Z', '#FFFFFF');
      for (var i = 0; i < 16; i++) k.g(-90 + (i * 53) % 180, -90 + (i * 37) % 170, { r: i * 40 }, function () { k.R(-13, -4, 26, 8, 4, C.cerS); });
      k.R(-70, -34, 140, 64, 12, C.leafD);
    });
    put(1, 204, -100, function () {
      k.P('M-96 20C-120-50-50-90 0-74C60-96 120-40 92 24C70 80-70 80-96 20Z', '#FFFFFF');
      k.E(0, -4, 46, 42, C.hi);
      k.E(-14, -18, 12, 9, C.hiL);
    });
    put(2, 130, 150, function () { k.R(-14, -10, 28, 56, 12, C.leafL); [-34, 0, 34].forEach(function (x) { k.E(x, -26, 30, 30, C.leaf); }); k.E(0, -50, 30, 28, C.leafD); });
    put(3, 240, 180, function () { o.tomato(k, 0, 0, 0.72); });
    put(4, 296, 130, function () { o.tomato(k, 0, 0, 0.56); });
  });
  k.g(540, 1600, { s: inAt(e, 6), r: -3 }, function () { k.R(-240, -14, 420, 26, 13, C.woodD); k.R(-240, 28, 420, 26, 13, C.woodD); });
}

function chop(k, e) {
  var C = k.C;
  backWall(k, e, 1050);
  o.jar(k, 130, 1056, 160, C.acc);
  o.greens(k, 940, 1080, 1.25, false);
  k.R(110, 1220, 860, 330, 50, C.woodD);
  k.R(110, 1196, 860, 330, 50, '#EBCB9E');
  k.E(900, 1360, 26, 26, C.woodD);
  var beat = (e.t * 2.6) % 1;
  var cut = Math.min(9, Math.floor(Math.max(0, e.t - 0.3) * 2.6));
  // sisa wortel utuh mengecil, irisan bertambah
  k.g(300 + cut * 30, 1390, null, function () {
    var L = 470 - cut * 34;
    k.R(0, -56, L, 112, 50, '#E88A3A');
    k.R(L - 30, -46, 60, 92, 20, '#E88A3A');
    k.g(L + 24, 0, { r: 90 }, function () { k.L('M0 0Q-34-40-50-34M0 0V-62M0 0Q34-40 50-34', C.leaf, 18); });
    k.L('M90-30V20M200-20V36M' + (L > 320 ? '300-34V14' : '200-20V36'), 'rgba(0,0,0,0.12)', 7);
  });
  for (var i = 0; i < cut; i++) k.g(276 + cut * 30 - (cut - i) * 44, 1400 + (i % 2) * 14, { r: -14 }, function () { k.E(0, 0, 24, 54, '#C96F26'); k.E(-7, 0, 24, 54, '#F2A457'); k.E(-7, 0, 9, 22, '#F8C78E'); });
  var lift = Math.abs(Math.sin(beat * Math.PI)) * 130;
  k.g(300 + cut * 30, 1450 - lift, { r: -4 }, function () {
    k.P('M-16 0V-250Q-16-280 14-280H330V-190Q180-60-16 0Z', C.steel);
    k.P('M-16 0V-30Q160-90 330-214V-190Q180-60-16 0Z', '#E4EEF0');
    k.R(320, -290, 270, 78, 30, C.ink);
    k.E(400, -251, 9, 9, C.steel);
    k.E(500, -251, 9, 9, C.steel);
  });
}

function cook(k, e) {
  var C = k.C;
  wall(k, false, true);
  k.R(0, 1330, 1080, 590, 0, C.cab);
  k.R(0, 1290, 1080, 50, 0, C.wood);
  k.R(150, 1260, 780, 44, 16, C.steelD);
  k.R(190, 1400, 700, 380, 30, C.cabD);
  k.R(230, 1480, 620, 240, 24, '#3B3530');
  k.R(250, 1500, 580, 200, 18, '#F0B25A');
  [300, 420, 660, 780].forEach(function (x) { k.E(x, 1440, 24, 24, C.cer); });
  // api
  for (var i = 0; i < 7; i++) k.g(330 + i * 70, 1262, { sy: 0.8 + 0.3 * Math.sin(e.t * 13 + i * 1.7) }, function () { k.P('M-28 0C-40-40-8-50 0-88C8-50 40-40 28 0Z', '#F08A35'); k.P('M-13 0C-18-22-4-28 0-46C4-28 18-22 13 0Z', '#FBD36B'); });
  var toss = Math.sin(e.t * 3.2);
  k.g(540, 1190, { r: toss * 3 }, function () {
    var bits = [[-150, '#E88A3A'], [-90, C.leaf], [-30, C.red], [30, C.hi], [90, C.leafL], [150, '#E88A3A'], [-60, C.leafD], [70, C.red]];
    bits.forEach(function (b, i) {
      var h = Math.max(0, Math.sin(e.t * 3.2 + i * 0.55)) * (90 + (i % 3) * 46);
      k.g(b[0], -84 - h, { r: h * 2 + i * 40 }, function () { k.R(-28, -18, 56, 36, 14, b[1]); });
    });
    k.R(240, -84, 330, 44, 22, C.ink);
    k.P('M-270-100H270L226-20Q216 0 190 0H-190Q-216 0-226-20Z', '#4A4F55');
    k.R(-284, -116, 568, 32, 16, '#646B72');
    k.R(-214, -70, 16, 46, 8, 'rgba(255,255,255,0.25)');
  });
  o.steam(k, 420, 940, 1.2, e.t);
  o.steam(k, 660, 900, 1.3, e.t + 0.5);
}

function dish(k, e) {
  var C = k.C;
  backWall(k, e, 1240);
  windowPane(k, 90, 680, e);
  o.plant(k, 940, 1250, 1.2, e.t);
  k.E(540, 1560, 360, 46, 'rgba(100,60,30,0.3)');
  k.E(540, 1300, 350, 90, C.cerS);
  var put = function (i, x, y, fn) { k.g(x, y - (1 - inAt(e, i, 0.14)) * 200, { s: Math.min(1, inAt(e, i, 0.14) * 1.4) }, fn); };
  put(0, 540, 1300, function () { k.E(0, 0, 310, 74, '#F4DDA8'); k.L('M-240-6Q-180-40-120-4T0-6T120-4T240-8M-200 26Q-130-6-70 26T80 24T200 20', '#E3BF77', 14); });
  put(1, 400, 1310, function () { o.greens(k, 0, 0, 1.15, false); });
  put(2, 640, 1290, function () { k.E(0, -14, 100, 60, '#FFFFFF'); k.E(0, -22, 50, 34, C.hi); });
  put(3, 740, 1330, function () { o.chili(k, 0, 0, 0.9, 50); });
  put(4, 520, 1330, function () { [0, 1, 2].forEach(function (i) { k.g(i * 46 - 46, 0, { r: -20 }, function () { k.R(-24, -40, 48, 60, 14, C.accD); }); }); });
  k.P('M190 1300Q540 1420 890 1300Q870 1560 640 1570H440Q210 1560 190 1300Z', C.acc);
  k.L('M200 1316Q540 1430 880 1316', C.cer, 14);
  k.L('M270 1410Q310 1500 390 1530', 'rgba(255,255,255,0.4)', 16);
  o.steam(k, 460, 1190, 1.4, e.t);
  o.steam(k, 660, 1160, 1.2, e.t + 0.6);
}

function veg(k, e) {
  var C = k.C;
  var w = e.detail === 'wilt';
  backWall(k, e, 1180);
  windowPane(k, 90, 680, e);
  k.R(150, 1330, 780, 270, 40, C.woodD);
  k.R(150, 1310, 780, 270, 40, '#EBCB9E');
  var put = function (i, x, y, fn) { k.g(x, y, { s: inAt(e, i, 0.13) }, fn); };
  put(0, 350, 1400, function () { o.greens(k, 0, 0, 2.3, w); });
  put(1, 600, 1390, function () { o.carrot(k, 0, 0, 1.6, w ? 24 : -12, w); });
  put(2, 730, 1400, function () { o.carrot(k, 0, 0, 1.5, w ? 40 : 10, w); });
  put(3, 830, 1480, function () { o.tomato(k, 0, 0, 1.3); });
  put(4, 520, 1510, function () { o.egg(k, 0, 0, 1.05); });
  put(5, 640, 1530, function () { o.egg(k, 0, 0, 1.05); });
  if (!w) {
    o.sparkles(k, e.t, [[250, 1130, 32], [830, 1220, 30], [560, 1080, 26]]);
    return;
  }
  k.g(700, 960, { a: 0.65 }, function () { k.L('M-60 0q30-36 60 0t60 0M-40 60q30-36 60 0t60 0', C.grime, 11); });
}

function spice(k, e) {
  var C = k.C;
  backWall(k, e, 1200);
  k.R(560, 900, 460, 24, 8, C.woodD);
  [640, 760, 880].forEach(function (x, i) { o.jar(k, x, 900, 120, [C.hi, C.acc, C.leaf][i]); });
  var a = e.t * 5;
  k.g(420 + Math.cos(a) * 34, 1230 + Math.sin(a) * 14, { r: 16 + Math.cos(a) * 7 }, function () { k.R(-34, -400, 68, 430, 34, '#7D868A'); k.R(-20, -380, 12, 300, 6, '#A4ADB0'); });
  k.E(420, 1250, 250, 56, '#565F63');
  k.E(420, 1256, 200, 40, C.accD);
  k.P('M170 1250Q420 1350 670 1250Q660 1420 540 1490H300Q180 1420 170 1250Z', '#8B9498');
  k.R(290, 1480, 260, 40, 16, '#6B7478');
  k.L('M220 1330Q240 1400 300 1440', 'rgba(255,255,255,0.35)', 14);
  var put = function (i, x, y, fn) { k.g(x, y, { s: inAt(e, i, 0.13) }, fn); };
  put(1, 770, 1420, function () { o.bulb(k, 0, 0, 1.25, '#C2708A'); });
  put(2, 900, 1450, function () { o.bulb(k, 0, 0, 1.2, '#F4EBDD'); });
  put(3, 700, 1560, function () { o.chili(k, 0, 0, 1.3, 70); });
  put(4, 860, 1590, function () { o.chili(k, 0, 0, 1.3, 96); });
  if (e.count > 1) for (var j = 0; j < Math.min(3, e.count); j++) (function (n) {
    put(5 + n, 210 + n * 190, 1690, function () { k.P('M-80-80H80Q70 0 40 0H-40Q-70 0-80-80Z', C.cer); k.E(0, -80, 80, 18, [C.acc, C.hi, C.leaf][n]); });
  })(j);
}

function vegwash(k, e) {
  var C = k.C;
  wall(k, false, true);
  k.R(0, 1300, 1080, 60, 0, C.wood);
  k.R(0, 1360, 1080, 560, 0, C.cab);
  o.greens(k, 390, 1190, 2, false);
  o.greens(k, 640, 1200, 2.1, false);
  o.tomato(k, 770, 1190, 1.3);
  o.carrot(k, 300, 1210, 1.2, -38, false);
  var dry = e.detail === 'dry';
  if (!dry) o.faucet(k, 330, 1310, 2.5, 150, e.t);
  for (var i = 0; i < 9 && !dry; i++) {
    var f = (e.t * 1.5 + i * 0.31) % 1;
    k.g(260 + ((i * 71) % 520), 1420 + f * 220, { a: 1 - f }, function () { k.P('M0-26Q18 0 0 14Q-18 0 0-26Z', C.water); });
  }
  k.P('M170 1150H910Q890 1440 700 1470H380Q190 1440 170 1150Z', C.acc);
  k.R(140, 1120, 800, 50, 25, C.accD);
  for (var r = 0; r < 3; r++) for (var c = 0; c < 9 - r; c++) k.E(270 + r * 34 + c * 68, 1230 + r * 74, 14, 14, C.accD);
  if (dry) {
    var rub = e.t * 4.2;
    o.sparkles(k, e.t, [[250, 960, 34], [430, 880, 28]]);
    k.g(Math.cos(rub) * 40, Math.sin(rub) * 24, null, function () {
      k.P('M400 940C460 890 640 900 720 950C760 1040 730 1150 690 1200C600 1230 470 1220 410 1190C380 1110 380 1010 400 940Z', '#FFFFFF');
      k.L('M392 1150Q540 1190 716 1156', C.hi, 20);
      o.glove(k, 600, 1050, 12, 0.95);
    });
    return;
  }
  for (var j = 0; j < 6; j++) k.g(500 + j * 34, 1010 - ((e.t * 160 + j * 37) % 90), { a: 0.8 }, function () { k.E(0, 0, 7, 9, C.water); });
}

function box(k, e) {
  var C = k.C;
  backWall(k, e, 1300);
  o.jar(k, 960, 1306, 170, C.hi);
  o.greens(k, 120, 1330, 1.2, false);
  var d = e.detail;
  var lid = d === 'label' ? ease((e.p - 0.12) / 0.22) : d === 'tissue' ? 0 : 0.35;
  k.E(540, 1550, 420, 34, 'rgba(100,60,30,0.3)');
  if (d === 'label') k.g(540, 1000 - (1 - inAt(e, 0)) * 120, { a: inAt(e, 0) }, function () { o.boxFood(k, 0, 0, 440, 200, [C.red, '#E88A3A'], 1, { color: C.acc, label: pop((e.p - 0.5) / 0.1) * 0.9 }); });
  o.boxFood(k, 540, d === 'label' ? 1260 : 1540, d === 'label' ? 520 : 740, d === 'label' ? 210 : 360, d === 'tissue' ? [] : [C.leaf, '#E88A3A', C.leafL], d === 'label' ? 1 : lid, { color: C.cab, tissue: d === 'tissue', label: d === 'label' ? pop((e.p - 0.58) / 0.1) * 0.95 : 0 });
  if (d === 'label') o.boxFood(k, 540, 1540, 620, 230, [C.hi, C.leaf, C.red], lid, { color: C.blue, label: pop((e.p - 0.42) / 0.1) });
  if (d === 'tissue' && e.t < 1.3) k.g(540, 930 + ease((e.t - 0.2) / 1) * 230, { a: (1.3 - e.t) / 0.25 }, function () { k.P('M-230-60L230-60L200 40Q100 90 0 50T-200 40Z', '#FFFFFF'); k.L('M-120-40V30M0-40V40M120-40V30', C.cerS, 6); });
  if (d === 'open') o.sparkles(k, e.t, [[260, 1080, 36], [820, 1120, 30]]);
}

function money(k, e) {
  if (e.detail === 'save') return savings(k, e);
  if (e.detail === 'leak') return wallet(k, e);
  var C = k.C;
  backWall(k, e, 1240);
  o.plant(k, 950, 1250, 1.2, e.t);
  var n = Math.max(2, Math.min(4, e.count || 3));
  for (var i = 0; i < n; i++) (function (j) {
    var x = 540 + (j - (n - 1) / 2) * 235;
    k.g(x, 1420, { s: inAt(e, j, 0.16), r: (j - (n - 1) / 2) * 3 }, function () {
      k.R(-70, -290 + Math.sin(e.t * 2 + j) * 8, 140, 170, 8, C.leafL);
      k.E(0, -230 + Math.sin(e.t * 2 + j) * 8, 28, 28, C.leaf);
      k.R(-104, -200, 208, 220, 16, [C.hi, C.acc, C.cab, C.blue][j]);
      k.P('M-104-184Q-104-200-88-200H88Q104-200 104-184L0-90Z', 'rgba(255,255,255,0.28)');
      k.R(-52, -50, 104, 16, 8, 'rgba(255,255,255,0.75)');
    });
  })(i);
  [[300, 4], [430, 6], [560, 3], [700, 5]].forEach(function (s, i) {
    for (var j = 0; j < s[1]; j++) {
      var q = inAt(e, i * 1.4 + j + 3, 0.07);
      if (q > 0) k.g(s[0], 1600 - j * 26 - (1 - q) * 120, null, function () { k.E(0, 8, 56, 22, C.hiD); k.E(0, 0, 56, 22, C.hi); k.E(0, 0, 34, 12, C.hiL); });
    }
  });
}

function house(k, e) {
  var C = k.C;
  wall(k, false, false);
    k.E(860, 760, 66, 66, C.hi);
  k.P('M0 1500Q270 1400 540 1480T1080 1440V1920H0Z', C.leafL);
  k.P('M120 960L540 650L960 960Z', C.accD);
  k.P('M200 940L540 690L880 940Z', C.acc);
  k.R(170, 930, 740, 650, 0, C.cer);
  var on = e.t > 0.9;
  var rooms = [[200, 960, 0], [555, 960, 1], [200, 1275, 2], [555, 1275, 3]];
  rooms.forEach(function (r) {
    var lit = r[2] === 2 && on;
    k.R(r[0], r[1], 325, 285, 10, lit ? '#FFF3CF' : C.wallD);
    k.g(r[0] + 162, r[1] + 262, null, function () {
      if (r[2] === 0) { k.R(-120, -110, 240, 90, 20, C.woodD); k.R(-120, -70, 240, 70, 14, C.cab); k.R(-104, -100, 80, 44, 18, C.cer); }
      if (r[2] === 1) { k.R(-110, -90, 220, 90, 8, C.cabL); k.R(-120, -104, 240, 18, 6, C.wood); o.faucet(k, -20, -104, 0.5, 0, 0); o.jar(k, 80, -104, 50, C.hi); }
      if (r[2] === 2) { k.R(-120, -130, 240, 110, 34, C.cabD); k.R(-120, -64, 240, 60, 18, C.cabL); o.shirt(k, -30, -90, 0.55, C.acc, -20); o.toy(k, 96, 14, 0.5, 'ball'); o.cloth(k, 40, 0, 0.5, C.blue, 0); }
      if (r[2] === 3) { k.R(-60, -170, 120, 170, 10, C.cer); k.E(0, -80, 44, 44, C.steel); k.E(0, -80, 32, 32, '#CDE8EE'); o.cloth(k, 110, 0, 0.55, C.hi, 0); }
    });
  });
  if (on) {
    k.g(362, 1417, { s: 1 + Math.sin(e.t * 4) * 0.02 }, function () {
      k.ctx.strokeStyle = C.hi;
      k.ctx.lineWidth = 18;
      k.ctx.strokeRect(-172, -152, 344, 304);
    });
    k.g(362, 1240 + Math.sin(e.t * 5) * 12, { s: pop((e.t - 0.9) / 0.4) }, function () { k.P('M0 0C-70-80-66-170 0-170S70-80 0 0Z', C.accD); k.E(0, -108, 26, 26, C.cer); });
  }
}

// Naskah di luar kosakata: ikon adegan (bisa diganti di Atur Lanjutan)
// di papan meja. Tidak mengarang benda yang tidak ada di naskah.
function neutral(k, e) {
  var C = k.C;
  wall(k, false, false);
  windowPane(k, 60, 660, e);
  o.plant(k, 930, 1390, 1.5, e.t);
  table(k, 1380);
  o.toy(k, 160, 1420, 1.3, 'book');
  k.E(540, 1430, 290, 34, 'rgba(100,60,30,0.3)');
  k.g(540, 1130, { s: 0.92 + 0.08 * pop(e.t / 0.5) }, function () {
    k.R(-270, -290, 540, 580, 60, C.cabD);
    k.R(-240, -260, 480, 520, 40, '#FFFFFF');
    k.E(0, 0, 190, 190, C.wall);
    e.drawIcon(k.ctx, 230, C.accD, clamp01((e.t - 0.2) / 0.8));
  });
}

export var RECIPES = Object.assign({}, LIFE_RECIPES, SCENE_RECIPES, SEASON_RECIPES, HOLIDAY_RECIPES, {
  place: drawPlace, focus: focus, timer: timer, wash: wash, wipe: wipe, sweep: sweep, basket: basket, list: list, calendar: calendar, sort: sort, fold: fold, drink: drink, shelf: shelf,
  fridge: fridge, shop: shop, lunchbox: lunchbox, chop: chop, cook: cook, dish: dish, veg: veg, spice: spice, vegwash: vegwash, box: box, money: money, house: house, neutral: neutral,
  door: function (k, e) { PLACES.door(k, e); }
});
