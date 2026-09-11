import type { useTranslation } from '~/i18n/useTranslation'
import type { Bill } from './types'

type Translate = ReturnType<typeof useTranslation>['t']

/**
 * Translates a bill category.
 *
 * Kept separate from `src/data/mock.ts` so the mock dataset does not have to
 * depend on the i18n runtime: callers pass the `t` they already have from
 * `useTranslation()`.
 */
export function categoryLabel(t: Translate, category: Bill['category']) {
  return t(`categories.${category}`)
}
