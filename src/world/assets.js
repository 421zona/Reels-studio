// Aset Dunia Vektor: semua bentuk adalah data path SVG asli ("d"), digambar ke
// kanvas lewat Path2D. Tidak ada gambar raster, jadi tajam di resolusi apa pun.

export const PAL = {
  bg: '#050B18', card: '#0F1A38', cell: '#1A2750', navy: '#1D2C5B', ink: '#0A1020',
  cream: '#F6F1E7', gold: '#D2AE4B', orange: '#E07B20', rust: '#B4500F', road: '#1A2036', green: '#35603A'
};

var cache = {};
export function P(d) {
  return cache[d] || (cache[d] = new Path2D(d));
}

// Pembungkus gambar: mode "wire" mengubah semua isian jadi garis.
export function createPen(ctx) {
  var pen = {
    ctx: ctx,
    wire: false,
    wireColor: PAL.gold,
    fill: function (d, color) {
      var path = typeof d === 'string' ? P(d) : d;
      if (pen.wire) {
        ctx.strokeStyle = pen.wireColor;
        ctx.lineWidth = 2 / pen.scale();
        ctx.stroke(path);
      } else {
        ctx.fillStyle = color;
        ctx.fill(path);
      }
    },
    stroke: function (d, color, width) {
      ctx.strokeStyle = pen.wire ? pen.wireColor : color;
      ctx.lineWidth = pen.wire ? 2 / pen.scale() : width;
      ctx.stroke(typeof d === 'string' ? P(d) : d);
    },
    rect: function (x, y, w, h, r, color) {
      var path = new Path2D();
      var rad = Math.max(0, Math.min(r, w / 2, h / 2));
      path.moveTo(x + rad, y);
      path.arcTo(x + w, y, x + w, y + h, rad);
      path.arcTo(x + w, y + h, x, y + h, rad);
      path.arcTo(x, y + h, x, y, rad);
      path.arcTo(x, y, x + w, y, rad);
      path.closePath();
      pen.fill(path, color);
      return path;
    },
    circle: function (x, y, r, color) {
      var path = new Path2D();
      path.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
      pen.fill(path, color);
    },
    text: function (str, x, y, color) {
      if (pen.wire) {
        ctx.strokeStyle = pen.wireColor;
        ctx.lineWidth = 1.5;
        ctx.strokeText(str, x, y);
      } else {
        ctx.fillStyle = color;
        ctx.fillText(str, x, y);
      }
    },
    at: function (x, y, s, rot, fn) {
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.scale(s, s);
      var prev = pen._s;
      pen._s = prev * Math.abs(s || 1);
      fn();
      pen._s = prev;
      ctx.restore();
    },
    _s: 1,
    scale: function () { return Math.max(0.05, pen._s); }
  };
  return pen;
}

var PLANE = {
  body: 'M36 96 C62 78 118 70 180 69 L288 69 C332 69 366 83 384 104 C391 113 385 121 371 124 C330 134 250 138 188 136 C126 134 78 122 36 102 Z',
  belly: 'M44 105 C130 124 290 124 387 113 C384 119 379 122 371 124 C330 134 250 138 188 136 C126 134 82 123 44 105 Z',
  tail: 'M46 96 L20 26 C19 22 21 20 25 20 L54 20 C58 20 61 22 64 25 L112 76 Z',
  tailStripe: 'M33 60 L27 44 L78 40 L93 56 Z',
  stab: 'M66 104 L18 98 C12 97 8 100 12 104 L30 113 L82 116 Z',
  farWing: 'M214 71 L186 42 C184 39 186 37 190 37 L208 37 C212 37 215 38 218 41 L256 71 Z',
  wing: 'M286 116 L206 118 L136 170 C132 174 134 178 140 178 L172 178 C178 178 182 176 186 173 Z',
  engine: 'M190 146 L236 146 C244 146 248 150 248 157 C248 164 244 168 236 168 L190 168 C182 168 180 164 180 157 C180 150 182 146 190 146 Z',
  cockpit: 'M326 77 C346 80 362 89 371 100 L336 100 C329 100 326 97 326 91 Z',
  door: 'M300 82 L314 82 L314 110 L300 110 Z'
};

