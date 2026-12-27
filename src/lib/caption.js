// Helper caption yang murni (hanya argumen). buildLocalizedHashtags dan
// buildPostingCaption sengaja belum dipindah karena membaca state bersama:
// currentLang, SHARIA_FORBIDDEN_TERMS, ICON_LIBRARY, dan getI18nValue().

export function normalizeCaptionPlatform(platform) {
  return platform === 'tiktok' || platform === 'shorts' ? platform : 'instagram';
}

export function getCaptionPlatformTagCount(platform) {
  var p = normalizeCaptionPlatform(platform);
  if (p === 'tiktok') return 5;
  if (p === 'shorts') return 3;
  return 7;
}

export function mapThemeGroupToTagCategory(group) {
  var map = {
    dapur: 'kitchen',
    keuangan: 'finance',
    parenting: 'kids',
    rumah: 'home',
    produktivitas: 'time',
    selfcare: 'time',
    tips: 'time',
    libur: 'holiday',
    ramadhan: 'ramadan',
    lebaran: 'eid',
    usaha: 'usaha',
    kantor: 'kantor',
    belajar: 'belajar'
  };
  return map[String(group || '').toLowerCase()] || '';
}
