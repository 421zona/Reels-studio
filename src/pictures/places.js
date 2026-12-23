// Tempat: dapur, ruang keluarga, kamar, ruang cuci, pintu depan.
// Kondisi kotor/bersih dan siang/malam digambar di tempat yang sama.
import {basket, cloth, cup, faucet, folded, jar, pan, plant, plate, shirt, shoe, sparkles, splat, stack, toy} from './objects.js';

var CONFETTI = [[90, 700], [250, 560], [420, 690], [620, 600], [800, 720], [980, 580], [150, 940], [930, 960], [60, 1180], [1010, 1220], [330, 860], [760, 880], [200, 180], [540, 110], [860, 190]];

export function wall(k, dirty, tiles) {
  var C = k.C;
  var ctx = k.ctx;
  var t = k.t;
  var kind = dirty ? 'plain' : k.set.pattern;
  k.R(0, 0, 1080, 1920, 0, dirty ? C.wallD : C.wall);
  if (tiles && (dirty || kind === 'stripes' || kind === 'dots' || kind === 'confetti' || kind === 'grid')) {
    ctx.strokeStyle = dirty ? C.lineD : C.line;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (var i = 0; i < 7; i++) {
      ctx.moveTo(0, 640 + i * 92);
      ctx.lineTo(1080, 640 + i * 92);
      for (var j = 0; j < 7; j++) {
        ctx.moveTo(j * 180 + (i % 2 ? 90 : 0), 640 + i * 92);
        ctx.lineTo(j * 180 + (i % 2 ? 90 : 0), 732 + i * 92);
      }
    }
    ctx.stroke();
    return;
  }
  var a;
  var b;
  if (kind === 'burst') {
    for (a = 0; a < 14; a++) k.g(540, 1060, { r: a * 360 / 14 + t * 5 }, function () { k.P('M0 0L-150-1500H150Z', C.line); });
  } else if (kind === 'arch') {
    k.P('M150 1920V1020A390 390 0 0 1 930 1020V1920Z', C.tone);
    k.L('M96 1920V1020A444 444 0 0 1 984 1020V1920', C.line, 12);
  } else if (kind === 'moon') {
    k.E(540, 1040, 470 + Math.sin(t * 1.4) * 8, 470 + Math.sin(t * 1.4) * 8, C.line);
    k.E(540, 1040, 395, 395, C.tone);
  } else if (kind === 'stripes') {
    for (a = 0; a < 6; a++) k.R(a * 180, 0, 90, 1920, 0, C.line);
  } else if (kind === 'checker') {
    for (a = 0; a < 6; a++) for (b = 0; b < 11; b++) if ((a + b) % 2) k.R(a * 180, b * 180, 180, 180, 0, C.line);
  } else if (kind === 'dots') {
    for (a = 0; a < 9; a++) for (b = 0; b < 15; b++) k.E(60 + a * 120 + (b % 2) * 60, ((b * 120 + t * 14) % 1800), 15, 15, C.line);
  } else if (kind === 'waves') {
    for (a = 0; a < 6; a++) k.g(((t * 16 + a * 60) % 360) - 360, 520 + a * 170, null, function () { k.L('M0 0Q90-70 180 0T360 0T540 0T720 0T900 0T1080 0T1260 0T1440 0T1620 0', C.line, 26); });
  } else if (kind === 'grid') {
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (a = 1; a < 12; a++) { ctx.moveTo(a * 90, 0); ctx.lineTo(a * 90, 1920); }
    for (b = 1; b < 22; b++) { ctx.moveTo(0, b * 90); ctx.lineTo(1080, b * 90); }
    ctx.stroke();
  } else if (kind === 'confetti') {
    CONFETTI.forEach(function (p, i) { k.g(p[0], p[1] + Math.sin(t * 1.2 + i) * 16, { r: i * 47 + t * 24, a: 0.55 }, function () { if (i % 3) k.R(-22, -8, 44, 16, 8, [C.acc, C.hi, C.cab][i % 3]); else k.O(0, 0, 15, C.acc, 9); }); });
  } else if (kind === 'stars') {
    CONFETTI.concat([[420, 780], [690, 960], [990, 820], [40, 620]]).forEach(function (p, i) { sparkles(k, t + i, [[p[0], p[1], 12 + (i % 3) * 9, C.hiL]]); });
  }
}
export function floor(k, y) {
  var C = k.C;
  k.R(0, y, 1080, 1920 - y, 0, C.top);
  k.R(0, y - 22, 1080, 22, 0, C.cer);
  var kind = k.set.surface;
  if (kind === 'cloth') {
    for (var a = 0; a < 6; a++) for (var b = 0; b < 4; b++) if ((a + b) % 2) k.P('M' + (a * 216 - 108) + ' ' + (y + b * 130) + 'h216l-40 130h-216Z', C.topL);
  } else if (kind === 'wood') {
    k.g(0, y, { a: 0.6 }, function () { k.L('M0 90H1080M0 200H1080M0 330H1080M220 0V90M700 0V90M460 90V200M900 90V200M240 200V330M680 200V330', C.topD, 5); });
  } else k.g(0, y, { a: 0.5 }, function () { for (var i = 0; i < 24; i++) k.E(40 + ((i * 211) % 1040), 50 + ((i * 97) % 420), 12, 6, kind === 'curve' ? C.topL : C.topD); });
}
export function table(k, y) {
  var C = k.C;
  var kind = k.set.surface;
  if (kind === 'curve') {
    k.E(540, y + 170, 900, 170, C.topL);
    k.E(540, y + 186, 900, 170, C.top);
    k.R(0, y + 180, 1080, 1740 - y, 0, C.top);
    return;
  }
  k.R(0, y, 1080, 1920 - y, 0, C.top);
  if (kind === 'cloth') {
    k.g(0, y, { a: 0.45 }, function () {
      for (var a = 0; a < 9; a++) k.R(a * 120 + 20, 0, 60, 1920 - y, 0, C.topL);
      for (var b = 0; b < 6; b++) k.R(0, b * 120 + 30, 1080, 60, 0, C.topL);
    });
  } else if (kind === 'counter') {
    k.R(0, y, 1080, 34, 0, C.topL);
    k.R(0, y + 34, 1080, 10, 0, C.topD);
    k.R(0, y + 330, 1080, 1590 - y, 0, C.topD);
  } else k.g(0, y, { a: 0.5 }, function () { k.L('M0 150Q400 126 1080 160M0 300Q400 276 1080 310M0 450Q400 426 1080 460', C.topD, 5); });
  if (kind !== 'counter') k.R(0, y, 1080, 18, 0, C.topL);
}
// Hiasan dinding: jendela dengan cuacanya, atau pengganti yang seukuran.
export function windowPane(k, x, y, e) {
  var C = k.C;
  var kind = e.night || e.dirty ? 'window' : k.set.back;
  if (kind !== 'window') {
    k.g(x, y, null, function () { BACK[kind](k, e.t); });
    return;
  }
  var w = e.night ? 'malam' : k.set.weather;
  var night = w === 'malam';
  var rain = w === 'hujan' && !e.dirty;
  k.g(x, y, null, function () {
    k.R(0, 0, 330, 370, 18, C.cer);
    k.R(22, 22, 286, 326, 8, night ? '#2F4466' : e.dirty ? '#C5CFC9' : rain ? '#9DB4C4' : w === 'sore' ? '#F8B98A' : '#BFE3EA');
    if (night) {
      k.E(236, 98, 42, 42, '#F7E7B4');
      k.E(218, 88, 38, 38, '#2F4466');
      [[70, 70], [120, 130], [60, 180], [200, 200]].forEach(function (s, i) { k.E(s[0], s[1], 4 + Math.sin(e.t * 2 + i) * 1.5, 4, '#F7E7B4'); });
    } else if (rain) k.P('M60 110q4-46 58-40q28-46 78-16q56-6 52 56Z', '#EEF3F5');
    else if (!e.dirty) k.E(w === 'sore' ? 200 : 246, w === 'sore' ? 226 : 92, w === 'sore' ? 58 : 40, w === 'sore' ? 58 : 40, w === 'sore' ? '#F4804F' : '#F4B93F');
    k.P('M22 280Q96 220 166 270T308 250V348H22Z', night ? '#24344F' : e.dirty ? '#93A08C' : rain ? '#7FA08B' : w === 'sore' ? '#B9805F' : C.leafL);
    if (rain) for (var i = 0; i < 12; i++) k.R(40 + ((i * 83) % 250), 110 + ((e.t * 420 + i * 61) % 200), 5, 32, 2, 'rgba(255,255,255,0.8)');
    if (w === 'angin' && !e.dirty) for (var j = 0; j < 4; j++) k.g(36 + ((e.t * 130 + j * 74) % 250), 130 + j * 44 + Math.sin(e.t * 4 + j) * 14, { r: e.t * 200 + j * 70 }, function () { k.E(0, 0, 13, 7, C.hi); });
    k.R(158, 22, 14, 326, 0, C.cer);
    k.R(22, 174, 286, 14, 0, C.cer);
    k.R(-18, 362, 366, 28, 10, C.cerS);
    if (e.dirty) {
      splat(k, 246, 90, 0.5, C.grime, 0.35);
      splat(k, 86, 280, 0.4, C.grime, 0.3);
    }
  });
}
var BACK = {
  art: function (k) {
    var C = k.C;
    k.R(0, 10, 190, 240, 8, C.woodD);
    k.R(16, 26, 158, 208, 2, C.cer);
    k.E(95, 104, 44, 44, C.acc);
    k.P('M16 234V170Q70 120 110 168T174 150V234Z', C.cab);
    k.R(214, 60, 126, 126, 8, C.cabD);
    k.R(228, 74, 98, 98, 2, C.hiL);
    k.L('M254 146Q276 92 304 146', C.accD, 10);
    k.R(214, 210, 126, 150, 8, C.hi);
    k.R(228, 224, 98, 122, 2, C.cer);
    k.L('M277 330V262M277 296L254 272M277 284L300 260', C.leafD, 8);
  },
  clock: function (k, t) {
    var C = k.C;
    k.E(165, 170, 150, 150, C.accD);
    k.E(165, 170, 124, 124, C.cer);
    for (var i = 0; i < 12; i++) k.g(165, 170, { r: i * 30 }, function () { k.R(-4, -112, 8, i % 3 ? 14 : 26, 3, C.ink); });
    k.g(165, 170, { r: 304 }, function () { k.R(-6, -62, 12, 68, 6, C.ink); });
    k.g(165, 170, { r: 54 }, function () { k.R(-5, -92, 10, 98, 5, C.ink); });
    k.g(165, 170, { r: Math.floor(t * 2) * 6 }, function () { k.R(-2, -98, 4, 112, 2, C.acc); });
    k.E(165, 170, 11, 11, C.acc);
  },
  lamp: function (k, t) {
    var C = k.C;
    k.g(165, -700, { r: Math.sin(t * 1.3) * 1.6 }, function () {
      k.R(-4, 0, 8, 760, 0, C.steelD);
      k.g(0, 0, { a: 0.25 }, function () { k.P('M-120 880L-260 1260H260L120 880Z', C.hiL); });
      k.E(0, 880, 44, 40, C.hiL);
      k.P('M-140 880Q-130 750 0 744Q130 750 140 880Z', C.acc);
      k.R(-140, 868, 280, 18, 9, C.accD);
    });
  },
  bunting: function (k, t) {
    var C = k.C;
    k.L('M-40 40Q165 170 380 30', C.steelD, 7);
    [[0, 66], [72, 96], [146, 106], [220, 98], [294, 74]].forEach(function (p, i) { k.g(p[0], p[1], { r: Math.sin(t * 2 + i) * 7 }, function () { k.P('M-32 0H32L0 78Z', [C.acc, C.hi, C.cab, C.blue, C.acc][i]); }); });
  },
  shelf: function (k) {
    var C = k.C;
    k.R(-10, 250, 350, 22, 8, C.woodD);
    [[20, 130, C.acc], [58, 160, C.cab], [96, 116, C.hi], [134, 146, C.blue]].forEach(function (b) { k.R(b[0], 250 - b[1], 32, b[1], 4, b[2]); k.R(b[0], 250 - b[1] + 18, 32, 10, 0, 'rgba(255,255,255,0.5)'); });
    k.g(250, 250, { s: 0.9 }, function () { jar(k, 0, 0, 96, C.hi); });
  }
};
function fly(k, x, y, t, i) {
  k.g(x + Math.sin(t * 2.3 + i * 2) * 60, y + Math.cos(t * 3.1 + i) * 34, null, function () {
    k.g(-7, -9, { r: 30 }, function () { k.E(0, 0, 10, 6, 'rgba(255,255,255,0.85)'); });
    k.g(8, -9, { r: -30 }, function () { k.E(0, 0, 10, 6, 'rgba(255,255,255,0.85)'); });
    k.E(0, 0, 10, 8, k.C.ink);
  });
}