export function drawPlane(pen, gear) {
  var c = pen.ctx;
  c.lineJoin = 'round';
  if (!pen.wire) {
    // Kontur krem tebal ala stiker supaya terbaca di langit warna apa pun.
    [PLANE.farWing, PLANE.tail, PLANE.stab, PLANE.body, PLANE.wing, PLANE.engine].forEach(function (d) {
      pen.stroke(d, PAL.cream, 13);
    });
  }
  if (gear > 0.02) {
    [[176, 0], [318, -6]].forEach(function (g) {
      pen.rect(g[0] - 2, 130 + g[1], 5, 34 * gear, 2, '#69718A');
      pen.circle(g[0], 166 * gear + 130 * (1 - gear) + 6, 9, PAL.ink);
      pen.circle(g[0], 166 * gear + 130 * (1 - gear) + 6, 3.5, PAL.cream);
    });
  }
  pen.fill(PLANE.farWing, PAL.gold);
  pen.fill(PLANE.tail, PAL.orange);
  pen.fill(PLANE.tailStripe, PAL.rust);
  pen.fill(PLANE.body, '#FFFDF7');
  pen.fill(PLANE.belly, PAL.gold);
  pen.fill(PLANE.stab, PAL.rust);
  for (var i = 0; i < 9; i++) pen.rect(112 + i * 20, 84, 11, 16, 5, PAL.navy);
  pen.fill(PLANE.door, '#E6DFCF');
  pen.fill(PLANE.cockpit, PAL.navy);
  pen.fill(PLANE.wing, PAL.orange);
  pen.fill(PLANE.engine, PAL.rust);
}

var VAN = {
  body: 'M12 104 L12 50 C12 38 20 32 32 30 L232 30 C246 30 254 35 262 46 L286 78 L318 88 C328 91 332 97 332 106 L332 124 C332 130 328 133 322 133 L22 133 C15 133 12 129 12 122 Z',
  low: 'M12 96 L292 96 L318 100 C328 102 332 106 332 112 L332 124 C332 130 328 133 322 133 L22 133 C15 133 12 129 12 122 Z',
  front: 'M214 42 L230 42 C240 42 246 45 252 53 L268 78 L214 78 Z'
};

export function drawVan(pen, dist, bounce) {
  var c = pen.ctx;
  c.lineJoin = 'round';
  pen.at(0, bounce, 1, 0, function () {
    if (!pen.wire) {
      pen.stroke(VAN.body, PAL.cream, 13);
      pen.stroke('M58 -6 L190 -6 L190 26 L58 26 Z', PAL.cream, 13);
    }
    pen.rect(58, -4, 58, 30, 6, PAL.rust);
    pen.rect(120, -14, 34, 40, 6, PAL.navy);
    pen.rect(158, 2, 34, 24, 6, PAL.orange);
    pen.rect(46, 22, 158, 7, 3, PAL.ink);
    pen.fill(VAN.body, '#FFFDF7');
    pen.fill(VAN.low, PAL.orange);
    pen.rect(12, 92, 284, 7, 0, PAL.gold);
    pen.rect(34, 42, 76, 36, 7, PAL.navy);
    pen.rect(120, 42, 84, 36, 7, PAL.navy);
    pen.fill(VAN.front, PAL.navy);
    pen.rect(314, 98, 16, 13, 5, '#FFE9A8');
  });
  [78, 262].forEach(function (x) {
    pen.at(x, 134, 1, dist / 27, function () {
      pen.circle(0, 0, 27, PAL.ink);
      pen.circle(0, 0, 13, PAL.cream);
      pen.rect(-11, -2, 22, 4, 1, PAL.road);
      pen.rect(-2, -11, 4, 22, 1, PAL.road);
    });
  });
}

export function drawCloud(pen, color) {
  pen.fill('M20 60 C4 60 0 34 20 30 C22 8 54 0 70 16 C84 2 114 8 116 28 C140 26 146 60 122 60 Z', color);
}

// ---- Properti di darat. Titik nol = tengah-bawah, y ke atas negatif. ----
function windows(pen, x, y, cols, rows, gx, gy, w, h, seed, lit) {
  for (var r = 0; r < rows; r++) {
    for (var c = 0; c < cols; c++) {
      if (((r * 7 + c * 13 + seed * 5) % 5) < 2) continue;
      pen.rect(x + c * gx, y + r * gy, w, h, 1.5, lit);
    }
  }
}

