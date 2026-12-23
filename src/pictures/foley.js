// Penyama keras-pelan antarbunyi, dari pengukuran RMS 200 ms.
var LEVEL = { pic_stir: 1, pic_coindrop: 1, pic_cash: 1, pic_tumble: 1, pic_roll: 1, pic_bottle: 0.76, pic_ceramic: 0.76, pic_cutlery: 1.1, pic_metal: 0.83, pic_coins: 1.2, pic_key: 0.76, pic_door: 0.58, pic_fridge: 0.76, pic_lid: 0.91, pic_bag: 1.58, pic_crumple: 1.78, pic_fold: 1.74, pic_marker: 2.82, pic_zip: 2.82, pic_leaf: 2.09, pic_blocks: 0.91, pic_step: 0.83, pic_book: 0.5, pic_switch: 1.58, pic_tapscreen: 0.91, pic_buzz: 0.63, pic_shutter: 1.74, pic_pills: 2.09, pic_printer: 1.58, pic_drawer: 0.83, pic_arrow: 0.63, pic_balloon: 1.32, pic_match: 1.32, pic_bell: 0.91, pic_alarm: 1.2, pic_boil: 0.83, pic_washer: 0.44, pic_engine: 0.23, pic_amb_birds: 1.1, pic_amb_rain: 1.32, pic_amb_wind: 0.69, pic_amb_dusk: 0.52, pic_amb_night: 0.63, pic_flip: 1.2, pic_cloth: 1.1, pic_chalk: 1.74, pic_sand: 2.51, pic_beep: 1.45, pic_pop: 0.91, pic_check: 0.91, pic_write: 2.82, pic_crank: 2.82, pic_tick: 2.24, pic_water: 0.83, pic_scrub: 1.58, pic_broom: 1.32, pic_rustle: 1.1, pic_drop: 0.69, pic_thump: 0.44, pic_knock: 0.63, pic_clink: 2.0, pic_pour: 1.1, pic_chop: 0.79, pic_sizzle: 2.51, pic_air: 0.52, pic_grind: 0.63 };