function kitchen(k, e) {
  var C = k.C;
  var d = e.dirty;
  wall(k, d, true);
  windowPane(k, 84, 650, e);
  // rak
  k.R(620, 868, 390, 24, 8, C.woodD);
  k.R(660, 892, 16, 40, 4, C.woodD);
  k.R(954, 892, 16, 40, 4, C.woodD);
  jar(k, 690, 868, 116, C.hi);
  if (d) {
    k.g(822, 834, { r: -90 }, function () { jar(k, 0, 34, 100, C.acc); });
    splat(k, 880, 858, 0.35, C.acc, 0.9);
  } else {
    jar(k, 778, 868, 92, C.acc);
    plant(k, 906, 868, 0.82, e.t);
  }
  // kabinet + meja
  k.R(0, 1226, 1080, 694, 0, C.cab);
  [[-20, 1280], [780, 1280]].forEach(function (c) {
    k.R(c[0], c[1], 320, 500, 16, C.cabL);
    k.R(c[0] + 26, c[1] + 26, 268, 448, 10, C.cab);
  });
  k.R(330, 1440, 200, 340, 14, C.cabL);
  k.R(550, 1440, 200, 340, 14, C.cabL);
  [[262, 1500, 18, 96], [800, 1500, 18, 96], [496, 1470, 14, 80], [570, 1470, 14, 80]].forEach(function (h) { k.R(h[0], h[1], h[2], h[3], 8, C.hi); });
  k.R(0, 1800, 1080, 120, 0, C.cabD);
  k.R(0, 1176, 1080, 56, 0, C.wood);
  k.R(0, 1222, 1080, 18, 0, C.woodD);
  faucet(k, 500, 1170, 1.15, 0, e.t);
  if (d) {
    stack(k, 420, 1166, 214, 5, true);
    plate(k, 640, 1058, 112, 14, true);
    plate(k, 512, 1068, 96, -22, true, C.acc);
    cup(k, 716, 1166, 16, C.acc, true);
    k.g(424, 1048, { r: -14 }, function () { k.R(-8, -150, 16, 130, 8, C.steelD); k.E(0, -160, 24, 34, C.steel); });
  }
  // wastafel
  k.P('M306 1168H774V1360Q774 1420 714 1420H366Q306 1420 306 1360Z', C.cer);
  k.P('M306 1360Q306 1420 366 1420H714Q774 1420 774 1360Q760 1392 706 1392H374Q320 1392 306 1360Z', C.cerS);
  k.R(292, 1158, 496, 34, 17, C.cerS);
  k.R(292, 1154, 496, 28, 14, C.cer);
  if (d) {
    k.g(0, 0, { a: 0.78 }, function () { k.P('M360 1182q4 96 18 96t16-96zM600 1182q4 58 14 58t12-58zM640 1182q4 130 16 130t14-130z', C.grime); });
    k.g(0, 0, { a: 0.9 }, function () { k.P('M800 1186q50-12 120 0t130 4v14q-120 10-250 0zM850 1196q4 112 16 112t14-112zM940 1196q3 62 12 62t10-62z', C.acc); });
    splat(k, 200, 1204, 0.4, C.grimeD, 0.7);
    splat(k, 540, 820, 0.6, C.acc, 0.5);
    splat(k, 480, 900, 0.3, C.grime, 0.5);
    cup(k, 100, 1182, 0, C.blue, true);
    cup(k, 214, 1182, 0, C.hi, true);
    pan(k, 900, 1178, true);
    fly(k, 800, 960, e.t, 0);
    fly(k, 560, 880, e.t, 1);
  } else {
    k.P('M392 1182H520V1330Q456 1346 392 1330Z', C.hi);
    [412, 440, 468, 496].forEach(function (x) { k.R(x, 1182, 8, 152, 0, C.hiL); });
    stack(k, 170, 1172, 190, 5, false);
    cup(k, 845, 1176, 0, C.acc, false);
    k.g(992, 1176, null, function () {
      k.L('M-20-106L-44-230M10-106L16-240M34-106L50-214', C.woodD, 13);
      k.E(-46, -240, 20, 30, C.wood);
      k.R(0, -290, 34, 66, 10, C.wood);
      k.E(52, -226, 18, 28, C.wood);
      k.P('M-62-96H62L50-8Q48 0 38 0H-38Q-48 0-50-8Z', C.cer);
      k.R(-68, -104, 136, 18, 9, C.cerS);
    });
    sparkles(k, e.t, [[700, 1010, 34], [300, 1110, 28], [560, 1310, 40, '#C9E9F0'], [700, 1260, 30, '#C9E9F0'], [560, 720, 26]]);
  }
}

