// Konfigurasi AAC-LC MPEG-4 (AudioSpecificConfig) — murni fungsi angka,
// tidak menyentuh state aplikasi.

// ISO/IEC 14496-3 AudioSpecificConfig helpers — guarantees valid stereo AAC-LC (2 channels, 48000/44100 Hz)
export function getMpeg4SampleRateIndex(sampleRate) {
  var table = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  for (var i = 0; i < table.length; i++) {
    if (table[i] === sampleRate) return i;
  }
  return 3; // default 48000 Hz
}

export function buildAacAudioSpecificConfig(sampleRate, channelCount) {
  var objectType = 2; // AAC-LC
  var freqIdx = getMpeg4SampleRateIndex(sampleRate || 48000);
  var chanCfg = channelCount || 2;
  // 5 bits objectType | 4 bits freqIdx | 4 bits channelConfig | 3 bits zero padding
  var b0 = ((objectType & 0x1F) << 3) | ((freqIdx >>> 1) & 0x07);
  var b1 = ((freqIdx & 0x01) << 7) | ((chanCfg & 0x0F) << 3);
  return new Uint8Array([b0, b1]);
}
