// Sintesis suara Dunia Vektor (non-musik, tanpa file eksternal).
export function scheduleWorldFoley(p) {
  if (!p || String(p.type).indexOf('world_') !== 0) return false;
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

  switch (p.type) {
    case 'world_pop':
      pop(t, 1);
      break;
    case 'world_check':
      noise(t, 0.012, 'bandpass', 3200, 2200, 2, 0.34, false, 0.001);
      pop(t + 0.055, 1.25);
      break;
    case 'world_cards':
      for (var c = 0; c < 5; c++) pop(t + c * 0.085, 0.8 + c * 0.07);
      break;
    case 'world_flap':
      // Papan split-flap: kepak rapat yang melambat.
      for (var i = 0, at = t; i < 13; i++) {
        noise(at, 0.02, 'bandpass', 1900 + ((i * 617) % 900), 1100, 1.8, 0.3 * (1 - i * 0.035), false, 0.001);
        at += 0.03 + i * 0.0035;
      }
      break;
    case 'world_draw':
      for (var d = 0; d < 4; d++) noise(t + d * 0.07, 0.06, 'bandpass', 3000, 4300, 1.4, 0.1, false, 0.012);
      break;
    case 'world_pass':
      noise(t, 1.1, 'bandpass', 380, 1100, 0.8, 0.34, true, 0.5);
      break;
    case 'world_depart':
      noise(t, 1.5, 'lowpass', 260, 1300, 0.9, 0.5, true, 0.85);
      noise(t + 0.2, 1.2, 'bandpass', 900, 2300, 0.7, 0.14, true, 0.7);
      break;
    case 'world_wind':
      sustained('bandpass', 260, 620, 0.6, 0.12);
      break;
    case 'world_road':
      sustained('lowpass', 190, 420, 0.7, 0.13);
      break;
    case 'world_touch':
      body(t + 0.06, 0.13, 130, 58, 0.5);
      noise(t, 0.42, 'bandpass', 1500, 420, 0.9, 0.26, true, 0.03);
      break;
    case 'world_scan':
      noise(t, bed, 'bandpass', 4600, 1500, 1.8, 0.16, false, bed * 0.3);
      for (var s = 0; s < 6; s++) noise(t + (bed * s) / 6, 0.012, 'highpass', 3600, 3000, 1, 0.07, false, 0.001);
      break;
    default:
      return false;
  }
  return true;
}
