import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import { resources } from './resources'
import { LANGUAGES, type Language } from './types'

/**
 * i18next bootstrap.
 *
 * Only three languages are supported (`en`, `zh`, `ja`). The detector reads a
 * previously stored choice from `localStorage` (`i18nextLng`) first and falls
 * back to the browser / OS language, normalised to one of the supported codes
 * — so a long `en-GB` or `zh-Hant-TW` tag still resolves.
 */

export const LANGUAGE_STORAGE_KEY = 'i18nextLng'

/** Normalises any BCP 47 tag to a supported language, defaulting to `en`. */
export function normalizeLanguage(lng?: string | null): Language {
  const base = (lng ?? '').toLowerCase().split('-')[0]
  return (LANGUAGES as readonly string[]).includes(base)
    ? (base as Language)
    : 'en'
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: LANGUAGES,
    fallbackLng: 'en',
    // `en-GB` → `en`, `zh-Hant` → `zh`, `ja-JP` → `ja`.
    load: 'languageOnly',
    nonExplicitSupportedLngs: true,
    interpolation: {
      // React already escapes interpolated values.
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
  })

/**
 * Keeps `<html lang>` in sync with the active language.
 *
 * The inline script in `index.html` already sets the attribute before the first
 * paint; this listener covers in-app switches and is registered on the i18next
 * instance (not inside a component) so it holds on every route — including the
 * screens that never call `useLocale()` for number formatting.
 */
function syncDocumentLanguage() {
  document.documentElement.lang = currentLanguage()
}

i18n.on('languageChanged', syncDocumentLanguage)
if (i18n.isInitialized) syncDocumentLanguage()

export function currentLanguage(): Language {
  return normalizeLanguage(i18n.resolvedLanguage ?? i18n.language)
}

export { default as i18n } from 'i18next'
export default i18n
