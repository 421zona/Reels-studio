// Fungsi murni pemetaan ikon: skor kata kunci, deteksi kategori tema, dan
// penugasan global 6 adegan. Tanpa DOM/state; dipakai studio.js dan audit.
import {ICON_LIBRARY, ICON_BY_ID, LEGACY_ICON_MAP, CATEGORY_ICON_POOLS, THEME_ICON_BLUEPRINTS} from '../data/icons.js';

export function resolveIconDef(iconId) {
  var key = LEGACY_ICON_MAP[iconId] || iconId;
  return ICON_BY_ID[key] || ICON_BY_ID['sparkles'] || ICON_LIBRARY[0];
}

export function detectThemeCategory(combinedText) {
  var txt = String(combinedText || '').toLowerCase();
  var scores = { kitchen: 0, home: 0, kids: 0, time: 0, finance: 0, selfcare: 0, tips: 0 };
  for (var i = 0; i < ICON_LIBRARY.length; i++) {
    var def = ICON_LIBRARY[i];
    var kws = def.keywords || [];
    for (var k = 0; k < kws.length; k++) {
      var kkw = String(kws[k] || '').toLowerCase();
      var kpos = kkw ? txt.indexOf(kkw) : -1;
      if (kpos !== -1) {
        var allowed = true;
        if (kkw === 'kering' || kkw === 'kunci') {
          allowed = false;
          var searchPos = kpos;
          while (searchPos !== -1) {
            if (keywordContextAllowed(kkw, txt, searchPos)) { allowed = true; break; }
            searchPos = txt.indexOf(kkw, searchPos + 1);
          }
        }
        if (allowed) scores[def.category] += 1;
      }
    }
  }
  // English keyword boosts so English themes & custom inputs classify cleanly
  if (/(kitchen|cook|meal|lunch|fridge|produce|leftover|breakfast|dinner|prep|dish|pantry)/.test(txt)) scores.kitchen += 3;
  if (/(budget|grocery|groceries|money|spend|spending|save|saving|receipt|expense|gift)/.test(txt)) scores.finance += 3;
  if (/(kid|kids|child|toddler|bedtime|homework|school|toy|screen-free|teacher|parent)/.test(txt)) scores.kids += 3;
  if (/(home|house|tidy|clean|laundry|iron|guest|room|chore|chores|declutter|sink|corner)/.test(txt)) scores.home += 3;
  if (/(time|morning|minute|schedule|priority|priorities|reset|pause|breathe|evening|calm|routine|checklist|photo)/.test(txt)) scores.time += 2;
  if (/(selfcare|self-care|self care|me-time|me time|rest|tired|lelah|jeda|napas|breathe|calm|tenang|skincare|sleep|evening|night|mom|mama|ibu)/.test(txt)) scores.selfcare += 3;
  if (/(tip|tips|sopan|balas|format|template|cara|langkah|trik|hack|guide|kirim)/.test(txt)) scores.tips += 2;

  var bestCat = 'home';
  var bestScore = -1;
  var cats = ['kitchen', 'finance', 'kids', 'home', 'time', 'selfcare', 'tips'];
  for (var c = 0; c < cats.length; c++) {
    if (scores[cats[c]] > bestScore) {
      bestScore = scores[cats[c]];
      bestCat = cats[c];
    }
  }
  return bestScore > 0 ? bestCat : 'time';
}

// Beberapa kata kunci terlalu umum dan butuh konteks supaya tidak
// salah tangkap: "kering" hanya untuk laundry, "kunci" kiasan
// (kuncinya + benda/sifat non-pintu) bukan kunci fisik.
export function keywordContextAllowed(k, text, index) {
  if (k === 'kering') {
    return /(cuci|cucian|baju|pakaian|setrika|laundry|lipat|jemur|dijemur|mesin cuci|keringkan)/.test(text);
  }
  if (k === 'kunci') {
    var after = text.slice(index);
    var m = /^kunci(?:nya)?\b[^a-z0-9]{0,3}([a-z]+)/.exec(after);
    if (!m) return true;
    return /^(pintu|kamar|rumah|mobil|motor|sepeda|lemari|laci|gudang|kantor|pagar|gerbang|gantungan|cadangan|asrama|kos|apartemen|hotel|kontrakan)$/.test(m[1]);
  }
  return true;
}

