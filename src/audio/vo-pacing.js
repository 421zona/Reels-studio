// Auto-pacing durasi slide berdasarkan jumlah kata + durasi rekaman per slide.
// Semua fungsi murni: hanya menerima teks/angka dan mengembalikan angka (ms).
// Dipakai studio.js untuk timeline tanpa VO dan untuk mengunci durasi slide
// setelah rekaman voice note selesai (durasi klip + 0,3 dtk).

var MIN_SLIDE_MS = 2500;
var CLIP_TAIL_MS = 300;
var MIN_TOTAL_MS = 8000;
var MAX_TOTAL_MS = 120000;

// Jumlah kata = token yang dipisah spasi (tanda baca menempel di kata).
export function countWords(text) {
  var raw = String(text == null ? '' : text).trim();
  if (!raw) return 0;
  var parts = raw.split(/\s+/);
  var n = 0;
  for (var i = 0; i < parts.length; i++) {
    if (parts[i]) n += 1;
  }
  return n;
}

// durasi = max(2,5 dtk; jumlahKata / 2,6 dtk), dibulatkan 0,1 dtk.
export function autoPacingMs(text) {
  var words = countWords(text);
  var seconds = Math.max(2.5, Number((words / 2.6).toFixed(1)));
  return Math.round(seconds * 1000);
}

// Slide yang sudah punya rekaman dikunci ke durasi audio + 0,3 dtk.
export function slideTargetMs(text, clipDurationSec) {
  var sec = Number(clipDurationSec);
  if (isFinite(sec) && sec > 0) {
    return Math.round((sec + CLIP_TAIL_MS / 1000) * 1000);
  }
  return autoPacingMs(text);
}

function scaleTargets(targetsMs, scale) {
  var out = [];
  for (var i = 0; i < targetsMs.length; i++) {
    out.push(Math.max(400, Math.round(targetsMs[i] * scale)));
  }
  return out;
}

function boundariesFrom(list, totalMs) {
  var out = [0];
  var acc = 0;
  for (var i = 0; i < list.length; i++) {
    acc += list[i];
    out.push(Math.min(totalMs, acc));
  }
  out[out.length - 1] = totalMs;
  return out;
}

// Susun batas adegan [0 .. startN-1, total] dari target per slide.
// overrideMs > 0 menskalakan seluruh target proporsional ke total itu.
export function buildPacingBoundaries(targetsMs, options) {
  var opts = options || {};
  var minTotal = typeof opts.minTotalMs === 'number' ? opts.minTotalMs : MIN_TOTAL_MS;
  var maxTotal = typeof opts.maxTotalMs === 'number' ? opts.maxTotalMs : MAX_TOTAL_MS;
  var list = [];
  var sum = 0;
  for (var i = 0; i < (targetsMs || []).length; i++) {
    var v = Number(targetsMs[i]);
    if (!isFinite(v) || v < 0) v = MIN_SLIDE_MS;
    list.push(Math.round(v));
    sum += Math.round(v);
  }
  if (!list.length) {
    return {boundaries: [0, minTotal], totalMs: minTotal, scaled: false};
  }
  var overrideMs = Number(opts.overrideMs) || 0;
  var scaled = false;
  if (overrideMs > 0) {
    var clampedOverride = Math.max(minTotal, Math.min(maxTotal, Math.round(overrideMs)));
    list = scaleTargets(list, clampedOverride / sum);
    sum = 0;
    for (var k = 0; k < list.length; k++) sum += list[k];
    scaled = true;
  }
  var total = Math.max(minTotal, Math.min(maxTotal, sum));
  if (total !== sum) {
    list = scaleTargets(list, total / sum);
    scaled = true;
  }
  return {boundaries: boundariesFrom(list, total), totalMs: total, scaled: scaled};
}

export {MIN_SLIDE_MS, CLIP_TAIL_MS, MIN_TOTAL_MS, MAX_TOTAL_MS};
