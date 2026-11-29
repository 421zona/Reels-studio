import idDict from './i18n/id.json';
import enDict from './i18n/en.json';

declare global {
  interface Window {
    __ReelStudioI18n?: {
      id: typeof idDict;
      en: typeof enDict;
    };
    __onReelStudioI18nLoaded?: () => void;
  }
}

window.__ReelStudioI18n = {
  id: idDict,
  en: enDict,
};

if (typeof window.__onReelStudioI18nLoaded === 'function') {
  try {
    window.__onReelStudioI18nLoaded();
  } catch {
    // Handled gracefully inside app bootstrap
  }
}