export function keywordMatchInfo(kw, lowerText) {
  var k = String(kw || '').toLowerCase().trim();
  if (!k) return null;
  var text = String(lowerText || '').toLowerCase();
  var esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  var suf = k.length >= 5 ? '(nya|kan|an|i|lah|kah)?' : '(nya|kan|an|lah|kah)?';
  var re = new RegExp(esc + suf + '($|[^a-z0-9])', 'g');
  var m;
  while ((m = re.exec(text)) !== null) {
    if (keywordContextAllowed(k, text, m.index)) {
      var matched = m[0].toLowerCase().replace(/[^a-z0-9]+$/, '').replace(/\s+/g, ' ');
      var base = k.replace(/\s+/g, ' ');
      return { weight: matched === base ? 1 : 0.45, index: m.index };
    }
    if (m.index === re.lastIndex) re.lastIndex += 1;
  }
  return null;
}

export function keywordMatchesText(kw, lowerText) {
  return !!keywordMatchInfo(kw, lowerText);
}

// Bobot kecocokan kata kunci: kata persis bernilai penuh, kata turunan
// (mis. "rumahan" dari "rumah") hanya sebagian supaya tidak dianggap
// sama kuat dengan kata dasarnya.
export function keywordMatchWeight(kw, lowerText) {
  var info = keywordMatchInfo(kw, lowerText);
  return info ? info.weight : 0;
}

export function getMatchedKeywords(def, lowerText) {
  var kws = def.keywords || [];
  var raw = [];
  for (var k = 0; k < kws.length; k++) {
    var kw = String(kws[k] || '');
    if (kw && keywordMatchesText(kw, lowerText)) raw.push(kw);
  }
  var out = [];
  for (var r = 0; r < raw.length; r++) {
    if (out.indexOf(raw[r]) === -1) out.push(raw[r]);
  }
  return out;
}

export function scoreIconForScene(def, sceneText, themeTitle, sceneIdx, primaryCat, usedMap) {
  var sTxt = String(sceneText || '').toLowerCase();
  var tTxt = String(themeTitle || '').toLowerCase();
  var score = 0;
  var sceneMatches = getMatchedKeywords(def, sTxt);
  var titleMatches = getMatchedKeywords(def, tTxt);
  var sceneWeight = 0;
  for (var sw = 0; sw < sceneMatches.length; sw++) {
    sceneWeight += keywordMatchWeight(sceneMatches[sw], sTxt);
  }
  score += sceneWeight * 12;
  // Kata kunci inti = kata kunci pertama ikon; bonus kecil agar saat
  // skor seri ikon yang maknanya paling dekat yang menang.
  var coreKw = String((def.keywords || [])[0] || '');
  if (coreKw && keywordMatchWeight(coreKw, sTxt) === 1) score += 6;
  // Kecocokan judul hanya penentu kecil; kata kunci teks adegan selalu menang.
  score += titleMatches.length;
  if (def.category === primaryCat) score += 3;
  // Kecocokan dari kategori lain tetap boleh, tetapi bobotnya lebih
  // rendah supaya ikon kategori tema menang saat ada kandidat wajar.
  else score *= 0.97;
  if (sceneIdx === 5) {
    if (def.id === 'bookmark' && /\b(simpan|catat|besok|momen|mendesak|terlewat|save|bookmark|keep|tomorrow|later)\b/i.test(sTxt)) score += 14;
    if (def.id === 'check-circle' && /\b(coba|mulai|terapkan|bagikan|siap|try|start|share|begin|tonight|today)\b/i.test(sTxt)) score += 12;
  }
  if (sceneIdx === 0 && /\b(menit|waktu|terburu|mendadak|minute|minutes|time|rush|rushed|quick|short)\b/i.test(sTxt) && (def.id === 'timer' || def.id === 'clock')) {
    score += 8;
  }
  if (usedMap[def.id]) score -= 24;
  return score;
}