function living(k, e) {
  var C = k.C;
  var d = e.dirty;
  wall(k, d, false);
  windowPane(k, 90, 680, e);
  k.g(700, 720, { r: d ? -9 : 0 }, function () {
    k.R(-110, 0, 220, 170, 10, C.woodD);
    k.R(-92, 18, 184, 134, 4, C.cer);
    k.P('M-92 152V110L-40 60L4 104L38 76L92 128V152Z', C.leafL);
    k.E(50, 50, 16, 16, C.hi);
  });
  floor(k, 1400);
  // lampu
  k.R(942, 880, 14, 540, 6, C.woodD);
  k.P('M880 880L914 750H984L1018 880Z', C.hi);
  k.R(896, 1410, 106, 18, 9, C.woodD);
  k.E(520, 1580, 430, 96, d ? '#D8C9B4' : C.cerS);
  k.E(520, 1580, 360, 74, d ? '#CDBBA2' : C.hiL);
  // sofa
  k.R(150, 1090, 680, 250, 60, C.cabD);
  k.R(176, 1070, 310, 220, 44, C.cab);
  k.R(494, 1070, 310, 220, 44, C.cab);
  k.R(150, 1260, 680, 130, 30, C.cabL);
  k.R(96, 1160, 110, 250, 50, C.cabD);
  k.R(774, 1160, 110, 250, 50, C.cabD);
  k.R(150, 1400, 26, 44, 8, C.woodD);
  k.R(800, 1400, 26, 44, 8, C.woodD);
  if (d) {
    shirt(k, 320, 1190, 0.95, C.acc, -24);
    cloth(k, 600, 1270, 1.2, C.blue, 6);
    cloth(k, 470, 1280, 0.8, C.cer, -8);
    k.g(720, 1250, { r: 34 }, function () { k.R(-60, -60, 120, 120, 26, C.hi); });
    shirt(k, 860, 1180, 0.7, C.cer, 14);
    toy(k, 220, 1610, 1.15, 'blocks');
    toy(k, 420, 1660, 1, 'ball');
    toy(k, 640, 1600, 1.15, 'car');
    cloth(k, 800, 1660, 1.1, C.acc, 4);
    k.g(960, 1560, { r: 12 }, function () { toy(k, 0, 0, 1, 'book'); });
    cup(k, 800, 1530, 84, C.blue, true, 0.9);
    [[330, 1520, 20], [560, 1700, -14], [90, 1530, 40]].forEach(function (p) { k.g(p[0], p[1], { r: p[2] }, function () { k.R(-36, -24, 72, 48, 4, '#FFFFFF'); k.R(-24, -10, 44, 6, 3, C.cerS); }); });
  } else {
    k.R(214, 1130, 126, 126, 28, C.hi);
    k.R(640, 1130, 126, 126, 28, C.acc);
    k.R(230, 1184, 94, 12, 6, C.hiL);
    plant(k, 40, 1430, 1.5, e.t);
    // meja kopi
    k.E(520, 1520, 210, 38, C.woodD);
    k.E(520, 1510, 210, 38, C.woodL);
    k.R(380, 1530, 20, 100, 8, C.woodD);
    k.R(640, 1530, 20, 100, 8, C.woodD);
    toy(k, 440, 1512, 0.8, 'book');
    cup(k, 600, 1510, 0, C.blue, false, 0.8);
    basketTidy(k, 960, 1660);
    sparkles(k, e.t, [[470, 960, 34], [860, 1080, 26], [290, 1500, 32], [760, 1500, 30], [560, 760, 26]]);
  }
}
function basketTidy(k, x, y) {
  basket(k, x, y, 0.42, false);
  toy(k, x - 26, y - 58, 0.62, 'ball');
  toy(k, x + 34, y - 60, 0.5, 'blocks');
  basket(k, x, y, 0.42, true);
}

