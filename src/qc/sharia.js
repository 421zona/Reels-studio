// Data istilah terlarang dan fungsi cek murni kepatuhan syariat.
// Dipakai validasi teks, caption, dan audit laporan di studio.js.

export var SHARIA_FORBIDDEN_TERMS = [
  'ulang tahun', 'ultah', 'birthday', 'bday', 'party', 'pesta', 'celebration',
  'valentine', 'valentines', 'halloween', 'natal', 'christmas', 'xmas', 'paskah', 'easter',
  'tahun baru', 'new year', 'new years', 'santa', 'sinterklas', 'kembang api', 'fireworks', 'petasan', 'terompet', 'jingle', 'reindeer',
  'alkohol', 'alcohol', 'miras', 'wine', 'beer', 'liquor', 'vodka', 'whiskey', 'cocktail',
  'rokok', 'cigarette', 'smoking', 'vape',
  'club', 'klub malam', 'nightclub', 'nightlife', 'dugem', 'disko', 'disco',
  'judi', 'taruhan', 'gambling', 'casino', 'betting',
  'ghibah', 'gossip', 'fitnah', 'slander', 'maksiat', 'foya-foya',
  'karaoke', 'konser', 'concert', 'musik', 'music', 'lagu', 'song', 'songs', 'melody', 'melodi', 'singing', 'lyrics', 'lirik'
];


export var SHARIA_FORBIDDEN_ICON_TERMS = [
  'manusia', 'human', 'person', 'face', 'wajah', 'karakter', 'character', 'figur', 'figure',
  'hewan', 'animal', 'pet', 'kucing', 'cat', 'anjing', 'dog', 'burung', 'bird',
  'alkohol', 'alcohol', 'wine', 'beer', 'rokok', 'cigarette', 'vape',
  'pesta', 'party', 'ulang tahun', 'birthday', 'halloween', 'valentine',
  'salib', 'cross', 'tengkorak', 'skull', 'musik', 'music', 'gitar', 'guitar', 'piano'
];


export function escapeRegexLite(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
}

export function findShariaForbiddenTerms(text) {
  // Tahun baru Hijriah bukan perayaan tahun baru Masehi.
  var src = String(text || '').toLowerCase().replace(/\b(tahun baru (islam|hijriah|hijriyah)|(islamic|hijri) new year)\b/g, ' ');
  if (!src.trim()) return [];
  var hits = [];
  for (var i = 0; i < SHARIA_FORBIDDEN_TERMS.length; i++) {
    var term = SHARIA_FORBIDDEN_TERMS[i];
    // Bentuk penolakan ("tanpa musik", "no music") bukan pelanggaran. Buang
    // hanya bila kata negasinya menempel langsung di depan istilah.
    var negated = new RegExp(
      '(^|[^a-z0-9])(?:tanpa|bukan|no|without|bebas|anti|tidak\\s+(?:ada|pakai|mau|ingin)|gak\\s+(?:ada|pakai)|nggak\\s+(?:ada|pakai)|ga\\s+(?:ada|pakai))\\s+'
      + escapeRegexLite(term) + '($|[^a-z0-9])',
      'gi'
    );
    var check = src.replace(negated, ' ');
    var re = new RegExp('(^|[^a-z0-9])' + escapeRegexLite(term) + '($|[^a-z0-9])', 'i');
    if (re.test(check)) {
      hits.push(term);
    }
  }
  return hits;
}

export function sanitizeCompliantCaptionLine(rawText, fallbackText) {
  var cleaned = String(rawText || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return fallbackText || '';
  if (findShariaForbiddenTerms(cleaned).length > 0) {
    return fallbackText || '';
  }
  return cleaned;
}
