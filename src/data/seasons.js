// Musim tema: libur sekolah, Ramadhan, Lebaran. Tanggal Hijriah dihitung
// browser (kalender Umm al-Qura), jadi tidak perlu diperbarui tiap tahun.
// Bisa berbeda 1-2 hari dari penetapan resmi; di sini hanya untuk memilih
// tema yang ditampilkan, bukan penentu ibadah.
var GROUPS = ['libur', 'ramadhan', 'lebaran'];

export function hijri(date) {
  try {
    var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', day: 'numeric' });
    if (f.resolvedOptions().calendar.indexOf('islamic') !== 0) return null;
    var out = {};
    f.formatToParts(date).forEach(function (p) { out[p.type] = parseInt(p.value, 10); });
    return out.month >= 1 && out.day >= 1 ? out : null;
  } catch (_) {
    return null;
  }
}

// Musim yang layak tampil, yang paling mendesak di depan. Kreator menyiapkan
// konten lebih awal, jadi Ramadhan dan Lebaran mulai muncul sejak Rajab.
export function activeSeasons(date) {
  var out = [];
  var md = (date.getMonth() + 1) * 100 + date.getDate();
  if (md >= 1214 || md <= 110 || (md >= 614 && md <= 719)) out.push('libur');
  var h = hijri(date);
  if (!h) return out.concat('ramadhan', 'lebaran');
  if (h.month === 9 && h.day >= 15) out.unshift('lebaran', 'ramadhan');
  else if (h.month === 9) out.unshift('ramadhan', 'lebaran');
  else if (h.month === 7 || h.month === 8) out.push('ramadhan', 'lebaran');
  else if (h.month === 10 && h.day <= 14) out.unshift('lebaran');
  return out;
}

// Tema persiapan (until) berhenti tampil begitu harinya tiba: persiapan
// Ramadhan saat sudah Ramadhan, zakat fitrah dan mudik saat sudah Syawal.
export function isPast(theme, date) {
  var h = theme.until ? hijri(date) : null;
  return !!h && (h.month === 10 || (h.month === 9 && theme.until === 'ramadhan'));
}

export function isSeasonal(theme) {
  return GROUPS.indexOf(theme.group) !== -1;
}

function shuffle(list, rnd) {
  var a = list.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a;
}

// Urutan tampil: selang-seling tema musim dan tema harian sampai tema musim
// habis. Tema di luar musimnya tidak ikut (tetap bisa dipilih dari daftar).
// Hasil: indeks bank, masing-masing paling banyak sekali.
export function seasonalOrder(bank, date, rnd) {
  var active = activeSeasons(date);
  var daily = [];
  var season = [];
  bank.forEach(function (th, i) {
    if (!isSeasonal(th)) daily.push(i);
    else if (active.indexOf(th.group) !== -1 && !isPast(th, date)) season.push([i, active.indexOf(th.group) * 0.45 + rnd()]);
  });
  daily = shuffle(daily, rnd);
  season.sort(function (a, b) { return a[1] - b[1]; });
  var out = [];
  while (daily.length || season.length) {
    if (season.length) out.push(season.shift()[0]);
    if (daily.length) out.push(daily.shift());
  }
  return out;
}