export const PROPS = {
  tower: function (pen, o) {
    var w = o.w || 84;
    var h = o.h || 190;
    pen.rect(-w / 2, -h, w, h, 4, o.color || PAL.navy);
    windows(pen, -w / 2 + 12, -h + 16, Math.floor((w - 14) / 18), Math.floor((h - 30) / 24), 18, 24, 9, 13, o.seed || 1, PAL.gold);
  },
  control: function (pen) {
    pen.fill('M-13 0 L-9 -170 L9 -170 L13 0 Z', PAL.cream);
    pen.fill('M-34 -204 L34 -204 L22 -166 L-22 -166 Z', PAL.navy);
    pen.rect(-38, -214, 76, 11, 4, PAL.orange);
    pen.rect(-2, -244, 4, 32, 1, PAL.cream);
  },
  hall: function (pen, o) {
    // Atap limasan bertumpuk + papan nama.
    pen.fill('M-216 -96 L-172 -146 L-60 -146 L-24 -104 L24 -104 L60 -146 L172 -146 L216 -96 Z', PAL.orange);
    pen.rect(-200, -98, 400, 98, 2, PAL.cream);
    for (var i = 0; i < 12; i++) pen.rect(-188 + i * 32, -54, 22, 44, 3, i % 3 === 1 ? PAL.gold : PAL.navy);
    pen.rect(-104, -96, 208, 34, 6, PAL.ink);
    pen.ctx.font = '800 21px ' + o.font;
    pen.ctx.textAlign = 'center';
    pen.ctx.textBaseline = 'middle';
    pen.text(o.label, 0, -78, PAL.cream);
  },
  house: function (pen, o) {
    pen.rect(-52, -58, 104, 58, 2, PAL.cream);
    pen.fill('M-68 -54 L-34 -100 L34 -100 L68 -54 Z', o.color || PAL.orange);
    pen.rect(-14, -38, 26, 38, 3, PAL.rust);
    pen.rect(-42, -42, 20, 20, 3, PAL.navy);
    pen.rect(22, -42, 20, 20, 3, PAL.gold);
  },
  shop: function (pen) {
    pen.rect(-60, -76, 120, 76, 3, PAL.cream);
    pen.rect(-48, -44, 58, 28, 2, PAL.navy);
    pen.rect(20, -48, 28, 48, 2, PAL.rust);
    for (var i = 0; i < 6; i++) pen.fill('M' + (-66 + i * 22) + ' -76 h22 v18 a11 11 0 0 1 -22 0 Z', i % 2 ? PAL.cream : PAL.orange);
  },
  tree: function (pen, o) {
    pen.rect(-4, -40, 8, 40, 2, '#5A3B1E');
    pen.fill('M0 -118 C30 -118 40 -90 32 -72 C46 -50 26 -30 0 -32 C-26 -30 -46 -50 -32 -72 C-40 -90 -30 -118 0 -118 Z', o.color || PAL.green);
  },
  palm: function (pen) {
    pen.fill('M-5 0 C-2 -50 4 -90 12 -124 L19 -122 C12 -88 8 -48 7 0 Z', '#6B4522');
    pen.fill('M15 -124 C-8 -150 -40 -142 -52 -116 C-32 -128 -8 -128 15 -122 Z', PAL.green);
    pen.fill('M15 -124 C36 -152 70 -142 80 -114 C60 -128 38 -128 15 -122 Z', PAL.green);
    pen.fill('M15 -124 C2 -114 -18 -100 -22 -78 C-6 -98 6 -108 17 -120 Z', '#2A4D2F');
    pen.fill('M15 -124 C32 -114 48 -98 52 -76 C36 -96 26 -108 14 -120 Z', '#2A4D2F');
  },
  mosque: function (pen) {
    [-150, 150].forEach(function (x) {
      pen.rect(x - 11, -190, 22, 190, 2, PAL.cream);
      pen.rect(x - 16, -150, 32, 8, 2, PAL.gold);
      pen.fill('M' + (x - 14) + ' -190 C' + (x - 16) + ' -212 ' + x + ' -218 ' + x + ' -236 C' + x + ' -218 ' + (x + 16) + ' -212 ' + (x + 14) + ' -190 Z', PAL.ink);
    });
    pen.rect(-120, -92, 240, 92, 2, PAL.cream);
    pen.rect(-46, -122, 92, 32, 2, PAL.cream);
    pen.fill('M-52 -120 C-66 -164 -18 -178 0 -208 C18 -178 66 -164 52 -120 Z', PAL.ink);
    pen.rect(-1.5, -228, 3, 22, 1, PAL.gold);
    [-84, 84].forEach(function (x) {
      pen.fill('M' + (x - 28) + ' -90 C' + (x - 36) + ' -116 ' + (x - 8) + ' -122 ' + x + ' -140 C' + (x + 8) + ' -122 ' + (x + 36) + ' -116 ' + (x + 28) + ' -90 Z', PAL.ink);
    });
    for (var i = 0; i < 5; i++) {
      var x = -84 + i * 42;
      pen.fill('M' + (x - 13) + ' 0 L' + (x - 13) + ' -40 C' + (x - 13) + ' -54 ' + x + ' -58 ' + x + ' -64 C' + x + ' -58 ' + (x + 13) + ' -54 ' + (x + 13) + ' -40 L' + (x + 13) + ' 0 Z', i === 2 ? PAL.gold : PAL.navy);
    }
  },
  field: function (pen, o) {
    var w = o.w || 260;
    pen.rect(-w / 2, -16, w, 16, 6, '#6E8F3C');
    for (var i = 0; i < w / 22 - 1; i++) pen.fill('M' + (-w / 2 + 14 + i * 22) + ' -14 l5 -22 l5 22 Z', i % 2 ? '#8FAE4B' : PAL.gold);
  }
};