// Sintesis suara untuk gambar naskah (non-musik, tanpa file eksternal).
export function schedulePictureFoley(p) {
  if (!p || String(p.type).indexOf('pic_') !== 0) return false;
  var ctx = p.ctx;
  var t = p.at || 0;
  var vol = (typeof p.volMul === 'number' ? p.volMul : 1) * (LEVEL[p.type] || 1);
  var bed = Math.max(0.3, Math.min(120, Number(p.bedSec) || 1));

  var pitch = typeof p.pitchMul === 'number' ? p.pitchMul : 1;

  function out(node) {
    node.connect(p.dest);
  }
  function noise(at, dur, type, f0, f1, q, peak, pink, attack) {
    var src = ctx.createBufferSource();
    src.buffer = (pink && p.pinkBuf) || p.whiteBuf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0 * pitch, at);
    f.frequency.exponentialRampToValueAtTime(f1 * pitch, at + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak * vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f);
    f.connect(g);
    out(g);
    src.start(at, (at * 0.37) % 1.2);
    src.stop(at + dur + 0.02);
    if (p.trackList) p.trackList.push(src);
  }
  function body(at, dur, f0, f1, peak) {
    var o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0 * pitch, at);
    o.frequency.exponentialRampToValueAtTime(f1 * pitch, at + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak * vol, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    out(g);
    o.start(at);
    o.stop(at + dur + 0.02);
    if (p.trackList) p.trackList.push(o);
  }
  function pop(at, k) {
    body(at, 0.07, 460 * k, 170 * k, 0.4);
    noise(at, 0.022, 'bandpass', 2100 * k, 1200 * k, 1.6, 0.3, false, 0.002);
  }
  // Latar panjang: masuk pelan, bergelombang tak beraturan, keluar pelan.
  function sustained(type, f0, f1, q, peak) {
    var src = ctx.createBufferSource();
    src.buffer = p.pinkBuf || p.whiteBuf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    f.frequency.setValueAtTime(f0, t);
    var steps = Math.max(3, Math.round(bed / 0.9));
    for (var i = 1; i < steps; i++) {
      var x = i / steps;
      var wob = 0.78 + 0.22 * Math.sin(i * 2.4) * Math.cos(i * 0.9);
      var env = Math.min(1, x * 3.2, (1 - x) * 3.2);
      g.gain.linearRampToValueAtTime(Math.max(0.0001, peak * vol * env * wob), t + bed * x);
      f.frequency.linearRampToValueAtTime(f0 + (f1 - f0) * Math.sin(Math.PI * x) * wob, t + bed * x);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + bed);
    src.connect(f);
    f.connect(g);
    out(g);
    src.start(t);
    src.stop(t + bed + 0.05);
    if (p.trackList) p.trackList.push(src);
  }

  // Rentetan bunyi sepanjang latar (detik jarum, pisau, ulekan).
  function repeat(gap, fn) {
    for (var x = 0, n = 0; x < bed - 0.05 && n < 60; x += gap, n++) fn(t + x, n);
  }

  // Suasana: datar sepanjang adegan, ujungnya saja yang memudar supaya
  // tersambung mulus dengan adegan sebelum dan sesudahnya.
  function ambient(type, freq, q, peak, waveHz, depth) {
    var src = ctx.createBufferSource();
    src.buffer = p.pinkBuf || p.whiteBuf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    var g = ctx.createGain();
    var fade = Math.min(0.5, bed / 3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak * vol, t + fade);
    for (var x = fade + 0.35; x < bed - fade; x += 0.35) g.gain.linearRampToValueAtTime(peak * vol * (1 - depth + depth * Math.sin((t + x) * waveHz * 6.283)), t + x);
    g.gain.linearRampToValueAtTime(0.0001, t + bed);
    src.connect(f);
    f.connect(g);
    out(g);
    src.start(t, (t * 0.61) % 1.4);
    src.stop(t + bed + 0.05);
    if (p.trackList) p.trackList.push(src);
  }
  function chirp(at, f0, f1, dur, peak) {
    var o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak * vol, at + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    out(g);
    o.start(at);
    o.stop(at + dur + 0.02);
    if (p.trackList) p.trackList.push(o);
  }

  // Dentingan benda padat: beberapa getaran tak selaras yang cepat hilang,
  // jadi terdengar sebagai kaca/logam, bukan nada.
  function ring(at, dur, freqs, peak) {
    freqs.forEach(function (fq, n) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(fq * pitch, at);
      var g = ctx.createGain();
      var d = dur / (1 + n * 0.45);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak * vol / (1 + n * 0.5), at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g);
      out(g);
      o.start(at);
      o.stop(at + d + 0.02);
      if (p.trackList) p.trackList.push(o);
    });
  }
  var GLASS = [2140, 3470, 5230];
  var CHINA = [1180, 2390, 3910];
  var STEEL = [2760, 4390, 6120];
  function some(list, k) { return list.map(function (x) { return x * k; }); }

  switch (p.type) {
    case 'pic_bottle':
      // Dua botol bersentuhan lalu diletakkan.
      ring(t, 0.3, GLASS, 0.17);
      noise(t, 0.012, 'bandpass', 3600, 2400, 2, 0.3, false, 0.001);
      ring(t + 0.17, 0.24, some(GLASS, 1.13), 0.11);
      body(t + 0.36, 0.09, 260, 150, 0.28);
      noise(t + 0.36, 0.03, 'bandpass', 1500, 800, 1.4, 0.2, true, 0.001);
      break;
    case 'pic_ceramic':
      ring(t, 0.16, CHINA, 0.22);
      noise(t, 0.02, 'bandpass', 2300, 1300, 1.6, 0.34, false, 0.001);
      ring(t + 0.13, 0.12, some(CHINA, 0.89), 0.13);
      body(t + 0.13, 0.07, 300, 170, 0.2);
      break;
    case 'pic_cutlery':
      ring(t, 0.2, STEEL, 0.12);
      ring(t + 0.09, 0.17, some(STEEL, 1.17), 0.09);
      ring(t + 0.24, 0.15, CHINA, 0.14);
      break;
    case 'pic_metal':
      ring(t, 0.42, [920, 1510, 2670, 4080], 0.12);
      noise(t, 0.015, 'bandpass', 2600, 1700, 2, 0.24, false, 0.001);
      body(t, 0.1, 210, 120, 0.24);
      break;
    case 'pic_coins':
      for (var cn = 0; cn < 5; cn++) {
        var ct = t + [0, 0.07, 0.17, 0.24, 0.38][cn];
        ring(ct, 0.12, some([3310, 5170, 6480], 1 + ((cn * 37) % 11) / 40), 0.1 - cn * 0.01);
        noise(ct, 0.01, 'bandpass', 5200, 4100, 2, 0.2, false, 0.001);
      }
      break;
    case 'pic_coindrop':
      // Satu per satu masuk stoples kaca.
      for (var cd = 0; cd < 3; cd++) {
        ring(t + cd * 0.21, 0.1, some([3310, 5170], 1 + cd * 0.07), 0.09);
        ring(t + cd * 0.21 + 0.05, 0.13, some(GLASS, 0.86), 0.06);
        body(t + cd * 0.21 + 0.05, 0.05, 340, 210, 0.14);
      }
      break;
    case 'pic_cash':
      for (var cs = 0; cs < 6; cs++) noise(t + cs * 0.1, 0.06, 'bandpass', 1300, 3000, 1, 0.3, false, 0.025);
      break;
    case 'pic_stir':
      // Sendok berputar di mangkuk.
      for (var sr = 0; sr < 5; sr++) ring(t + sr * 0.13, 0.1, some(CHINA, sr % 2 ? 1.31 : 1.2), 0.13 - sr * 0.012);
      noise(t, 0.6, 'bandpass', 1500, 2100, 1, 0.07, true, 0.1);
      break;
    case 'pic_tumble':
      for (var tb = 0; tb < 7; tb++) {
        body(t + tb * 0.075 + (tb % 3) * 0.02, 0.04, 480 + (tb * 211) % 420, 330, 0.28 - tb * 0.025);
        noise(t + tb * 0.075 + (tb % 3) * 0.02, 0.012, 'bandpass', 1500 + (tb * 307) % 900, 900, 2, 0.28, false, 0.001);
      }
      break;
    case 'pic_roll':
      // Mobil-mobilan meluncur lalu menabrak balok.
      for (var rl = 0; rl < 14; rl++) noise(t + rl * 0.034, 0.03, 'bandpass', 700 + (rl % 2) * 180, 620, 1.6, 0.2 + rl * 0.008, true, 0.004);
      body(t + 0.52, 0.06, 560, 380, 0.34);
      noise(t + 0.52, 0.014, 'bandpass', 1800, 1000, 2, 0.34, false, 0.001);
      break;
    case 'pic_key':
      for (var kn = 0; kn < 4; kn++) ring(t + kn * 0.075, 0.09, some([3900, 5400], 1 + ((kn * 29) % 13) / 50), 0.07);
      noise(t + 0.42, 0.02, 'bandpass', 1900, 1000, 2, 0.5, false, 0.001);
      body(t + 0.42, 0.05, 260, 130, 0.3);
      noise(t + 0.55, 0.025, 'bandpass', 1300, 700, 1.6, 0.55, true, 0.001);
      body(t + 0.55, 0.08, 180, 90, 0.4);
      break;
    case 'pic_door':
      // Gagang ditekan, engsel bergerak, daun pintu menutup.
      noise(t, 0.022, 'bandpass', 1700, 900, 2, 0.4, false, 0.001);
      noise(t + 0.06, 0.34, 'bandpass', 420, 760, 2.4, 0.2, true, 0.12);
      body(t + 0.46, 0.16, 140, 62, 0.5);
      noise(t + 0.46, 0.07, 'lowpass', 900, 260, 0.8, 0.5, true, 0.002);
      break;
    case 'pic_fridge':
      noise(t, 0.09, 'bandpass', 520, 1300, 1, 0.5, true, 0.03);
      body(t, 0.1, 120, 62, 0.4);
      ring(t + 0.2, 0.16, GLASS, 0.07);
      ring(t + 0.27, 0.13, some(GLASS, 1.16), 0.06);
      ring(t + 0.38, 0.11, some(GLASS, 0.93), 0.04);
      break;
    case 'pic_lid':
      // Tutup plastik: ditekan dua sisi sampai mengunci.
      [0, 0.16].forEach(function (d) {
        noise(t + d, 0.018, 'bandpass', 1900, 950, 1.8, 0.5, false, 0.001);
        body(t + d, 0.05, 420, 210, 0.32);
      });
      noise(t + 0.2, 0.12, 'highpass', 2600, 1800, 0.7, 0.05, false, 0.02);
      break;
    case 'pic_bag':
      for (var bg = 0; bg < 8; bg++) noise(t + bg * 0.07 + (bg % 3) * 0.013, 0.05, 'bandpass', 1500 + (bg * 611) % 2300, 1300 + (bg * 389) % 1500, 1, 0.3 - bg * 0.02, false, 0.004);
      noise(t, 0.6, 'bandpass', 900, 1600, 0.6, 0.12, true, 0.15);
      break;
    case 'pic_crumple':
      for (var cr = 0; cr < 13; cr++) noise(t + cr * 0.045 + (cr % 4) * 0.009, 0.024, 'bandpass', 1700 + (cr * 733) % 3100, 1500, 1.6, 0.18 + ((cr * 7) % 5) * 0.05, false, 0.001);
      break;
    case 'pic_fold':
      // Kertas dilipat: gesekan, lalu garis lipatan ditekan kuku.
      noise(t, 0.2, 'bandpass', 1500, 2900, 0.8, 0.26, false, 0.07);
      noise(t + 0.3, 0.24, 'bandpass', 3100, 4600, 1.2, 0.26, false, 0.03);
      break;
    case 'pic_marker':
      for (var mk = 0; mk < 4; mk++) noise(t + mk * 0.14, 0.11, 'bandpass', mk % 2 ? 1500 : 2100, mk % 2 ? 2100 : 1600, 2.6, 0.24, false, 0.02);
      break;
    case 'pic_shake':
      // Kain dikibaskan sekali lalu jatuh.
      noise(t, 0.13, 'bandpass', 360, 1300, 0.7, 0.5, true, 0.05);
      noise(t + 0.15, 0.05, 'bandpass', 900, 380, 0.9, 0.5, true, 0.003);
      noise(t + 0.24, 0.26, 'bandpass', 820, 420, 0.7, 0.24, true, 0.06);
      break;
    case 'pic_zip':
      for (var zp = 0; zp < 26; zp++) noise(t + zp * 0.019, 0.013, 'bandpass', 2000 + zp * 75, 1800 + zp * 60, 2, 0.17 + (zp % 3) * 0.03, false, 0.001);
      break;
    case 'pic_leaf':
      for (var lf = 0; lf < 7; lf++) noise(t + lf * 0.06 + (lf % 2) * 0.02, 0.07, 'bandpass', 2700 + (lf * 457) % 2100, 2400, 0.9, 0.17, false, 0.012);
      break;
    case 'pic_blocks':
      for (var bk = 0; bk < 4; bk++) {
        var bt = t + [0, 0.12, 0.2, 0.37][bk];
        body(bt, 0.055, 640 + (bk * 170) % 330, 420, 0.32 - bk * 0.04);
        noise(bt, 0.014, 'bandpass', 1700 + bk * 240, 1000, 2, 0.34, false, 0.001);
      }
      break;
    case 'pic_step':
      for (var st = 0; st < 3; st++) {
        body(t + st * 0.27, 0.08, 150, 70, 0.42 - st * 0.05);
        noise(t + st * 0.27, 0.07, 'bandpass', 700, 420, 0.8, 0.34, true, 0.004);
      }
      break;
    case 'pic_book':
      noise(t, 0.12, 'bandpass', 900, 2000, 0.8, 0.2, false, 0.06);
      body(t + 0.13, 0.13, 170, 74, 0.5);
      noise(t + 0.13, 0.06, 'lowpass', 1300, 420, 0.8, 0.5, true, 0.002);
      break;
    case 'pic_switch':
      noise(t, 0.012, 'bandpass', 2700, 1500, 2.4, 0.55, false, 0.001);
      body(t, 0.03, 520, 250, 0.26);
      noise(t + 0.045, 0.01, 'bandpass', 1900, 1100, 2.4, 0.26, false, 0.001);
      break;
    case 'pic_tapscreen':
      body(t, 0.045, 240, 130, 0.4);
      noise(t, 0.012, 'bandpass', 1500, 900, 1.4, 0.3, false, 0.001);
      body(t + 0.19, 0.04, 270, 140, 0.26);
      break;
    case 'pic_buzz':
      // Ponsel bergetar di atas meja: dua dengung pendek.
      [0, 0.32].forEach(function (d) {
        for (var bz = 0; bz < 11; bz++) {
          body(t + d + bz * 0.02, 0.018, 168, 150, 0.3);
          noise(t + d + bz * 0.02, 0.01, 'bandpass', 620, 420, 1.4, 0.2, true, 0.001);
        }
      });
      break;
    case 'pic_shutter':
      noise(t, 0.016, 'bandpass', 3300, 1700, 1.8, 0.55, false, 0.001);
      noise(t + 0.075, 0.022, 'bandpass', 2400, 1200, 1.6, 0.5, false, 0.001);
      body(t + 0.075, 0.035, 320, 170, 0.2);
      break;
    case 'pic_pills':
      for (var pl = 0; pl < 9; pl++) {
        noise(t + pl * 0.06 + (pl % 3) * 0.012, 0.014, 'bandpass', 2300 + (pl * 521) % 1500, 1700, 3, 0.36, false, 0.001);
        body(t + pl * 0.06 + (pl % 3) * 0.012, 0.02, 760, 520, 0.08);
      }
      break;
    case 'pic_printer':
      for (var pr = 0; pr < 9; pr++) noise(t + pr * 0.055, 0.036, 'bandpass', 1900 + (pr % 2) * 500, 1700, 2.2, 0.26, false, 0.003);
      noise(t + 0.58, 0.13, 'highpass', 2300, 4200, 0.8, 0.26, false, 0.01);
      break;
    case 'pic_drawer':
      noise(t, 0.38, 'bandpass', 380, 720, 1, 0.42, true, 0.1);
      body(t + 0.4, 0.09, 200, 95, 0.42);
      noise(t + 0.4, 0.03, 'bandpass', 1000, 560, 1.4, 0.34, true, 0.001);
      break;
    case 'pic_arrow':
      noise(t, 0.2, 'bandpass', 900, 2600, 1.2, 0.16, false, 0.13);
      body(t + 0.22, 0.1, 230, 95, 0.55);
      noise(t + 0.22, 0.035, 'bandpass', 1500, 700, 1.2, 0.45, false, 0.001);
      break;
    case 'pic_balloon':
      for (var bl = 0; bl < 5; bl++) noise(t + bl * 0.07, 0.055, 'bandpass', 640 + bl * 120, 900 + bl * 130, 5, 0.42, true, 0.012);
      body(t + 0.44, 0.06, 330, 190, 0.26);
      break;
    case 'pic_match':
      noise(t, 0.13, 'bandpass', 2300, 3900, 0.9, 0.34, false, 0.02);
      noise(t + 0.13, 0.6, 'bandpass', 1300, 480, 0.7, 0.26, true, 0.05);
      break;
    case 'pic_bell':
      ring(t, 0.8, [1230, 1985, 3120, 4470], 0.1);
      noise(t, 0.01, 'bandpass', 3200, 2200, 2, 0.2, false, 0.001);
      break;
    case 'pic_alarm':
      // Pemukul weker mekanis di antara dua lonceng.
      for (var al = 0; al < 14; al++) ring(t + al * 0.046, 0.08, some([2230, 3680], al % 2 ? 1.09 : 1), 0.1 * Math.min(1, (14 - al) / 5));
      break;
    case 'pic_boil':
      sustained('bandpass', 520, 900, 0.6, 0.16);
      repeat(0.11, function (at, n) { body(at + (n % 4) * 0.018, 0.04, 210 + (n * 97) % 260, 420 + (n * 61) % 200, 0.13); });
      break;
    case 'pic_engine':
      // Mesin mobil halus: dengung rendah dan desis ban.
      sustained('lowpass', 190, 260, 0.9, 0.42);
      sustained('bandpass', 900, 1300, 0.5, 0.05);
      repeat(0.085, function (at, n) { body(at, 0.075, 74 + (n % 3) * 5, 58, 0.16); });
      break;
    case 'pic_washer':
      sustained('lowpass', 420, 620, 0.7, 0.24);
      repeat(0.62, function (at) { noise(at, 0.42, 'bandpass', 500, 1050, 0.9, 0.2, true, 0.18); });
      break;
    case 'pic_amb_birds':
      ambient('bandpass', 1300, 0.4, 0.05, 0.2, 0.3);
      for (var bi = 0; bi < bed - 0.6; bi += 1.15) {
        var tone = 2600 + ((Math.floor((t + bi) * 10) * 397) % 1500);
        var count = 2 + Math.floor(tone) % 3;
        for (var bn = 0; bn < count; bn++) chirp(t + bi + 0.2 + bn * 0.11, tone, tone * (bn % 2 ? 0.8 : 1.28), 0.08, 0.045);
      }
      break;
    case 'pic_amb_rain':
      ambient('highpass', 1500, 0.4, 0.09, 0.13, 0.18);
      repeat(0.13, function (at, n) { noise(at + (n % 5) * 0.017, 0.014, 'bandpass', 1500 + (n * 733) % 2600, 1100, 5, 0.12, false, 0.001); });
      break;
    case 'pic_amb_wind':
      ambient('bandpass', 480, 0.7, 0.13, 0.24, 0.5);
      ambient('bandpass', 2300, 0.6, 0.035, 0.37, 0.6);
      break;
    case 'pic_amb_dusk':
      ambient('lowpass', 520, 0.5, 0.12, 0.1, 0.2);
      repeat(1.3, function (at) { for (var dn = 0; dn < 3; dn++) chirp(at + 0.3 + dn * 0.07, 3900, 3750, 0.045, 0.02); });
      break;
    case 'pic_amb_night':
      ambient('lowpass', 420, 0.5, 0.1, 0.09, 0.2);
      repeat(0.72, function (at, n) { for (var nn = 0; nn < 4; nn++) chirp(at + 0.1 + nn * 0.055, n % 3 ? 4300 : 3500, n % 3 ? 4250 : 3450, 0.035, 0.028); });
      break;
    case 'pic_flip':
      noise(t, 0.16, 'bandpass', 1100, 3600, 0.8, 0.34, false, 0.09);
      noise(t + 0.15, 0.05, 'bandpass', 1500, 600, 1, 0.4, true, 0.002);
      break;
    case 'pic_cloth':
      for (var cl = 0; cl < 3; cl++) noise(t + cl * 0.11, 0.13, 'bandpass', 420 + cl * 170, 900, 0.8, 0.36, true, 0.04);
      break;
    case 'pic_chalk':
      for (var ck = 0; ck < 5; ck++) {
        body(t + ck * 0.12, 0.03, 900, 420, 0.16);
        noise(t + ck * 0.12, 0.09, 'bandpass', 3300, 2500, 2.4, 0.2, false, 0.004);
      }
      break;
    case 'pic_sand':
      sustained('highpass', 3800, 4600, 0.6, 0.12);
      break;
    case 'pic_beep':
      // Klik tombol plastik, bukan nada.
      for (var bp = 0; bp < 3; bp++) {
        noise(t + bp * 0.24, 0.014, 'bandpass', 2700, 1500, 3, 0.5, false, 0.001);
        body(t + bp * 0.24, 0.03, 420, 210, 0.3);
      }
      break;
    case 'pic_whoosh':
      noise(t, 0.34, 'bandpass', 500, 1500, 0.8, 0.3, true, 0.14);
      break;
    case 'pic_pop':
      pop(t, 1);
      break;
    case 'pic_check':
      noise(t, 0.012, 'bandpass', 3200, 2200, 2, 0.34, false, 0.001);
      pop(t + 0.055, 1.25);
      break;
    case 'pic_write':
      for (var w = 0; w < 6; w++) noise(t + w * 0.085, 0.07, 'bandpass', 2600 + (w % 2) * 900, 3600, 1.4, 0.12, false, 0.015);
      break;
    case 'pic_paper':
      for (var a = 0; a < 4; a++) noise(t + a * 0.055, 0.08, 'highpass', 2200 + a * 300, 3800, 0.7, 0.16, false, 0.008);
      break;
    case 'pic_crank':
      for (var i = 0; i < 9; i++) noise(t + i * 0.06, 0.016, 'bandpass', 2500, 1700, 3, 0.26, false, 0.001);
      break;
    case 'pic_tick':
      repeat(0.5, function (at, n) {
        noise(at, 0.022, 'bandpass', n % 2 ? 2300 : 3100, 1500, 4, 0.5, false, 0.001);
        body(at, 0.03, n % 2 ? 620 : 820, 300, 0.12);
      });
      break;
    case 'pic_water':
      sustained('bandpass', 900, 1700, 0.5, 0.2);
      repeat(0.31, function (at, n) { body(at + (n % 3) * 0.05, 0.06, 420 + (n * 137) % 380, 880, 0.07); });
      break;
    case 'pic_scrub':
      noise(t, 0.2, 'bandpass', 900, 2100, 1, 0.34, true, 0.08);
      noise(t + 0.24, 0.2, 'bandpass', 1900, 800, 1, 0.28, true, 0.07);
      break;
    case 'pic_broom':
      noise(t, 0.36, 'bandpass', 1500, 3400, 0.8, 0.26, false, 0.12);
      break;
    case 'pic_rustle':
      noise(t, 0.26, 'bandpass', 700, 1500, 0.7, 0.36, true, 0.07);
      noise(t + 0.18, 0.2, 'bandpass', 1300, 600, 0.7, 0.24, true, 0.05);
      break;
    case 'pic_drop':
      body(t, 0.1, 210, 80, 0.5);
      noise(t, 0.09, 'bandpass', 900, 350, 1, 0.4, true, 0.003);
      break;
    case 'pic_thump':
      body(t, 0.16, 130, 52, 0.6);
      noise(t, 0.07, 'lowpass', 700, 220, 0.8, 0.4, true, 0.003);
      break;
    case 'pic_knock':
      for (var q = 0; q < 3; q++) {
        body(t + q * 0.2, 0.08, 240, 120, 0.6);
        noise(t + q * 0.2, 0.03, 'bandpass', 1100, 600, 1.6, 0.4, false, 0.001);
      }
      break;
    case 'pic_clink':
      // Sentuhan kaca/koin: derau sempit yang sangat pendek, bukan nada.
      noise(t, 0.05, 'bandpass', 5200, 4300, 6, 0.5, false, 0.001);
      noise(t + 0.07, 0.04, 'bandpass', 6100, 5000, 6, 0.36, false, 0.001);
      break;
    case 'pic_pour':
      noise(t, 1, 'bandpass', 700, 1700, 1.4, 0.26, true, 0.18);
      for (var u = 0; u < 9; u++) body(t + 0.08 + u * 0.095, 0.05, 330 + u * 34, 560 + u * 40, 0.08);
      break;
    case 'pic_chop':
      repeat(0.385, function (at) {
        body(at, 0.05, 190, 95, 0.5);
        noise(at, 0.035, 'bandpass', 2100, 900, 1.2, 0.42, false, 0.001);
      });
      break;
    case 'pic_sizzle':
      sustained('highpass', 3000, 4200, 0.5, 0.11);
      repeat(0.17, function (at, n) { noise(at + (n % 4) * 0.021, 0.012, 'bandpass', 3400 + (n * 531) % 2400, 2600, 3, 0.16, false, 0.001); });
      break;
    case 'pic_air':
      // Napas: derau lembut yang naik lalu turun.
      repeat(1.65, function (at, n) { noise(at, 1.4, 'bandpass', n % 2 ? 900 : 420, n % 2 ? 420 : 900, 0.7, 0.3, true, 0.6); });
      break;
    case 'pic_grind':
      repeat(0.6, function (at) { noise(at, 0.34, 'bandpass', 420, 900, 1, 0.42, true, 0.14); });
      break;
    default:
      return false;
  }
  return true;
}
