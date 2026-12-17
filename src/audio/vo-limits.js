// Batas unggah suara narasi (VO). Modul murni supaya bisa diuji tanpa browser.
export const VO_ALLOWED_EXTENSIONS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'webm'];
export const VO_MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const VO_MAX_DURATION_SEC = 120;

export function getVoFileExtension(name) {
  var text = String(name || '').toLowerCase();
  var dot = text.lastIndexOf('.');
  return dot >= 0 ? text.slice(dot + 1) : '';
}

// Mengembalikan 'type' | 'size' | null. Dipakai SEBELUM file dibaca/didekode.
export function validateVoFileMeta(file) {
  if (!file) return 'type';
  var type = String(file.type || '').toLowerCase();
  var ext = getVoFileExtension(file.name);
  if (type.indexOf('audio/') !== 0 || VO_ALLOWED_EXTENSIONS.indexOf(ext) === -1) {
    return 'type';
  }
  var size = Number(file.size);
  if (isFinite(size) && size > VO_MAX_UPLOAD_BYTES) return 'size';
  return null;
}

// Dipakai SETELAH decode untuk membatasi durasi audio.
export function isVoDurationAllowed(seconds) {
  var value = Number(seconds);
  return isFinite(value) && value > 0 && value <= VO_MAX_DURATION_SEC;
}
