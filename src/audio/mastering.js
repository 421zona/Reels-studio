// Mastering ringan untuk ekspor audio: kompresor bus + normalisasi puncak.
// Dipakai semua kit supaya hasil ekspor tidak terlalu pelan dan puncaknya
// konsisten di sekitar -1 dB tanpa clipping.

// profile 'dynamic' (gambar naskah): ambang tinggi, jadi latar tetap di belakang
// dan transien tetap menonjol. Tanpa profile: perilaku lama.
export function attachMasterBus(offline, profile) {
  var dynamic = profile === 'dynamic';
  var input = offline.createGain();
  input.gain.value = 1;
  if (typeof offline.createDynamicsCompressor === 'function') {
    var comp = offline.createDynamicsCompressor();
    // Kompresor ringan: hanya meredam puncak supaya rata-rata naik saat
    // dinormalisasi, tanpa mengubah karakter foley secara drastis.
    comp.threshold.value = dynamic ? -18 : -43;
    comp.knee.value = 15;
    comp.ratio.value = dynamic ? 3 : 4.8;
    comp.attack.value = 0.003;
    comp.release.value = 0.22;
    input.connect(comp);
    comp.connect(offline.destination);
  } else {
    input.connect(offline.destination);
  }
  return input;
}

export function normalizeBufferPeak(buffer, targetDb) {
  if (!buffer) return buffer;
  var target = typeof targetDb === 'number' ? targetDb : -1;
  var targetLin = Math.pow(10, target / 20);
  var channels = buffer.numberOfChannels || 1;
  var peak = 0;
  var ch;
  var i;
  for (ch = 0; ch < channels; ch++) {
    var data = buffer.getChannelData(ch);
    for (i = 0; i < data.length; i++) {
      var v = data[i] < 0 ? -data[i] : data[i];
      if (v > peak) peak = v;
    }
  }
  if (peak < 0.00001) return buffer;
  var gain = targetLin / peak;
  for (ch = 0; ch < channels; ch++) {
    var d = buffer.getChannelData(ch);
    for (i = 0; i < d.length; i++) {
      var s = d[i] * gain;
      if (s > 1) s = 1;
      else if (s < -1) s = -1;
      d[i] = s;
    }
  }
  return buffer;
}
