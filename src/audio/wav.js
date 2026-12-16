// Encode AudioBuffer ke WAV PCM16 base64 untuk diagnosis ekspor (?debug=frame).
export function audioBufferToWavBase64(buffer) {
  if (!buffer) return null;
  var sr = buffer.sampleRate;
  var n = buffer.length;
  var L = buffer.getChannelData(0);
  var R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
  var bytes = new Uint8Array(44 + n * 4);
  var dv = new DataView(bytes.buffer);
  function wstr(off, str) {
    for (var i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i));
  }
  wstr(0, 'RIFF');
  dv.setUint32(4, 36 + n * 4, true);
  wstr(8, 'WAVE');
  wstr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 2, true);
  dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * 4, true);
  dv.setUint16(32, 4, true);
  dv.setUint16(34, 16, true);
  wstr(36, 'data');
  dv.setUint32(40, n * 4, true);
  for (var i = 0; i < n; i++) {
    var l = Math.max(-1, Math.min(1, L[i]));
    var r = Math.max(-1, Math.min(1, R[i]));
    dv.setInt16(44 + i * 4, l < 0 ? l * 32768 : l * 32767, true);
    dv.setInt16(46 + i * 4, r < 0 ? r * 32768 : r * 32767, true);
  }
  var out = '';
  for (var o = 0; o < bytes.length; o += 0x8000) {
    out += String.fromCharCode.apply(null, bytes.subarray(o, o + 0x8000));
  }
  return btoa(out);
}