function bedroom(k, e) {
  var C = k.C;
  var d = e.dirty;
  wall(k, d, false);
  if (e.night) k.R(0, 0, 1080, 1920, 0, 'rgba(47,68,102,0.16)');
  windowPane(k, 660, 670, e);
  floor(k, 1440);
  k.R(120, 960, 640, 420, 60, C.woodD);
  k.R(146, 986, 588, 300, 44, C.wood);
  k.R(100, 1230, 700, 240, 36, C.cer);
  k.g(280, 1240, { r: d ? -16 : 0 }, function () { k.R(-120, -110, 240, 130, 46, '#FFFFFF'); });
  k.g(600, 1240, { r: d ? 24 : 0 }, function () { k.R(-120, -110, 240, 130, 46, '#FFFFFF'); });
  if (d) k.P('M100 1330C180 1250 300 1400 420 1300C520 1230 620 1380 800 1290V1480Q700 1560 620 1500Q520 1600 420 1500Q260 1570 100 1470Z', C.cab);
  else {
    k.P('M90 1270H810V1500Q810 1530 780 1530H120Q90 1530 90 1500Z', C.cab);
    k.R(90, 1262, 720, 56, 20, C.cabL);
  }
  k.R(870, 1250, 180, 220, 16, C.woodD);
  k.R(890, 1270, 140, 80, 8, C.wood);
  k.P('M908 1170L930 1070H990L1012 1170Z', C.hi);
  k.R(950, 1170, 20, 82, 8, C.woodD);
  if (e.night) k.g(960, 1130, { a: 0.28 + 0.05 * Math.sin(e.t * 2) }, function () { k.E(0, 0, 210, 210, C.hiL); });
  if (d) {
    shirt(k, 300, 1660, 1, C.acc, 30);
    cloth(k, 620, 1680, 1.3, C.blue, 0);
    toy(k, 900, 1640, 1, 'book');
  } else {
    sparkles(k, e.t, [[200, 900, 30], [820, 1180, 24], [560, 900, 26]]);
    shoe(k, 330, 1660, 0.7, C.acc, false);
    shoe(k, 450, 1660, 0.7, C.acc, false);
  }
}

