import en from './locales/en'
import ja from './locales/ja'
import zh from './locales/zh'

/** Translation resources keyed by language code. */
export const resources = {
  en: { translation: en },
  zh: { translation: zh },
  ja: { translation: ja },
} as const
