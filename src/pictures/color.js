// Hitung-hitungan warna kecil untuk palet dan keterbacaan teks.
function rgb(hex) {
  var v = parseInt(hex.slice(1), 16);
  return [v >> 16, (v >> 8) & 255, v & 255];
}
export function mix(a, b, p) {
  var x = rgb(a);
  var y = rgb(b);
  return '#' + x.map(function (c, i) { return Math.round(c + (y[i] - c) * p).toString(16).padStart(2, '0'); }).join('');
}
export function luminance(hex) {
  var c = rgb(hex).map(function (v) {
    var s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  var x = luminance(a);
  var y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