export function washer(k, x, y, t, spin) {
  var C = k.C;
  k.g(x, y, null, function () {
    k.R(-190, -440, 380, 440, 28, C.cer);
    k.R(-190, -440, 380, 90, 28, C.cerS);
    k.R(-160, -416, 110, 42, 10, C.cabL);
    k.E(110, -395, 24, 24, C.acc);
    k.E(40, -395, 14, 14, C.steelD);
    k.E(0, -180, 136, 136, C.steel);
    k.E(0, -180, 108, 108, '#CDE8EE');
    k.g(0, -180, { r: spin ? t * 200 : 0 }, function () {
      cloth(k, -10, 70, 0.9, C.acc, 0);
      cloth(k, 20, 60, 0.7, C.blue, 120);
      cloth(k, 0, 30, 0.7, C.hi, 240);
    });
    k.L('M-70-230Q-50-262-14-268', '#FFFFFF', 14);
  });
}
function laundry(k, e) {
  var C = k.C;
  var d = e.dirty;
  wall(k, d, true);
  floor(k, 1440);
  k.R(560, 900, 460, 24, 8, C.woodD);
  k.g(650, 900, null, function () { k.R(-44, -140, 88, 140, 18, C.cab); k.R(-24, -166, 48, 32, 8, C.cabD); k.R(-28, -96, 56, 50, 8, C.cer); });
  if (!d) {
    jar(k, 770, 900, 90, C.hi);
    plant(k, 920, 900, 0.8, e.t);
  } else jar(k, 790, 900, 100, C.acc);
  washer(k, 780, 1500, e.t, !d);
  if (d) {
    var cs = [C.acc, C.blue, C.hi, C.cer, C.cabL];
    basket(k, 330, 1660, 1.25, false);
    [[180, 1420, 1.5, 0], [480, 1420, 1.5, 1], [330, 1400, 1.8, 2], [240, 1320, 1.4, 3], [430, 1310, 1.4, 4], [330, 1230, 1.3, 0], [300, 1150, 1, 1]].forEach(function (p, i) { cloth(k, p[0], p[1], p[2], cs[p[3]], (i % 3 - 1) * 9 + Math.sin(e.t * 2 + i) * 1.2); });
    basket(k, 330, 1660, 1.25, true);
    cloth(k, 90, 1700, 1.2, C.hi, 0);
    cloth(k, 620, 1710, 1.1, C.cer, 0);
    shirt(k, 790, 1060, 0.7, C.acc, 12);
    cloth(k, 960, 1700, 1.1, C.blue, 0);
  } else {
    basket(k, 330, 1660, 1.05, false);
    basket(k, 330, 1660, 1.05, true);
    folded(k, 780, 1056, 280, 2, [C.cab, C.hi]);
    k.L('M40 760H520', C.woodD, 8);
    [[140, C.hi], [300, C.cer], [440, C.cabL]].forEach(function (s, i) { k.g(s[0], 760, { r: Math.sin(e.t * 1.6 + i) * 3 }, function () { shirt(k, 0, 130, 0.72, s[1], 0); }); });
    sparkles(k, e.t, [[560, 1100, 32], [120, 1240, 28], [980, 1010, 26]]);
  }
}

