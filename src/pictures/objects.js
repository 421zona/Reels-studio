// Perpustakaan benda. Titik (x, y) = tengah-bawah benda, kecuali disebut lain.
// Kotor/bersih selalu parameter, supaya satu benda bisa dipakai di banyak naskah.

export function splat(k, x, y, s, color, a) {
  k.g(x, y, { s: s, a: a == null ? 0.8 : a }, function () {
    k.P('M-60 4C-66-22-34-22-24-34C-10-50 14-42 22-30C36-34 62-24 58-2C64 18 38 26 24 22C10 36-14 32-22 22C-40 30-58 22-60 4Z', color);
    k.E(82, -14, 9, 7, color);
    k.E(-84, 20, 7, 6, color);
  });
}
export function spark(k, x, y, s, color) {
  k.g(x, y, { s: s / 40 }, function () {
    k.P('M0-40Q5-5 40 0Q5 5 0 40Q-5 5-40 0Q-5-5 0-40Z', color || k.C.white);
  });
}
export function sparkles(k, t, list) {
  list.forEach(function (p, i) {
    spark(k, p[0], p[1], p[2] * (0.62 + 0.38 * Math.sin(t * 3.4 + i * 1.9)), p[3] || k.C.hi);
  });
}
export function steam(k, x, y, s, t) {
  for (var i = -1; i <= 1; i++) {
    k.g(x + i * 34 * s, y - ((t * 26 + (i + 1) * 18) % 54) * s, { s: s, a: 0.75 * Math.sin(Math.PI * (((t * 26 + (i + 1) * 18) % 54) / 54)) }, function () {
      k.L('M0 0q-22-26 0-52t0-52', '#FFFFFF', 13);
    });
  }
}
export function plate(k, x, y, r, rot, dirty, rim) {
  k.g(x, y, { r: rot, s: r / 100 }, function () {
    k.E(0, 7, 100, 100, k.C.cerS);
    k.E(0, 0, 100, 100, k.C.cer);
    k.O(0, 0, 90, rim || k.C.blue, 5);
    k.E(0, 0, 62, 62, dirty ? '#F1E7D3' : '#F4EFE4');
    if (dirty) {
      splat(k, -8, 5, 0.85, k.C.accD, 0.85);
      splat(k, 28, -25, 0.38, k.C.grimeD, 0.8);
      splat(k, -30, -35, 0.33, k.C.hiD, 0.9);
    } else k.L('M-40-20Q-30-42-8-46', '#FFFFFF', 7);
  });
}
export function stack(k, x, y, w, n, dirty) {
  for (var i = 0; i < n; i++) {
    var d = dirty ? [0, 12, -9, 15, -4][i % 5] : 0;
    k.g(x + d, y - i * 22, { sx: w / 200 }, function () {
      k.P('M-100-16H100Q86 6 48 6H-48Q-86 6-100-16Z', i % 2 ? k.C.cerS : k.C.cer);
      k.R(-104, -20, 208, 9, 4.5, i % 2 ? k.C.cer : k.C.blue);
      if (dirty && i % 2) k.P('M-30-14q14 26 28 0z', k.C.accD);
    });
  }
}
export function cup(k, x, y, rot, color, drip, s) {
  k.g(x, y, { r: rot, s: s || 1 }, function () {
    k.L('M44-66C92-72 92-16 40-22', color, 15);
    k.P('M-48-92H48L40-8Q38 0 28 0H-28Q-38 0-40-8Z', color);
    k.E(0, -92, 48, 10, 'rgba(0,0,0,0.2)');
    if (drip) {
      k.P('M-34-90q2 48 10 48t8-48z', k.C.grimeD);
      k.P('M8-90q2 28 8 28t7-28z', k.C.grimeD);
    } else k.R(-32, -76, 9, 50, 4.5, 'rgba(255,255,255,0.35)');
  });
}
export function glass(k, x, y, s) {
  k.g(x, y, { s: s || 1 }, function () {
    k.P('M-40-120H40L32-8Q30 0 22 0H-22Q-30 0-32-8Z', 'rgba(190,222,230,0.85)');
    k.R(-26, -104, 9, 76, 4.5, '#FFFFFF');
    k.R(-42, -126, 84, 10, 5, '#FFFFFF');
  });
}
export function bottle(k, x, y, color, s) {
  k.g(x, y, { s: s || 1 }, function () {
    k.P('M-18-210H18V-160Q44-140 44-106V-14Q44 0 30 0H-30Q-44 0-44-14V-106Q-44-140-18-160Z', color);
    k.R(-24, -232, 48, 30, 8, k.C.woodD);
    k.R(-44, -96, 88, 50, 0, k.C.cer);
    k.R(-30, -142, 9, 34, 4.5, 'rgba(255,255,255,0.45)');
  });
}
export function pan(k, x, y, dirty) {
  k.g(x, y, null, function () {
    k.R(100, -66, 150, 22, 11, k.C.ink);
    k.P('M-112-74H112L98-12Q94 0 80 0H-80Q-94 0-98-12Z', '#4A4F55');
    k.R(-118, -82, 236, 16, 8, '#646B72');
    if (dirty) {
      k.P('M-84-78C-80-104-46-92-30-104C-6-120 20-92 44-100C66-104 82-94 84-78Z', k.C.acc);
      k.P('M-96-74q6 56 16 56t12-56z', k.C.acc);
      k.P('M30-74q4 34 12 34t10-34z', k.C.acc);
    } else k.R(-86, -58, 12, 38, 6, 'rgba(255,255,255,0.25)');
  });
}
export function jar(k, x, y, h, color) {
  k.R(x - 34, y - h, 68, h, 12, 'rgba(255,255,255,0.7)');
  k.R(x - 34, y - h * 0.62, 68, h * 0.62, 12, color);
  k.R(x - 38, y - h - 16, 76, 22, 8, k.C.woodD);
}
export function plant(k, x, y, s, t) {
  k.g(x, y, { s: s }, function () {
    var kind = k.set.plant;
    var sway = Math.sin((t || 0) * 1.3) * 2;
    if (kind === 1) {
      k.R(-30, -210, 60, 150, 30, k.C.leaf);
      k.L('M-28-120H-60V-160M28-140H58V-184', k.C.leaf, 24);
      k.L('M-8-190V-90M10-196V-90', k.C.leafL, 5);
      k.E(0, -214, 16, 13, k.C.acc);
    } else if (kind === 2) k.g(0, -80, { r: sway }, function () {
      [[-44, -84, k.C.acc], [0, -128, k.C.hi], [46, -92, k.C.blue]].forEach(function (f) {
        k.L('M0 10Q' + f[0] / 3 + ' ' + f[1] / 2 + ' ' + f[0] + ' ' + f[1], k.C.leafD, 7);
        k.g(f[0], f[1], null, function () { k.P('M-24-34L-10-18L0-40L10-18L24-34V-4Q20 18 0 18Q-20 18-24-4Z', f[2]); });
      });
      k.P('M0 10Q-50-10-54-46Q-14-40 0 10ZM0 10Q50-10 54-46Q14-40 0 10Z', k.C.leaf);
    });
    else if (kind === 3) k.g(0, -76, { r: sway * 0.6 }, function () {
      [[-30, -110, -14], [0, -160, 0], [28, -126, 12], [-12, -90, -6], [14, -84, 6]].forEach(function (b, i) { k.g(b[0] * 0.5, 0, { r: b[2] }, function () { k.P('M-14 6Q-18 ' + b[1] / 2 + ' 0 ' + b[1] + 'Q18 ' + b[1] / 2 + ' 14 6Z', i % 2 ? k.C.leaf : k.C.leafD); k.L('M0 0V' + b[1] * 0.7, k.C.leafL, 4); }); });
    });
    else    k.g(0, -80, { r: Math.sin((t || 0) * 1.3) * 2 }, function () {
      [[-58, -70, -35], [0, -106, 0], [58, -70, 35], [-34, -92, -16], [34, -92, 16]].forEach(function (b, i) {
        k.L('M0 10L' + b[0] + ' ' + b[1], k.C.leafD, 7);
        k.g(b[0], b[1], { r: b[2] }, function () { k.P('M0 30C-34 4-24-40 0-58C24-40 34 4 0 30Z', i % 2 ? k.C.leaf : k.C.leafL); });
      });
    });
    k.P('M-50-76H50L40-8Q38 0 28 0H-28Q-38 0-40-8Z', k.C.acc);
    k.R(-56, -90, 112, 24, 8, k.C.accD);
  });
}
export function bubble(k, x, y, r) {
  k.g(x, y, { s: r / 40 }, function () {
    k.E(0, 0, 40, 40, 'rgba(255,255,255,0.72)');
    k.O(0, 0, 40, '#A9D8E4', 4);
    k.L('M-20-4Q-18-20-2-22', '#FFFFFF', 7);
  });
}
export function faucet(k, x, y, s, run, t) {
  k.g(x, y, { s: s }, function () {
    if (run) {
      k.R(77, -150, 26, run, 12, k.C.water);
      k.g(0, 0, { a: 0.8 }, function () { for (var i = 0; i < 3; i++) k.R(82 + i * 6, -146 + ((t * 260 + i * 61) % Math.max(20, run - 50)), 5, 38, 2.5, '#FFFFFF'); });
    }
    k.L('M0 0V-170A45 45 0 0 1 90-170V-150', k.C.steelD, 38);
    k.L('M-4 0V-170A49 49 0 0 1 84-176', k.C.steel, 18);
    k.R(-38, -18, 76, 24, 10, k.C.steelD);
    k.L('M20-62H72', k.C.steelD, 16);
    k.E(76, -62, 14, 14, k.C.acc);
  });
}
// Sarung tangan karet: jari ke kiri, lengan keluar ke kanan.
export function glove(k, x, y, rot, s) {
  k.g(x, y, { r: rot, s: s }, function () {
    k.R(330, -92, 900, 184, 40, k.C.skin);
    k.P('M20-96C80-128 190-124 340-108V112C200 126 90 128 20 96Z', k.C.hi);
    [[-72, -86], [-24, -122], [24, -116], [72, -72]].forEach(function (f) { k.L('M60 ' + f[0] + 'H' + f[1], k.C.hi, 50); });
    [[-48, -84], [0, -112], [48, -84]].forEach(function (f) { k.L('M66 ' + f[0] + 'H' + f[1], k.C.hiD, 6); });
    k.L('M150 96C90 150 30 158-30 140', k.C.hi, 56);
    k.L('M120 100C92 116 62 122 24 120', k.C.hiD, 6);
    k.R(318, -126, 74, 254, 22, k.C.hiD);
    k.R(340, -126, 16, 254, 8, k.C.hi);
    k.L('M110-92Q180-104 260-96', k.C.hiL, 12);
  });
}
export function shirt(k, x, y, s, color, rot) {
  k.g(x, y, { s: s, r: rot || 0 }, function () {
    k.P('M-46-140L-110-104L-86-52L-60-66V80Q-60 90-50 90H50Q60 90 60 80V-66L86-52L110-104L46-140Q0-104-46-140Z', color);
    k.L('M-46-140Q0-104 46-140', 'rgba(0,0,0,0.18)', 8);
  });
}
export function cloth(k, x, y, s, color, rot) {
  k.g(x, y, { s: s, r: rot || 0 }, function () {
    k.P('M-90 0C-96-40-50-34-40-58C-20-84 18-60 34-66C70-76 94-34 90 0Z', color);
    k.L('M-46-6Q-30-34-10-40M20-6Q30-30 52-36', 'rgba(0,0,0,0.16)', 7);
  });
}
export function folded(k, x, y, w, n, colors, p) {
  for (var i = 0; i < n; i++) {
    var q = Math.max(0, Math.min(1, (p == null ? 1 : p) * n - i));
    if (q <= 0) continue;
    k.g(x, y - i * 46 - (1 - q) * 160, { a: q * 2 }, function () {
      k.R(-w / 2 + (i % 2) * 8, -44, w - (i % 2) * 16, 42, 18, colors[i % colors.length]);
      k.R(-w / 2 + (i % 2) * 8, -26, w - (i % 2) * 16, 6, 3, 'rgba(0,0,0,0.12)');
    });
  }
}
export function basket(k, x, y, s, front) {
  k.g(x, y, { s: s }, function () {
    if (!front) {
      k.E(0, -200, 206, 34, k.C.woodD);
      return;
    }
    k.P('M-210-200Q0-150 210-200L176-22Q172 0 150 0H-150Q-172 0-176-22Z', k.C.wood);
    k.L('M-196-140Q0-92 196-140M-186-86Q0-42 186-86M-178-38Q0 0 178-38', k.C.woodD, 8);
    k.L('M-110-172L-94-10M0-164V-6M110-172L94-10', k.C.woodD, 8);
    k.L('M-210-200Q0-150 210-200', k.C.woodL, 22);
  });
}
export function toy(k, x, y, s, kind) {
  k.g(x, y, { s: s }, function () {
    if (kind === 'ball') {
      k.E(0, -46, 46, 46, k.C.acc);
      k.L('M-44-52Q0-24 44-52M0-92Q-24-46 0 0', k.C.cer, 9);
    } else if (kind === 'blocks') {
      k.R(-66, -62, 62, 62, 10, k.C.blue);
      k.R(4, -62, 62, 62, 10, k.C.hi);
      k.R(-30, -126, 62, 62, 10, k.C.acc);
    } else if (kind === 'book') {
      k.R(-80, -30, 160, 30, 6, k.C.blue);
      k.R(-70, -24, 150, 16, 2, k.C.cer);
      k.R(-66, -58, 140, 28, 6, k.C.acc);
    } else {
      k.R(-78, -52, 156, 40, 14, k.C.hi);
      k.P('M-44-50L-26-86H26L44-50Z', k.C.blue);
      k.E(-42, -12, 19, 19, k.C.ink);
      k.E(42, -12, 19, 19, k.C.ink);
    }
  });
}
export function shoe(k, x, y, s, color, flip, rot) {
  k.g(x, y, { s: s, sx: flip ? -1 : 1, r: rot || 0 }, function () {
    k.P('M-70-70H-20Q0-40 50-34Q80-28 80-8V0H-70Z', color);
    k.R(-76, -10, 160, 16, 8, k.C.cer);
    k.L('M-14-54L4-66M6-42L24-54', k.C.cer, 6);
  });
}

