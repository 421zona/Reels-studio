// Utilitas verifikasi bit audio MP4: konversi buffer, AAC ASC, dan ADTS.
// Murni terhadap argumen; dipakai ekspor MP4 & pemeriksaan hasil.
import {getMpeg4SampleRateIndex} from '../lib/audio-config.js';

export function toUint8ArraySafe(bufOrView) {
  if (!bufOrView) return null;
  if (bufOrView instanceof Uint8Array) return bufOrView;
  if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView && ArrayBuffer.isView(bufOrView)) {
    return new Uint8Array(bufOrView.buffer, bufOrView.byteOffset, bufOrView.byteLength);
  }
  if (typeof ArrayBuffer !== 'undefined' && bufOrView instanceof ArrayBuffer) {
    return new Uint8Array(bufOrView);
  }
  return null;
}

export function isValidStereoAacAsc(desc, expectedSampleRate) {
  var bytes = toUint8ArraySafe(desc);
  if (!bytes || bytes.byteLength < 2 || bytes.byteLength > 8) return false;
  var objType = (bytes[0] >>> 3) & 0x1F;
  var freqIdx = ((bytes[0] & 0x07) << 1) | ((bytes[1] >>> 7) & 0x01);
  var chanCfg = (bytes[1] >>> 3) & 0x0F;
  var expectedFreqIdx = getMpeg4SampleRateIndex(expectedSampleRate || 48000);
  return objType === 2 && freqIdx === expectedFreqIdx && chanCfg === 2;
}

export function stripAdtsHeaderIfPresent(bytes) {
  if (!bytes || bytes.byteLength <= 7) return bytes;
  // ADTS syncword 0xFFF (12 bits): byte0 === 0xFF and top nibble of byte1 === 0xF0
  if (bytes[0] === 0xFF && (bytes[1] & 0xF0) === 0xF0) {
    var protectionAbsent = bytes[1] & 0x01;
    var headerLen = protectionAbsent ? 7 : 9;
    if (bytes.byteLength > headerLen) {
      return bytes.subarray(headerLen);
    }
  }
  return bytes;
}

// Verify finalized MP4 binary contains a valid stereo (2-channel) mp4a + esds AudioSpecificConfig
export function verifyMp4HasValidStereoAudio(arrayBuffer) {
  var bytes = toUint8ArraySafe(arrayBuffer);
  if (!bytes || bytes.byteLength < 64) return false;
  for (var i = 0; i < bytes.byteLength - 36; i++) {
    // Find 'mp4a' sample entry box (0x6D 0x70 0x34 0x61)
    if (bytes[i] === 0x6D && bytes[i + 1] === 0x70 && bytes[i + 2] === 0x34 && bytes[i + 3] === 0x61) {
      // Inside AudioSampleEntry: +20..21 is channelcount (u16 big-endian)
      var channels = (bytes[i + 20] << 8) | bytes[i + 21];
      if (channels !== 2) return false;
      // Scan ahead inside this sample entry for 'esds' (0x65 0x73 0x64 0x73)
      var limit = Math.min(bytes.byteLength - 10, i + 120);
      for (var j = i + 28; j < limit; j++) {
        if (bytes[j] === 0x65 && bytes[j + 1] === 0x73 && bytes[j + 2] === 0x64 && bytes[j + 3] === 0x73) {
          // Locate TAG(5) DecoderSpecificInfo marker (0x05 0x80 0x80 0x80 <len> <b0> <b1>)
          var esdsLimit = Math.min(bytes.byteLength - 7, j + 80);
          for (var k = j + 8; k < esdsLimit; k++) {
            if (bytes[k] === 0x05 && bytes[k + 1] === 0x80 && bytes[k + 2] === 0x80 && bytes[k + 3] === 0x80) {
              var ascLen = bytes[k + 4];
              if (ascLen >= 2) {
                var b0 = bytes[k + 5];
                var b1 = bytes[k + 6];
                var objType = (b0 >>> 3) & 0x1F;
                var chanCfg = (b1 >>> 3) & 0x0F;
                return objType === 2 && chanCfg === 2;
              }
            }
          }
        }
      }
      return true;
    }
  }
  return false;
}