function door(k, e) {
  var C = k.C;
  var d = e.dirty;
  wall(k, d, false);
  floor(k, 1460);
  k.R(300, 720, 460, 750, 20, C.cer);
  k.R(330, 750, 400, 720, 10, C.cab);
  k.R(376, 800, 308, 220, 10, C.cabL);
  k.R(376, 1070, 308, 330, 10, C.cabL);
  k.R(396, 820, 268, 180, 6, e.night ? '#2F4466' : '#BFE3EA');
  k.R(523, 820, 12, 180, 0, C.cabL);
  k.E(694, 1130, 20, 20, C.hi);
  // bel yang bergetar
  k.g(870, 1030, { r: Math.sin(e.t * 34) * (e.t % 1.6 < 0.7 ? 7 : 0) }, function () {
    k.R(-38, -60, 76, 120, 18, C.cer);
    k.E(0, 0, 22, 22, C.acc);
  });
  if (e.t % 1.6 < 0.9) k.g(870, 1030, { a: 0.6 }, function () { k.L('M64-40q24 40 0 80M96-60q36 60 0 120', C.acc, 10); });
  k.E(530, 1540, 270, 50, d ? C.grime : C.accD);
  k.E(530, 1530, 270, 50, d ? '#A98C62' : C.acc);
  k.R(60, 960, 170, 16, 8, C.woodD);
  k.L('M90 976V1000M145 976V1000M200 976V1000', C.woodD, 12);
  shirt(k, 146, 1100, 0.8, C.blue, d ? 9 : 0);
  if (d) {
    shoe(k, 330, 1640, 1.1, C.acc, false, -14);
    shoe(k, 620, 1690, 1.1, C.acc, true, 190);
    shoe(k, 800, 1620, 1, C.blue, true, 12);
    shoe(k, 480, 1590, 1, C.blue, false, 24);
    k.g(960, 1470, { r: -8 }, function () { k.R(-90, -150, 180, 150, 10, C.woodL); k.R(-18, -150, 36, 150, 0, C.hiD); });
    toy(k, 140, 1640, 1.1, 'ball');
  } else {
    plant(k, 940, 1500, 1.7, e.t);
    [[120, C.acc], [240, C.acc], [120, C.blue], [240, C.blue]].forEach(function (s, i) { shoe(k, s[0], 1600 + (i > 1 ? 90 : 0), 0.72, s[1], false); });
    sparkles(k, e.t, [[270, 860, 28], [800, 800, 30], [700, 1620, 30]]);
  }
}

export var PLACES = { kitchen: kitchen, living: living, bedroom: bedroom, laundry: laundry, door: door };