// Susunan dunia sepanjang x. Titik 0 = posisi awal kamera.
export const LAYOUT = {
  udara: [
    { x: 600, type: 'hall', sign: 'start' }, { x: 830, type: 'control' },
    { x: 960, type: 'tower', w: 86, h: 210, seed: 1 }, { x: 1060, type: 'tower', w: 76, h: 160, seed: 2, color: '#273A73' },
    { x: 1160, type: 'tower', w: 92, h: 250, seed: 3 }, { x: 1270, type: 'tower', w: 80, h: 180, seed: 4, color: '#273A73' },
    { x: 1380, type: 'tower', w: 88, h: 226, seed: 5 }, { x: 1500, type: 'tree' }, { x: 1570, type: 'house' }, { x: 1670, type: 'tree', color: '#2A4D2F' },
    { x: 1900, type: 'field' }, { x: 2130, type: 'tree' }, { x: 2300, type: 'house', color: PAL.rust }, { x: 2700, type: 'field' },
    { x: 3050, type: 'palm' }, { x: 3300, type: 'house' }, { x: 3700, type: 'tree' }, { x: 4100, type: 'field' },
    { x: 4560, type: 'palm' }, { x: 4650, type: 'palm' }, { x: 5010, type: 'mosque' }, { x: 5310, type: 'palm' },
    { x: 5760, type: 'tree' }, { x: 6240, type: 'hall', sign: 'end' }, { x: 6500, type: 'palm' }
  ],
  darat: [
    { x: 190, type: 'house' }, { x: 330, type: 'tree' }, { x: 460, type: 'house', color: PAL.rust }, { x: 600, type: 'palm' },
    { x: 760, type: 'shop' }, { x: 900, type: 'tree', color: '#2A4D2F' }, { x: 1150, type: 'field', w: 340 }, { x: 1420, type: 'palm' },
    { x: 1560, type: 'house' }, { x: 1700, type: 'tree' }, { x: 2030, type: 'mosque' }, { x: 2330, type: 'palm' }, { x: 2620, type: 'field', w: 420 },
    { x: 2920, type: 'tree' }, { x: 3060, type: 'shop' }, { x: 3220, type: 'house', color: PAL.rust }, { x: 3360, type: 'tree', color: '#2A4D2F' },
    { x: 3700, type: 'field', w: 460 }, { x: 4040, type: 'palm' }, { x: 4240, type: 'tower', w: 80, h: 150, seed: 2, color: '#273A73' },
    { x: 4340, type: 'tower', w: 86, h: 210, seed: 1 }, { x: 4450, type: 'tower', w: 78, h: 170, seed: 4, color: '#273A73' },
    { x: 4570, type: 'tower', w: 90, h: 240, seed: 3 }, { x: 4760, type: 'tree' }, { x: 4900, type: 'shop' }, { x: 5080, type: 'palm' },
    { x: 5400, type: 'tree' }, { x: 5760, type: 'house' }, { x: 6240, type: 'hall', sign: 'end' }, { x: 6500, type: 'palm' }
  ]
};
