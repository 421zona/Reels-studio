// Pecah naskah bebas menjadi 6 adegan: pembuka, pesan utama, 3 langkah, penutup.
// Fungsi murni tanpa DOM dan tanpa jaringan.

export var SCENE_COUNT = 6;
export var MAX_SCENE_WORDS = 6;

function cleanLine(line) {
  return String(line || '')
    .replace(/^\s*(?:[-*\u2022\u2013]|\(?\d{1,2}[.):]|(?:adegan|scene|slide|langkah|step)\s*\d{1,2}\s*[:.)\-\u2013])\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text) {
  return text ? text.split(/\s+/).length : 0;
}

function toUnits(raw) {
  var lines = String(raw || '').split(/\r?\n/).map(cleanLine).filter(Boolean);
  if (lines.length > 1) return lines;
  var parts = (lines[0] || '').match(/[^.!?\u2026]+[.!?\u2026]*/g) || [];
  return parts.map(cleanLine).filter(Boolean);
}

// Potong unit terpanjang di koma, titik dua, atau kata sambung, supaya naskah
// pendek tetap mengisi lebih banyak adegan. null bila tidak ada titik potong.
function splitLongest(units) {
  var order = units.map(function (u, i) { return i; }).sort(function (a, b) { return countWords(units[b]) - countWords(units[a]); });
  for (var k = 0; k < order.length; k++) {
    var i = order[k];
    if (countWords(units[i]) <= MAX_SCENE_WORDS) return null;
    var cuts = [];
    var re = /[,;:]\s+|\s+(?=(?:lalu|kemudian|karena|supaya|agar|tapi|dan|then|because|but|and)\s)/gi;
    var m;
    while ((m = re.exec(units[i]))) {
      cuts.push({ at: m.index, end: m.index + m[0].length });
      if (m[0].length === 0) re.lastIndex += 1;
    }
    if (!cuts.length) continue;
    var mid = units[i].length / 2;
    cuts.sort(function (a, b) { return Math.abs(a.at - mid) - Math.abs(b.at - mid); });
    var left = units[i].slice(0, cuts[0].at).trim();
    var right = units[i].slice(cuts[0].end).trim();
    if (!left || !right) continue;
    right = right.charAt(0).toUpperCase() + right.slice(1);
    return units.slice(0, i).concat([left, right], units.slice(i + 1));
  }
  return null;
}

export function splitScriptToScenes(raw) {
  var units = toUnits(raw);
  var scenes = ['', '', '', '', '', ''];
  var leftover = [];
  if (!units.length) return { scenes: scenes, leftover: leftover, empty: [0, 1, 2, 3, 4, 5], long: [] };
  while (units.length < SCENE_COUNT) {
    var next = splitLongest(units);
    if (!next) break;
    units = next;
  }
  if (units.length >= SCENE_COUNT) {
    for (var i = 0; i < SCENE_COUNT - 1; i++) scenes[i] = units[i];
    scenes[SCENE_COUNT - 1] = units[units.length - 1];
    leftover = units.slice(SCENE_COUNT - 1, units.length - 1);
  } else {
    // Naskah pendek: isi dari depan, kalimat terakhir jadi penutup bila ada 3 atau lebih.
    var closing = units.length >= 3 ? units[units.length - 1] : '';
    var front = closing ? units.slice(0, -1) : units;
    front.forEach(function (u, j) { scenes[j] = u; });
    if (closing) scenes[SCENE_COUNT - 1] = closing;
  }
  var empty = [];
  var long = [];
  scenes.forEach(function (s, j) {
    if (!s) empty.push(j);
    else if (countWords(s) > MAX_SCENE_WORDS) long.push(j);
  });
  return { scenes: scenes, leftover: leftover, empty: empty, long: long };
}
