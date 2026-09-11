import { useTranslation as useI18nextTranslation } from 'react-i18next'
import type { TranslationSchema } from './types'

type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? Prefix extends ''
      ? K
      : `${Prefix}.${K}`
    : Leaves<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
}[keyof T & string]

/**
 * Dot-path of a leaf key, e.g. `nav.home` or `home.highlights.setup.title`.
 *
 * Derived from the English resource, so `t()` autocompletes and a typo is
 * caught by `tsc` instead of silently rendering the raw key.
 */
export type TranslationKey = Leaves<TranslationSchema>

/** `t` narrowed to {@link TranslationKey}; the rest of i18next's API is passed through. */
export function useTranslation() {
  const { t, ...rest } = useI18nextTranslation()

  return {
    ...rest,
    t: (key: TranslationKey, options?: Record<string, unknown>) =>
      t(key, options),
  }
}
