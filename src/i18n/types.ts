import type en from './locales/en'

/**
 * Shapes shared by every locale file.
 *
 * `en` is the source of truth: the other locales are typed as
 * `TranslationSchema`, so a missing or misspelled key is a build error rather
 * than a runtime fallback to English.
 */

/** Recursively strips the literal types from `en` so other locales can differ. */
type DeepString<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>
}

export type TranslationSchema = DeepString<typeof en>

/** Supported UI languages: Chinese, Japanese and English. */
export const LANGUAGES = ['en', 'zh', 'ja'] as const

export type Language = (typeof LANGUAGES)[number]