export function computeMappedIconsForCurrentTheme(themeTitle, texts) {
  var safeTexts = Array.isArray(texts) ? texts : [];
  var combined = String(themeTitle || '') + ' ' + safeTexts.join(' ');
  var primaryCat = detectThemeCategory(combined);
  var blueprint = null;
  for (var b = 0; b < THEME_ICON_BLUEPRINTS.length; b++) {
    if (THEME_ICON_BLUEPRINTS[b].re.test(String(themeTitle || ''))) {
      blueprint = THEME_ICON_BLUEPRINTS[b].icons;
      break;
    }
  }
  if (!blueprint) {
    for (var b2 = 0; b2 < THEME_ICON_BLUEPRINTS.length; b2++) {
      if (THEME_ICON_BLUEPRINTS[b2].re.test(combined)) {
        blueprint = THEME_ICON_BLUEPRINTS[b2].icons;
        break;
      }
    }
  }

  var sceneLows = [];
  for (var sl = 0; sl < 6; sl++) sceneLows.push(String(safeTexts[sl] || '').toLowerCase());

  // Skor pasangan (adegan, ikon) memakai teks adegan saja; judul tema
  // hanya dipakai saat fallback. Bobot panjang kata kunci jadi pemecah
  // seri supaya kata kunci spesifik (mis. keranjang) menang atas umum.
  var M = ICON_LIBRARY.length;
  var pairScore = [];
  var pairLen = [];
  for (var s = 0; s < 6; s++) {
    pairScore.push(new Array(M));
    pairLen.push(new Array(M));
    for (var i = 0; i < M; i++) {
      var def = ICON_LIBRARY[i];
      var mKws = getMatchedKeywords(def, sceneLows[s]);
      if (!mKws.length) {
        pairScore[s][i] = 0;
        pairLen[s][i] = 0;
        continue;
      }
      // Ikon yang lebih cocok di adegan lain tidak boleh diambil adegan ini.
      var kLen = 0;
      for (var kl = 0; kl < mKws.length; kl++) kLen += mKws[kl].length;
      var betterElsewhere = false;
      for (var os = 0; os < 6; os++) {
        if (os === s) continue;
        var oKws = getMatchedKeywords(def, sceneLows[os]);
        if (oKws.length > mKws.length) { betterElsewhere = true; break; }
        if (oKws.length === mKws.length) {
          var oLen = 0;
          for (var ol = 0; ol < oKws.length; ol++) oLen += oKws[ol].length;
          if (oLen > kLen) { betterElsewhere = true; break; }
        }
      }
      if (betterElsewhere) {
        pairScore[s][i] = 0;
        pairLen[s][i] = 0;
        continue;
      }
      pairScore[s][i] = scoreIconForScene(def, safeTexts[s] || '', '', s, primaryCat, {});
      pairLen[s][i] = kLen;
    }
  }

  // Penugasan global maksimum (6 adegan x 41 ikon) supaya ikon yang
  // cocok kuat di satu adegan tidak diambil adegan lain.
  var MASKS = 64;
  var NEG = -1e15;
  var dp = new Array(MASKS);
  for (var m0 = 0; m0 < MASKS; m0++) dp[m0] = NEG;
  dp[0] = 0;
  var stages = [];
  for (var ii = 0; ii < M; ii++) {
    var ndp = dp.slice();
    var ch = new Array(MASKS);
    for (var ms = 0; ms < MASKS; ms++) {
      if (dp[ms] > NEG / 2) ch[ms] = { prev: ms, scene: -1 };
    }
    for (var mask = 0; mask < MASKS; mask++) {
      if (dp[mask] <= NEG / 2) continue;
      for (var scn = 0; scn < 6; scn++) {
        if (mask & (1 << scn)) continue;
        if (pairScore[scn][ii] <= 0) continue;
        var nmask = mask | (1 << scn);
        var w = dp[mask] + pairScore[scn][ii] * 1000 + pairLen[scn][ii];
        if (w > ndp[nmask]) {
          ndp[nmask] = w;
          ch[nmask] = { prev: mask, scene: scn };
        }
      }
    }
    dp = ndp;
    stages.push(ch);
  }
  var bestMask = 0;
  var bestVal = 0;
  for (var bm = 1; bm < MASKS; bm++) {
    if (dp[bm] > bestVal) { bestVal = dp[bm]; bestMask = bm; }
  }
  var pick = [null, null, null, null, null, null];
  var curMask = bestMask;
  for (var ii2 = M - 1; ii2 >= 0; ii2--) {
    var c = stages[ii2][curMask];
    if (!c) break;
    if (c.scene >= 0) pick[c.scene] = ICON_LIBRARY[ii2].id;
    curMask = c.prev;
  }

  var usedCounts = {};
  for (var pu = 0; pu < 6; pu++) {
    if (pick[pu]) usedCounts[pick[pu]] = 1;
  }

  // 2) Adegan yang belum dapat ikon: pakai ulang sekali ikon cocok
  //    yang tersedia sebelum jatuh ke blueprint.
  for (var s2 = 0; s2 < 6; s2++) {
    if (pick[s2]) continue;
    var reuseCand = [];
    for (var ri = 0; ri < M; ri++) {
      var rDef = ICON_LIBRARY[ri];
      if ((usedCounts[rDef.id] || 0) >= 2) continue;
      var rMatch = getMatchedKeywords(rDef, sceneLows[s2]);
      if (!rMatch.length) continue;
      var rLen = 0;
      for (var rl = 0; rl < rMatch.length; rl++) rLen += rMatch[rl].length;
      var rBetter = false;
      for (var ros = 0; ros < 6; ros++) {
        if (ros === s2) continue;
        var roKws = getMatchedKeywords(rDef, sceneLows[ros]);
        if (roKws.length > rMatch.length) { rBetter = true; break; }
        if (roKws.length === rMatch.length) {
          var roLen = 0;
          for (var rol = 0; rol < roKws.length; rol++) roLen += roKws[rol].length;
          if (roLen > rLen) { rBetter = true; break; }
        }
      }
      if (rBetter) continue;
      reuseCand.push({
        id: rDef.id,
        score: scoreIconForScene(rDef, safeTexts[s2] || '', '', s2, primaryCat, {}),
        len: rLen
      });
    }
    if (reuseCand.length) {
      reuseCand.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        if (b.len !== a.len) return b.len - a.len;
        return 0;
      });
      pick[s2] = reuseCand[0].id;
      usedCounts[pick[s2]] = (usedCounts[pick[s2]] || 0) + 1;
    }
  }

  // 3) Tidak ada kata kunci cocok: pakai ikon blueprint atau ikon
  //    kategori tema; jangan ikon acak dari kategori lain.
  for (var s3 = 0; s3 < 6; s3++) {
    if (pick[s3]) continue;
    var bpRaw = blueprint && blueprint[s3] ? resolveIconDef(blueprint[s3]) : null;
    var bpId = bpRaw ? bpRaw.id : null;
    var bestId = null;
    if (bpId && (usedCounts[bpId] || 0) < 2) {
      bestId = bpId;
    } else {
      var themePool = [];
      if (blueprint) {
        for (var bi = 0; bi < blueprint.length; bi++) {
          var bDef = resolveIconDef(blueprint[bi]);
          if (bDef && themePool.indexOf(bDef.id) === -1) themePool.push(bDef.id);
        }
      }
      var catPool = CATEGORY_ICON_POOLS[primaryCat] || [];
      for (var ci = 0; ci < catPool.length; ci++) {
        var cDef = resolveIconDef(catPool[ci]);
        if (cDef && themePool.indexOf(cDef.id) === -1) themePool.push(cDef.id);
      }
      for (var ti = 0; ti < themePool.length; ti++) {
        if ((usedCounts[themePool[ti]] || 0) === 0) { bestId = themePool[ti]; break; }
      }
      if (!bestId) {
        for (var tj = 0; tj < themePool.length; tj++) {
          if ((usedCounts[themePool[tj]] || 0) < 2) { bestId = themePool[tj]; break; }
        }
      }
      if (!bestId) bestId = bpId || themePool[0] || 'sparkles';
    }
    pick[s3] = bestId;
    usedCounts[bestId] = (usedCounts[bestId] || 0) + 1;
  }
  return pick;
}
