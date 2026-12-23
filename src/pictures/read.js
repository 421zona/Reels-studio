// Pembaca naskah: teks adegan → rencana gambar {recipe, place, dirty, count}.
// Murni dan tanpa jaringan: aturan kata kunci dua bahasa, bisa diuji di Node.

// Tiap aturan: [resep, bobot, pola]. Bobot tinggi = kata kerja/benda spesifik,
// bobot rendah = petunjuk umum. Aturan dengan bobot terbesar menang.
var RULES = [
  ['timer', 9, /\b(pasang|setel|atur|nyalakan|set|start)\b.*\b(timer|alarm)\b|\btimer\b/],
  ['vegwash', 9, /\b(cuci|bilas|tiriskan|lap|keringkan|wash|rinse|drain|pat|dry)\b.*\b(sayur\w*|buah|veggies|vegetables?|greens|produce)\b/],
  ['box', 9, /\b(wadah|toples|kotak|container|containers|airtight)\b(?!\s*(mainan|toy))(?=.*\b(kering|rapat|label|berlabel|tanggal|tisu|kedap|dated?|towel|airtight|dry|label)\b)|\b(kering|tutup rapat|dated|airtight|seal|dry storage|line)\b.*\b(wadah|toples|kotak|container|containers|tanggal|date|freshness)\b/],
  ['calendar', 8, /\b(jadwal|kalender|schedule|calendar)\b|\b\d+\s+(hari|days?)\b|\b\d+\s+\w+\s+(laundry )?days\b|\blighter days\b/],
  ['sort', 8, /\b(pisahkan|pilah|sortir|kelompokkan|separate|sort)\b.*\b(baju|pakaian|cucian|sprei|clothes|wear|laundry|bedsheets?)\b/],
  ['fold', 8, /\b(lipat|setrika|gosok baju|jemur|fold|iron|ironing)\b/],
  ['wash', 8, /\b(cuci|bilas|gosok|sikat|wash|scrub|rinse)\b.*\b(piring|gelas|panci|wajan|alat makan|dish|dishes|plates?|pans?|cups?)\b/],
  ['wipe', 7, /\b(lap|seka|wipe)\b|\b(bersihkan|clean)\b.*\b(meja|kompor|table|counter|stove)\b/],
  ['sweep', 7, /\b(sapu|menyapu|pel|mengepel|vakum|sedot debu|debu|sweep|mop|vacuum|dust)\b/],
  ['basket', 7, /\b(keranjang|basket)\b|\b(kumpulkan|gather|collect)\b|\bkotak mainan\b|\btoy box\b/],
  ['shelf', 7, /\b(susun|tata|rapikan|line up|arrange|organize)\b.*\b(botol|gelas|cangkir|toples|bumbu|rak|lemari|cups?|bottles?|glasses|jars?|shelf|cabinet)\b|\brak\b|\bshelf\b|\bstok dapur\b|\bpantry staples\b/],
  ['cook', 7, /\b(tumis|goreng|rebus|kukus|panggang|stir-fry|saute|fry|boil|bake)\b/],
  ['cook', 6, /\b(masak cepat|memasak|cook in|cook)\b(?!\?)/],
  ['chop', 7, /\b(potong|iris|cincang|suwir|rajang|chop|slice|dice|shred|food prep)\b|\bprep \d+/],
  ['spice', 7, /\b(bumbu|rempah|sambal|spices?|seasonings?|paste|pastes)\b/],
  ['fridge', 6.5, /\b(kulkas|freezer|fridge|refrigerator)\b/],
  ['lunchbox', 7, /\b(bekal|kotak makan|lunchbox|lunch box|bento)\b|\bkarbo\b|\bcarb\b/],
  ['veg', 10, /\b(layu|wilt\w*)\b/],
  ['veg', 6, /\b(sayur\w*|buah|telur|veggies|vegetables?|greens|produce|eggs?)\b/],
  ['dish', 6, /\b(menu baru|lauk|makanan|sarapan|makan malam|hidangan|sup|leftovers?|meal|dish|breakfast|dinner|soup)\b/],
  ['drink', 7, /\b(minum|minuman|teh|kopi|tea|coffee|drink)\b/],
  ['shop', 6, /\b(belanja|pasar|supermarket|grocer(y|ies)|shopping|shop|market)\b/],
  ['money', 7, /\b(anggaran|uang|tabungan|gaji|amplop|hemat|budget|money|savings?|spending|salary|envelopes?)\b/],
  ['house', 7, /\b(\d+|satu|one|the)\s+(ruangan|ruang|room)\b/],
  ['list', 7, /\b(daftar|checklist|ceklis|catat|tulis|coret|centang|list|write|note|cross off|sketch|check off)\b|\b\d+\s+(menu|ide|hal|poin|tugas|simple|ideas?|things?|tasks?)\b/],
  ['list', 5, /\b(langkah|bagi kerjaan|pecah|steps?|break\b.*\binto)\b/],
  ['timer', 4, /\b\d+[\s-]*(menit|jam|detik|minutes?|hours?|seconds?)\b/],
  ['focus', 5, /\b(satu|one)\s+(sudut|titik|area|corner|spot)\b|\b(fokus|focus)\b/],
  ['door', 5, /\b(tamu|depan rumah|pintu|teras|guests?|front room|visitors?|door|visits)\b(?!\s+room)/],
  ['place', 3, /\b(dapur|kompor|wastafel|kitchen|sink|rumah|ruang|kamar|house|home|room|cucian|laundry|cuci)\b/]
];

