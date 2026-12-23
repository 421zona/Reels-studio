// Karakter suara untuk rekaman narasi: tinggi suara digeser tanpa mengubah
// durasi. Semua dihitung di perangkat, tidak ada suara yang dikirim keluar.
export var VO_MASKS = { asli: 1, dalam: 0.84, cerah: 1.17, samar: 0.7 };

// Regangkan durasi sebesar rate tanpa mengubah nada (WSOLA).
function stretch(x, sr, rate) {
  var n = 2 * Math.round(sr * 0.02);
  var half = n / 2;
  var seek = Math.round(sr * 0.009);
  var outLen = Math.round(x.length * rate);
  var out = new Float32Array(outLen + n);
  var win = new Float32Array(n);
  for (var w = 0; w < n; w++) win[w] = 0.5 - 0.5 * Math.cos((2 * Math.PI * w) / n);
  var prev = 0;
  for (var pos = 0, k = 0; pos < outLen; pos += half, k++) {
    var want = Math.round(pos / rate);
    var from = want;
    if (k) {
      // Cari potongan yang paling menyambung dengan potongan sebelumnya.
      var target = prev + half;
      var best = -Infinity;
      for (var c = Math.max(0, want - seek); c <= want + seek; c += 3) {
        var dot = 0;
        var pow = 1e-6;
        for (var i = 0; i < half; i += 5) {
          var a = x[c + i] || 0;
          dot += a * (x[target + i] || 0);
          pow += a * a;
        }
        var score = dot / Math.sqrt(pow);
        if (score > best) {
          best = score;
          from = c;
        }
      }
    }
    for (var j = 0; j < n; j++) out[pos + j] += (x[from + j] || 0) * (k || j >= half ? win[j] : 1);
    prev = from;
  }
  return out;
}

export function maskSamples(x, sr, ratio) {
  if (!(ratio > 0) || Math.abs(ratio - 1) < 0.01 || x.length < sr * 0.1) return Float32Array.from(x);
  var long = stretch(x, sr, ratio);
  var out = new Float32Array(x.length);
  for (var i = 0; i < out.length; i++) {
    var at = i * ratio;
    var lo = Math.floor(at);
    var a = long[lo] || 0;
    out[i] = Math.max(-1, Math.min(1, a + ((long[lo + 1] || 0) - a) * (at - lo)));
  }
  return out;
}

export function maskBuffer(buffer, id) {
  var ratio = VO_MASKS[id] || 1;
  if (ratio === 1 || !buffer) return buffer;
  // Rekaman mikrofon cukup satu kanal; kanal lain disamakan.
  var data = maskSamples(buffer.getChannelData(0), buffer.sampleRate, ratio);
  var out = new AudioBuffer({ length: buffer.length, numberOfChannels: buffer.numberOfChannels, sampleRate: buffer.sampleRate });
  for (var c = 0; c < buffer.numberOfChannels; c++) out.copyToChannel(data, c);
  return out;
}
