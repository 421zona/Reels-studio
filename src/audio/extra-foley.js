// Sintesis foley untuk 8 suara baru (Tech UI + Cinematic). Dipanggil dari
// scheduleFoleyOnContext saat tipe suara bukan milik 6 kit lama.

export function scheduleExtraFoley(p) {
  if (!p || !p.ctx || !p.dest) return false;
  var ctx = p.ctx;
  var dest = p.dest;
  var white = p.whiteBuf;
  var pink = p.pinkBuf || p.whiteBuf;
  var type = p.type;
  var t = p.at || 0;
  var trackList = p.trackList;
  var volMul = typeof p.volMul === 'number' ? p.volMul : 1;
  var durMul = typeof p.durMul === 'number' ? p.durMul : 1;
  var pitchMul = typeof p.pitchMul === 'number' ? p.pitchMul : 1;

  function hz(v) {
    return Math.max(24, Math.min(15000, v * pitchMul));
  }

  function noise(at, dur, fType, f0, f1, q, peak, usePink, rise) {
    if (!ctx.createBufferSource || !white) return;
    var d = Math.max(0.01, dur * durMul);
    var src = ctx.createBufferSource();
    src.buffer = usePink ? pink : white;
    src.loop = true;
    var flt = ctx.createBiquadFilter();
    flt.type = fType;
    flt.Q.value = q || 1.2;
    var s = hz(f0);
    var e = f1 ? hz(f1) : s;
    flt.frequency.setValueAtTime(s, at);
    if (e !== s) flt.frequency.exponentialRampToValueAtTime(e, at + d);
    var g = ctx.createGain();
    var amp = Math.max(0.002, Math.min(0.85, peak * volMul));
    g.gain.setValueAtTime(0.0001, at);
    if (rise) {
      g.gain.exponentialRampToValueAtTime(amp, at + Math.max(0.02, d * 0.82));
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    } else {
      g.gain.linearRampToValueAtTime(amp, at + Math.min(0.006, d * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    }
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(at, (at * 0.41) % 1.1, d + 0.02);
    if (trackList) trackList.push(src);
  }

  function tone(at, dur, f0, f1, peak, shape, pitchDrop) {
    if (!ctx.createOscillator) return;
    var d = Math.max(0.015, dur * durMul);
    var osc = ctx.createOscillator();
    osc.type = shape || 'sine';
    osc.frequency.setValueAtTime(hz(f0), at);
    if (pitchDrop) osc.frequency.exponentialRampToValueAtTime(hz(f1 || f0), at + d);
    var g = ctx.createGain();
    var amp = Math.max(0.002, Math.min(0.75, peak * volMul));
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(amp, at + Math.min(0.008, d * 0.22));
    g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    osc.connect(g);
    g.connect(dest);
    osc.start(at);
    osc.stop(at + d + 0.015);
    if (trackList) trackList.push(osc);
  }

  if (type === 'tech_blip') {
    // Blip digital pendek: naik cepat lalu turun, plus klik halus.
    tone(t, 0.055, 1320, 1860, 0.32, 'sine', true);
    tone(t + 0.006, 0.03, 2640, 3100, 0.14, 'triangle', true);
    noise(t, 0.012, 'bandpass', 4200, 3200, 2.4, 0.22, false, false);
  } else if (type === 'glass_tick') {
    // Ketukan kaca: dua frekuensi tinggi berdesakan dengan decay pendek.
    tone(t, 0.09, 3850, 3700, 0.26, 'sine', true);
    tone(t + 0.004, 0.055, 6100, 5850, 0.15, 'sine', true);
    noise(t, 0.016, 'highpass', 5200, 4600, 1.4, 0.2, false, false);
  } else if (type === 'thin_swipe') {
    // Swipe tipis: sapuan noise sempit yang naik cepat.
    noise(t, 0.095, 'bandpass', 1700, 5200, 1.6, 0.34, true, false);
    noise(t + 0.01, 0.05, 'highpass', 4600, 3600, 1.2, 0.12, false, false);
  } else if (type === 'soft_confirm') {
    // Konfirmasi lembut: tap rendah + dengung noise pendek yang lembut.
    tone(t, 0.085, 720, 560, 0.22, 'sine', true);
    noise(t, 0.13, 'bandpass', 1100, 1900, 1.1, 0.2, true, true);
  } else if (type === 'sub_boom') {
    // Sub-boom pendek tanpa nada musik panjang.
    tone(t, 0.5, 78, 34, 0.62, 'sine', true);
    noise(t, 0.42, 'lowpass', 190, 90, 1.0, 0.42, true, false);
  } else if (type === 'riser_swell') {
    // Riser noise panjang dengan gain naik.
    noise(t, 0.7, 'bandpass', 320, 3600, 1.2, 0.42, true, true);
    noise(t + 0.05, 0.55, 'highpass', 1400, 5200, 1.0, 0.16, false, true);
    tone(t, 0.45, 110, 190, 0.16, 'sine', true);
  } else if (type === 'reverse_swell') {
    // Reverse swell: noise naik lalu terpotong tajam.
    noise(t, 0.46, 'bandpass', 520, 2800, 1.1, 0.44, true, true);
    noise(t, 0.14, 'highpass', 3200, 4200, 1.0, 0.14, false, true);
  } else if (type === 'cta_impact') {
    // Impact stempel CTA: sub berat + transient atas.
    tone(t, 0.75, 62, 28, 0.7, 'sine', true);
    noise(t, 0.55, 'lowpass', 260, 80, 1.0, 0.56, true, false);
    noise(t, 0.03, 'bandpass', 2100, 1100, 1.5, 0.34, false, false);
    tone(t + 0.005, 0.12, 180, 75, 0.28, 'triangle', true);
  } else if (type === 'elegan_wood') {
    // Ketukan kayu lembut berlapis kain: body rendah + gesekan kain pelan.
    tone(t, 0.12, 190, 96, 0.36, 'sine', true);
    noise(t, 0.075, 'lowpass', 620, 240, 1.1, 0.3, true, false);
    noise(t + 0.005, 0.06, 'bandpass', 1400, 950, 1.3, 0.12, false, false);
  } else if (type === 'elegan_cloth') {
    // Gesekan kertas/kain halus.
    noise(t, 0.22, 'bandpass', 900, 1900, 1.2, 0.28, true, false);
    noise(t + 0.03, 0.16, 'lowpass', 1800, 1200, 1.0, 0.12, false, false);
  } else if (type === 'elegan_air') {
    // Hembusan udara pelan dengan low-pass.
    noise(t, 0.32, 'lowpass', 620, 260, 1.0, 0.3, true, true);
  } else if (type === 'elegan_lock') {
    // Satu ketukan lock redam untuk CTA.
    tone(t, 0.16, 138, 62, 0.44, 'sine', true);
    noise(t, 0.11, 'lowpass', 320, 140, 1.0, 0.34, true, false);
    noise(t, 0.022, 'bandpass', 950, 700, 1.6, 0.18, false, false);
  } else {
    return false;
  }
  return true;
}
