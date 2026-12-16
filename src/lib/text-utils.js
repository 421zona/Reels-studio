// Utilitas teks murni: format waktu, hash seed, label tema, slug file,
// jumlah kata, dan tanda baca kalimat.

export function formatSecondsLabel(ms) {
  var sec = Math.round(ms / 100) / 10;
  return (Math.abs(sec - Math.round(sec)) < 0.05 ? String(Math.round(sec)) : sec.toFixed(1).replace('.', ','));
}


export function hashThemeSeed(str) {
  var s = String(str || 'rutinitas');
  var h = 0;
  for (var i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}


export function buildShortThemeTag(titleStr) {
  var words = String(titleStr || '').trim().split(/\s+/).filter(Boolean);
  var picked = [];
  var len = 0;
  for (var i = 0; i < words.length && i < 3; i++) {
    var w = words[i];
    var nextLen = len + (picked.length ? 1 : 0) + w.length;
    if (nextLen <= 22) {
      picked.push(w);
      len = nextLen;
    } else {
      break;
    }
  }
  if (picked.length) return picked.join(' ').toLowerCase();
  var first = (words[0] || '').toLowerCase();
  return first ? first.slice(0, 21) + '…' : '';
}


export function resolveWidgetCategory(cat) {
  var known = ['kitchen', 'finance', 'kids', 'time', 'home', 'selfcare', 'tips'];
  return known.indexOf(cat) !== -1 ? cat : 'default';
}


export function createSeededRand(seedVal) {
  var state = (Math.abs(seedVal | 0) % 2147483647) || 1337;
  return function () {
    state = (state * 48271) % 2147483647;
    return (state - 1) / 2147483646;
  };
}


export function slugifyThemeForFile(rawText) {
  var str = String(rawText || 'rutinitas')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!str) return 'rutinitas';
  if (str.length > 36) {
    str = str.slice(0, 36).replace(/-+$/g, '');
  }
  return str || 'rutinitas';
}


export function formatLocalDateStamp() {
  var d = new Date();
  var y = d.getFullYear();
  var m = d.getMonth() + 1;
  var day = d.getDate();
  return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}


export function countWords(str) {
  var cleaned = String(str == null ? '' : str).trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}


export function ensureSentencePunctuation(str, fallbackPunct) {
  var cleaned = String(str || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (/[.!?]$/.test(cleaned)) return cleaned;
  return cleaned + (fallbackPunct || '.');
}


export function formatSeconds(ms, totalMs) {
  var safeMs = typeof ms === 'number' && isFinite(ms) ? ms : 0;
  var secs = Math.min(totalMs, Math.max(0, safeMs)) / 1000;
  return (secs < 10 ? '0' : '') + secs.toFixed(1);
}


export function formatVoTime(secVal) {
  var clamped = Math.max(0, Math.min(20, Math.floor(secVal || 0)));
  return '00:' + (clamped < 10 ? '0' + clamped : String(clamped));
}



export function isSafariBrowser() {
  var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
  var isAppleMobile = /iPad|iPhone|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafariDesktop = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/i.test(ua);
  return isAppleMobile || isSafariDesktop;
}


export function isIosSafariBrowser() {
  try {
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    var isIos = /iPad|iPhone|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    return isIos && isSafari;
  } catch (_) {
    return false;
  }
}