var PLACES = [
  ['kitchen', /\b(dapur|kompor|wastafel|piring|kulkas|masak|memasak|bumbu|sayur\w*|lauk|bekal|menu|kitchen|sink|stove|dish(es)?|fridge|cook|lunchbox|veggies|produce|meals?|leftovers?|pantry|spices?|seasonings?)\b/g],
  ['laundry', /\b(cucian|cuci baju|setrika|jemuran|sprei|baju|pakaian|laundry|ironing|clothes|bedsheets?)\b/g],
  ['bedroom', /\b(kamar tidur|kamar|kasur|ranjang|bedroom|bed)\b/g],
  ['living', /\b(rumah|ruang tamu|ruang keluarga|ruangan|sofa|tamu|mainan|house|home|living room|room|guests?|toys?)\b/g]
];

// Hanya naskah bersih-bersih yang boleh memunculkan ruangan berantakan.
var TIDY = /\b(beres\w*|rapi\w*|merapikan|berantakan|bersih\w*|kotor|cuci\w*|setrika|lap|sapu|pel|numpuk|(kerjaan|tugas|pekerjaan rutin) rumah|reset|messy|clean\w*|tidy|laundry|chores?|wipe|dirty|declutter)\b/;
var DIRTY = /\b(kotor|berantakan|numpuk|menumpuk|berserakan|acak-acakan|bau|lengket|panik|mendadak|messy|dirty|piling|cluttered|chaos|mess)\b/;
var CLEAN = /\b(beres (semalam|semua)|sudah (beres|bersih|rapi)|lega|kinclong|reset tonight|calmer|already clean|sparkling)\b/;
var NIGHT = /\b(malam|semalam|sebelum tidur|tonight|night|bedtime)\b/;
var MAX_COUNT = { timer: 60, list: 5, calendar: 7 };

function lower(s) {
  return ' ' + String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
}

export function detectPlace(text) {
  var low = lower(text);
  var best = null;
  var bestN = 0;
  PLACES.forEach(function (p) {
    var n = (low.match(p[1]) || []).length;
    if (n > bestN) {
      best = p[0];
      bestN = n;
    }
  });
  return best;
}

function rank(low) {
  var scores = {};
  RULES.forEach(function (r) {
    if (r[2].test(low)) scores[r[0]] = Math.max(scores[r[0]] || 0, r[1]);
  });
  return Object.keys(scores).map(function (k) { return { recipe: k, score: scores[k] }; })
    .sort(function (a, b) { return b.score - a.score; });
}

// Angka yang benar-benar tertulis di naskah; 0 kalau tidak ada.
export function readCount(recipe, text) {
  var low = lower(text);
  var m = recipe === 'timer'
    ? low.match(/(\d+)[\s-]*(menit|minutes?)\b/)
    : low.match(/\b(\d+)\b(?![\s-]*(menit|minutes?|jam|hours?|%))/);
  var n = m ? Number(m[1]) : 0;
  return n > 0 && n <= (MAX_COUNT[recipe] || 9) ? n : 0;
}

function readDetail(recipe, low) {
  if (recipe === 'veg') return /\b(layu|wilt\w*)\b/.test(low) ? 'wilt' : 'fresh';
  if (recipe === 'vegwash') return /\b(lap|keringkan|pat|dry)\b/.test(low) ? 'dry' : 'rinse';
  if (recipe !== 'box') return '';
  if (/\b(tisu|towel)\b/.test(low)) return 'tissue';
  return /\b(label|berlabel|tanggal|dated?|rapat|seal)\b/.test(low) ? 'label' : 'open';
}

// texts: 6 teks adegan. Hasil selalu 6 rencana; naskah di luar kosakata
// memakai 'neutral' (ikon adegan di atas meja), bukan gambar yang salah.
export function planPictures(texts, title) {
  var list = Array.isArray(texts) ? texts : [];
  var home = detectPlace(String(title || '') + ' ' + list.join(' '));
  var all = lower(String(title || '') + ' ' + list.join(' '));
  var tidy = TIDY.test(all);
  // Tempat boleh jadi gambar cadangan hanya kalau memang inti naskahnya.
  var placeOk = !!home && (tidy || home === 'kitchen' || home === 'bedroom');
  var prev = '';
  var repeat = 0;
  var plans = [];
  for (var i = 0; i < 6; i++) {
    var low = lower(list[i]);
    var place = detectPlace(low) || home;
    if (place === 'living' && home && home !== 'living' && !/\b(ruang|living|front)\b/.test(low)) place = home;
    var clean = CLEAN.test(low) || i === 5;
    var dirty = tidy && !!home && !clean && (DIRTY.test(low) || i < 3);
    var picks = rank(low);
    var recipe = '';
    if (i === 0 && dirty && DIRTY.test(low) && placeOk && (!picks[0] || picks[0].score < 6)) recipe = 'place';
    if (i === 5 && placeOk && (!picks[0] || picks[0].score < 6)) recipe = 'place';
    // Hindari gambar yang sama berturut-turut kalau naskah punya calon lain.
    for (var k = 0; !recipe && k < picks.length; k++) {
      var next = picks[k + 1];
      if (picks[k].recipe !== prev || !next || next.score < 5) recipe = picks[k].recipe;
    }
    if (!recipe) recipe = 'place';
    if ((recipe === 'place' || recipe === 'focus') && !placeOk) recipe = 'neutral';
    repeat = recipe === prev ? repeat + 1 : 0;
    plans.push({ recipe: recipe, place: place || 'living', dirty: dirty, night: NIGHT.test(place === 'bedroom' ? all : low), count: readCount(recipe, low), detail: readDetail(recipe, low), repeat: repeat });
    prev = recipe;
  }
  return plans;
}
