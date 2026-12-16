// Karakter suara ikon per kit + batas jumlah ikon per kepadatan.
// Semua hanya parameter filter/gain/durasi untuk 12 suara ikon yang sudah ada.

export const ICON_MAX_BY_DENSITY = {
  minimal: 0,
  balanced: 1,
  full: 99
};

// Urutan prioritas adegan untuk memilih satu ikon di mode Seimbang:
// hook dulu, lalu penutup/CTA, stempel, dan adegan tengah.
export const ICON_SCENE_PRIORITY = [0, 5, 4, 3, 2, 1];

export const ICON_FOLEY_PROFILES = {
  snappy: { maxDur: 0.35, fadeOut: 0.1, durScale: 0.55, highpass: 180, lowpass: 0, gain: 1.05 },
  techui: { maxDur: 0.35, fadeOut: 0.1, durScale: 0.55, highpass: 220, lowpass: 0, gain: 1.0 },
  calm: { maxDur: 0.6, fadeOut: 0.15, durScale: 0.85, highpass: 0, lowpass: 1700, gain: 0.631 },
  elegan: { maxDur: 0.6, fadeOut: 0.16, durScale: 0.85, highpass: 0, lowpass: 1500, gain: 0.631 },
  default: { maxDur: 0.5, fadeOut: 0.12, durScale: 0.7, highpass: 0, lowpass: 0, gain: 0.95 }
};

export function getIconProfile(kitId) {
  return ICON_FOLEY_PROFILES[kitId] || ICON_FOLEY_PROFILES.default;
}
