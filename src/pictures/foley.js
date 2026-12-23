// Sintesis suara untuk gambar naskah (non-musik, tanpa file eksternal).
export function schedulePictureFoley(p) {
  if (!p || String(p.type).indexOf('pic_') !== 0) return false;
  var ctx = p.ctx;
  var t = p.at || 0;
  var vol = typeof p.volMul === 'number' ? p.volMul : 1;
  var bed = Math.max(0.3, Math.min(120, Number(p.bedSec) || 1));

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
    f.frequency.setValueAtTime(f0, at);
    f.frequency.exponentialRampToValueAtTime(f1, at + dur);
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
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(f1, at + dur);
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

  switch (p.type) {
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
