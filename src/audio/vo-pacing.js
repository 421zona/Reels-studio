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

function totalOf(list) {
  var s = 0;
  for (var i = 0; i < list.length; i++) s += list[i];
  return s;
}

// Kecilkan ruang di atas minimum (minima = klip VO tidak boleh terpotong)
// secara proporsional supaya total mendekati targetTotal.
function fitTotal(list, minima, targetTotal) {
  var sum = totalOf(list);
  if (sum <= targetTotal) return sum;
  var excess = sum - targetTotal;
  var capacity = 0;
  var i;
  for (i = 0; i < list.length; i++) capacity += Math.max(0, list[i] - minima[i]);
  if (capacity <= 0) return sum;
  var take = Math.min(excess, capacity);
  for (i = 0; i < list.length; i++) {
    var room = Math.max(0, list[i] - minima[i]);
    if (room <= 0) continue;
    list[i] -= Math.floor((room * take) / capacity);
    if (list[i] < minima[i]) list[i] = minima[i];
  }
  // Sisa pembulatan: ambil dari slide dengan ruang terbesar.
  var guard = 0;
  sum = totalOf(list);
  while (sum > targetTotal) {
    var best = -1;
    for (i = 0; i < list.length; i++) {
      if (list[i] - minima[i] > 0 && (best < 0 || list[i] > list[best])) best = i;
    }
    if (best < 0) break;
    list[best] -= 1;
    sum -= 1;
    guard += 1;
    if (guard > 2000) break;
  }
  return sum;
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
// overrideMs > 0 menskalakan seluruh target proporsional ke total itu, tetapi
// slide yang punya klip VO tidak pernah turun di bawah minTargetsMs-nya
// (durasi klip + 300 ms) supaya suara antarslide tidak saling menumpuk.
export function buildPacingBoundaries(targetsMs, options) {
  var opts = options || {};
  var minTotal = typeof opts.minTotalMs === 'number' ? opts.minTotalMs : MIN_TOTAL_MS;
  var maxTotal = typeof opts.maxTotalMs === 'number' ? opts.maxTotalMs : MAX_TOTAL_MS;
  var src = targetsMs || [];
  var srcMin = Array.isArray(opts.minTargetsMs) ? opts.minTargetsMs : [];
  var list = [];
  var minima = [];
  var sum = 0;
  for (var i = 0; i < src.length; i++) {
    var v = Number(src[i]);
    if (!isFinite(v) || v < 0) v = MIN_SLIDE_MS;
    list.push(Math.round(v));
    sum += Math.round(v);
    var m = Number(srcMin[i]);
    minima.push(isFinite(m) && m > 0 ? Math.round(m) : 0);
  }
  if (!list.length) {
    return {boundaries: [0, minTotal], totalMs: minTotal, scaled: false};
  }

  var scaled = false;
  var overrideMs = Number(opts.overrideMs) || 0;
  var want = overrideMs > 0 ? Math.max(minTotal, Math.min(maxTotal, Math.round(overrideMs))) : 0;
  if (want > 0) {
    list = scaleTargets(list, want / sum);
    sum = totalOf(list);
    scaled = true;
  }

  // (1) Batas minimum mutlak: slide berklip VO = durasi klip + 300 ms.
  for (var a = 0; a < list.length; a++) {
    if (minima[a] > list[a]) {
      list[a] = minima[a];
      scaled = true;
    }
  }
  sum = totalOf(list);

  // (2) Coba tetap mendekati total yang diminta dengan memotong slide tanpa klip.
  if (want > 0) sum = fitTotal(list, minima, want);

  // (3) Batas umum 8..120 dtk. Batas atas hanya bisa dipaksa turun sampai minima.
  if (sum > maxTotal) {
    sum = fitTotal(list, minima, maxTotal);
  } else if (sum < minTotal) {
    list = scaleTargets(list, minTotal / sum);
    for (var b = 0; b < list.length; b++) {
      if (minima[b] > list[b]) list[b] = minima[b];
    }
    sum = totalOf(list);
    // Pembulatan ke bawah bisa menyisakan beberapa milidetik di bawah 8 dtk.
    if (sum < minTotal) sum = minTotal;
  }
  return {boundaries: boundariesFrom(list, sum), totalMs: sum, scaled: scaled};
}

export {MIN_SLIDE_MS, CLIP_TAIL_MS, MIN_TOTAL_MS, MAX_TOTAL_MS};
