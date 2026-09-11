import { normalizeLanguage } from '~/i18n'
import { LANGUAGES, type Language } from '~/i18n/types'
import { useTranslation } from '~/i18n/useTranslation'

/** Locale tag and currency used to format money per language. */
const LOCALES: Record<Language, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ja: 'ja-JP',
}

const CURRENCIES: Record<Language, string> = {
  en: 'USD',
  zh: 'CNY',
  ja: 'JPY',
}

/**
 * Exposes the locale tag and currency the app should format numbers with.
 *
 * `<html lang>` is handled centrally in `src/i18n/index.ts` (the bootstrap
 * script in `index.html` covers the first paint, the `languageChanged`
 * listener covers in-app switches), so this hook stays purely presentational
 * and only re-renders the views that show formatted money.
 */
export function useLocale() {
  const { i18n } = useTranslation()
  const language = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language)

  return {
    language,
    /** BCP 47 tag for `Intl` (e.g. `ja-JP`). */
    locale: LOCALES[language],
    /** Default display currency for the language. */
    currency: CURRENCIES[language],
    languages: LANGUAGES,
    setLanguage: (next: Language) => {
      void i18n.changeLanguage(next)
    },
  }
}
