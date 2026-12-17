// Sinkronisasi durasi adegan dengan suara narasi (VO).
// Semua fungsi murni: hanya membaca AudioBuffer-like dan mengembalikan angka.
// Dipakai oleh studio.js (impor VO, koreksi manual, pratinjau) dan
// export/audio-mix.js (ducking Sound Kit), supaya kedua jalur memakai
// ambang dan kurva yang sama persis.

var DEFAULT_FRAME_MS = 20;
var MIN_GAP_MS = 250;
var TAIL_MS = 600;
var MIN_TOTAL_MS = 8000;
var MAX_TOTAL_MS = 120000;
var DUCK_DB = -8;
var DUCK_ATTACK_MS = 60;
var DUCK_RELEASE_MS = 250;

function clampNumber(value, min, max) {
  if (!isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function durationMsOf(audioBuffer) {
  if (!audioBuffer) return 0;
  if (typeof audioBuffer.duration === 'number' && isFinite(audioBuffer.duration)) {
    return audioBuffer.duration * 1000;
  }
  var sr = audioBuffer.sampleRate || 48000;
  var len = typeof audioBuffer.length === 'number' ? audioBuffer.length : 0;
  return (len / sr) * 1000;
}

// RMS per frame (20 ms) dari gabungan semua kanal.
export function computeFrameRms(audioBuffer, frameMs) {
  var stepMs = frameMs || DEFAULT_FRAME_MS;
  var sr = (audioBuffer && audioBuffer.sampleRate) || 48000;
  var totalMs = durationMsOf(audioBuffer);
  var frameCount = Math.max(0, Math.floor(totalMs / stepMs));
  var out = new Float32Array(frameCount);
  if (!audioBuffer || !frameCount) return out;
  var channels = Math.max(1, audioBuffer.numberOfChannels || 1);
  var chans = [];
  for (var c = 0; c < channels; c++) {
    chans.push(audioBuffer.getChannelData(c));
  }
  var step = Math.max(1, Math.round((sr * stepMs) / 1000));
  for (var f = 0; f < frameCount; f++) {
    var from = f * step;
    var to = Math.min(from + step, chans[0].length);
    var sum = 0;
    var count = 0;
    for (var i = from; i < to; i++) {
      for (var cc = 0; cc < chans.length; cc++) {
        var v = chans[cc][i] || 0;
        sum += v * v;
      }
      count += chans.length;
    }
    out[f] = count ? Math.sqrt(sum / count) : 0;
  }
  return out;
}

function percentile(values, p) {
  if (!values || !values.length) return 0;
  var sorted = Array.prototype.slice.call(values).sort(function (a, b) {
    return a - b;
  });
  var rank = clampNumber(p, 0, 100) / 100 * (sorted.length - 1);
  var lo = Math.floor(rank);
  var hi = Math.ceil(rank);
  if (lo === hi) return sorted[lo];
  var frac = rank - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
}

// Ambang hening adaptif: persentil 20 + margin dari sebaran sinyal.
// Sinyal yang nyaris datar (tanpa dinamika) memakai ambang relatif supaya
// narasi tanpa jeda tetap terdeteksi sebagai suara, bukan hening.
export function computeSilenceThreshold(rmsFrames) {
  // Persentil 10 lebih aman daripada 20: narasi dengan jeda pendek bisa
  // punya hening < 20% durasi, sehingga p20 sudah jatuh di dalam suara.
  var floor = percentile(rmsFrames, 10);
  var p90 = percentile(rmsFrames, 90);
  var spread = p90 - floor;
  if (spread > 0.02) {
    return floor + 0.12 * spread;
  }
  return Math.max(p90 * 0.5, 0.004);
}

function findGaps(rmsFrames, threshold, frameMs) {
  var first = -1;
  var last = -1;
  for (var i = 0; i < rmsFrames.length; i++) {
    if (rmsFrames[i] > threshold) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1) return {first: -1, last: -1, gaps: []};
  var gaps = [];
  var runStart = -1;
  for (var f = first; f <= last; f++) {
    var silent = rmsFrames[f] <= threshold;
    if (silent && runStart === -1) {
      runStart = f;
    } else if (!silent && runStart !== -1) {
      var startMs = runStart * frameMs;
      var endMs = f * frameMs;
      if (endMs - startMs >= MIN_GAP_MS) {
        gaps.push({startMs: startMs, endMs: endMs, lengthMs: endMs - startMs});
      }
      runStart = -1;
    }
  }
  return {first: first, last: last, gaps: gaps};
}

// Cari jeda antar-bagian narasi. Kembalikan startsMs (tepat di awal suara
// tiap adegan) hanya bila jumlah jeda yang bisa dipakai == sceneCount - 1.
export function detectSceneBreaks(audioBuffer, sceneCount, options) {
  var n = Math.max(1, Math.round(Number(sceneCount) || 6));
  var frameMs = (options && options.frameMs) || DEFAULT_FRAME_MS;
  var rmsFrames = computeFrameRms(audioBuffer, frameMs);
  var threshold = computeSilenceThreshold(rmsFrames);
  var durationMs = Math.round(durationMsOf(audioBuffer));
  var result = {
    sceneCount: n,
    durationMs: durationMs,
    threshold: Math.round(threshold * 100000) / 100000,
    usedSilence: false,
    startsMs: null,
    gaps: []
  };
  if (!rmsFrames.length) return result;
  var found = findGaps(rmsFrames, threshold, frameMs);
  result.gaps = found.gaps;
  if (found.gaps.length < n - 1) return result;

  var longest = found.gaps.slice().sort(function (a, b) {
    return b.lengthMs - a.lengthMs || a.startMs - b.startMs;
  }).slice(0, n - 1);
  longest.sort(function (a, b) {
    return a.startMs - b.startMs;
  });
  var starts = [0];
  for (var g = 0; g < longest.length; g++) {
    starts.push(Math.round(longest[g].endMs));
  }
  result.usedSilence = true;
  result.startsMs = starts;
  return result;
}

// Pembagian otomatis proporsional panjang teks tiap adegan.
export function proportionalStarts(weights, durationMs) {
  var w = [];
  var total = 0;
  for (var i = 0; i < (weights || []).length; i++) {
    var v = Number(weights[i]);
    if (!isFinite(v) || v < 0) v = 0;
    w.push(v);
    total += v;
  }
  if (!w.length) return [0];
  var dur = Math.max(0, Number(durationMs) || 0);
  var starts = [];
  var acc = 0;
  for (var s = 0; s < w.length; s++) {
    if (s === 0) {
      starts.push(0);
      continue;
    }
    acc += w[s - 1];
    var ratio = total > 0 ? acc / total : s / w.length;
    starts.push(Math.round(dur * ratio));
  }
  return starts;
}

// Susun batas penuh [start0 .. startN-1, total] dengan ekor 0,6 dtk dan
// batas aman 8-120 dtk. Mengembalikan null bila durasi VO melampaui batas.
export function buildVoBoundaries(startsMs, voEndMs, options) {
  var opts = options || {};
  var tailMs = typeof opts.tailMs === 'number' ? opts.tailMs : TAIL_MS;
  var minTotal = typeof opts.minTotalMs === 'number' ? opts.minTotalMs : MIN_TOTAL_MS;
  var maxTotal = typeof opts.maxTotalMs === 'number' ? opts.maxTotalMs : MAX_TOTAL_MS;
  var voEnd = Math.round(Number(voEndMs) || 0);
  var rawTotal = voEnd + tailMs;
  if (rawTotal > maxTotal) return null;
  var total = Math.max(minTotal, rawTotal);
  var out = [];
  for (var i = 0; i < (startsMs || []).length; i++) {
    out.push(Math.max(0, Math.round(Number(startsMs[i]) || 0)));
  }
  out.push(total);
  return out;
}

// Kurva ducking Sound Kit: 1 = tanpa duck, 10^(DUCK_DB/20) saat VO bersuara.
// Attack dan release dihaluskan per frame 20 ms, jadi pratinjau dan ekspor
// memakai angka yang identik.
export function buildDuckingEnvelope(audioBuffer, options) {
  var opts = options || {};
  var frameMs = opts.frameMs || DEFAULT_FRAME_MS;
  var duckDb = typeof opts.duckDb === 'number' ? opts.duckDb : DUCK_DB;
  var attackMs = typeof opts.attackMs === 'number' ? opts.attackMs : DUCK_ATTACK_MS;
  var releaseMs = typeof opts.releaseMs === 'number' ? opts.releaseMs : DUCK_RELEASE_MS;
  var rmsFrames = computeFrameRms(audioBuffer, frameMs);
  var threshold = computeSilenceThreshold(rmsFrames);
  var duckLinear = Math.pow(10, duckDb / 20);
  var depth = 1 - duckLinear;
  var attackStep = depth * (frameMs / Math.max(frameMs, attackMs));
  var releaseStep = depth * (frameMs / Math.max(frameMs, releaseMs));
  var values = new Float32Array(rmsFrames.length);
  var g = 1;
  for (var i = 0; i < rmsFrames.length; i++) {
    var active = rmsFrames[i] > threshold;
    if (active) {
      g = Math.max(duckLinear, g - attackStep);
    } else {
      g = Math.min(1, g + releaseStep);
    }
    values[i] = g;
  }
  return {frameMs: frameMs, values: values, threshold: threshold, duckLinear: duckLinear, releaseMs: releaseMs};
}

// Jadwalkan kurva ducking ke AudioParam. Dipakai pratinjau (AudioContext)
// dan ekspor (OfflineAudioContext) dengan urutan event yang sama persis.
export function scheduleDuckEnvelope(gainParam, envelope, startTimeSec, offsetSec, endOffsetSec) {
  if (!gainParam || !envelope || !envelope.values || !envelope.values.length) return false;
  var values = envelope.values;
  var frameSec = (envelope.frameMs || DEFAULT_FRAME_MS) / 1000;
  var startOffset = Math.max(0, Number(offsetSec) || 0);
  var endOffset = typeof endOffsetSec === 'number' && isFinite(endOffsetSec)
    ? endOffsetSec
    : values.length * frameSec;
  var startIdx = Math.min(values.length - 1, Math.max(0, Math.floor(startOffset / frameSec)));
  var endIdx = Math.min(values.length, Math.max(startIdx + 1, Math.floor(endOffset / frameSec)));
  var t = Math.max(0, Number(startTimeSec) || 0);
  try {
    gainParam.cancelScheduledValues(t);
    gainParam.setValueAtTime(values[startIdx], t);
    for (var k = startIdx + 1; k < endIdx; k++) {
      gainParam.linearRampToValueAtTime(values[k], t + (k - startIdx) * frameSec);
    }
    var endT = t + (endIdx - startIdx) * frameSec;
    gainParam.linearRampToValueAtTime(1, endT + (envelope.releaseMs || DUCK_RELEASE_MS) / 1000);
  } catch (_) {
    return false;
  }
  return true;
}

export {
  DEFAULT_FRAME_MS,
  MIN_GAP_MS,
  TAIL_MS,
  MIN_TOTAL_MS,
  MAX_TOTAL_MS,
  DUCK_DB,
  DUCK_ATTACK_MS,
  DUCK_RELEASE_MS,
  percentile
};