// ---- bahan makanan ----
export function carrot(k, x, y, s, rot, wilt) {
  k.g(x, y, { s: s, r: rot || 0 }, function () {
    k.L('M-4-150Q-34-196-60-190M0-150V-214M4-150Q34-200 58-190', wilt ? '#A9A05A' : k.C.leaf, 18);
    k.P('M-40-132Q0-166 40-132Q34-50 0 0Q-34-50-40-132Z', wilt ? '#D9A06A' : '#E88A3A');
    k.L('M-30-100H-6M8-72H26M-18-46H0', 'rgba(0,0,0,0.16)', 6);
  });
}
export function tomato(k, x, y, s) {
  k.g(x, y, { s: s }, function () {
    k.E(0, -52, 62, 54, k.C.red);
    k.P('M0-104L-32-92L-10-88L-6-68L6-86L32-92Z', k.C.leafD);
    k.L('M-40-66Q-34-84-20-88', 'rgba(255,255,255,0.6)', 8);
  });
}
export function greens(k, x, y, s, wilt) {
  var a = wilt ? '#B3AC62' : k.C.leaf;
  var b = wilt ? '#C8C07C' : k.C.leafL;
  k.g(x, y, { s: s }, function () {
    [[-64, -46, -52], [64, -46, 52], [-36, -84, -24], [36, -84, 24], [0, -98, 0]].forEach(function (l, i) {
      k.g(l[0] * 0.5, -40, { r: l[2] + (wilt ? l[2] * 0.8 : 0) }, function () {
        k.P('M0 20C-62-20-52-120-22-138Q0-164 22-138C52-120 62-20 0 20Z', i % 2 ? a : b);
        k.L('M0 10V-110', wilt ? '#DDD6A2' : '#D8EBC8', 8);
      });
    });
    k.P('M-36-44H36L24 0H-24Z', '#F1F3E0');
  });
}
export function egg(k, x, y, s) {
  k.g(x, y, { s: s }, function () {
    k.P('M0-104C36-104 50-58 50-40C50-12 28 0 0 0C-28 0-50-12-50-40C-50-58-36-104 0-104Z', '#F3DCC0');
    k.L('M-24-62Q-20-80-8-86', '#FFFFFF', 8);
  });
}
export function chili(k, x, y, s, rot) {
  k.g(x, y, { s: s, r: rot || 0 }, function () {
    k.P('M-20-100Q20-110 22-84Q26-30-20 0Q-4-44-20-100Z', k.C.red);
    k.L('M2-100Q4-124 20-128', k.C.leafD, 9);
  });
}
export function bulb(k, x, y, s, color) {
  k.g(x, y, { s: s }, function () {
    k.P('M0-116Q8-84 34-70Q58-54 50-26Q42 0 0 0Q-42 0-50-26Q-58-54-34-70Q-8-84 0-116Z', color);
    k.L('M0-84Q-22-44-10-6M0-84Q22-44 10-6', 'rgba(0,0,0,0.14)', 6);
  });
}
export function boxFood(k, x, y, w, h, colors, lid, o) {
  var opt = o || {};
  k.g(x, y, null, function () {
    if (opt.tissue) k.P('M' + (-w / 2 + 14) + ' ' + (-h + 10) + 'l' + w * 0.18 + '-54l' + w * 0.2 + ' 36l' + w * 0.16 + '-44l' + w * 0.2 + ' 40l' + w * 0.12 + '-30l' + w * 0.06 + ' 60z', '#FFFFFF');
    k.R(-w / 2, -h, w, h, 26, 'rgba(255,255,255,0.75)');
    colors.forEach(function (c, i) {
      var cw = (w - 40) / colors.length;
      for (var j = 0; j < 5; j++) k.E(-w / 2 + 20 + cw * (i + 0.2 + (j % 3) * 0.3), -40 - (j % 2) * 44, cw * 0.24, 34, c);
    });
    k.R(-w / 2, -h, w, h, 26, 'rgba(210,232,238,0.42)');
    k.R(-w / 2 + 18, -h + 26, 12, h - 70, 6, 'rgba(255,255,255,0.8)');
    k.g(0, -h - (1 - lid) * 130, { r: (1 - lid) * -10 }, function () {
      k.R(-w / 2 - 12, -26, w + 24, 40, 16, opt.color || k.C.cab);
      k.R(-w / 2 + 6, -18, w - 60, 8, 4, 'rgba(255,255,255,0.4)');
    });
    if (opt.label > 0) k.g(0, -h / 2, { s: opt.label }, function () {
      k.R(-86, -48, 172, 96, 12, '#FFFFFF');
      k.R(-66, -30, 80, 14, 7, k.C.acc);
      k.R(-66, -4, 132, 10, 5, k.C.cerS);
      k.R(-66, 18, 100, 10, 5, k.C.cerS);
    });
  });
}
