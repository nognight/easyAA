import type { Page } from '@playwright/test'
import { test as base, expect } from '@playwright/test'

const LOCAL_URL = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/

/**
 * 1×1 transparent PNG. The join screen renders its QR code through the public
 * `api.qrserver.com` service; the suite swaps the image for this stub so the
 * tests never depend on a third-party network call.
 */
const STUB_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
)

/**
 * Language the suite runs in. The app also ships Chinese and Japanese
 * (`src/i18n/locales`); `e2e/i18n.spec.ts` switches languages explicitly, every
 * other spec asserts the English copy, so `i18nextLng` is pinned here. Without
 * this the Playwright browser's own locale would decide for each worker.
 */
const DEFAULT_LANGUAGE = 'en'

/** Must match `LANGUAGE_STORAGE_KEY` in `src/i18n/index.ts`. */
const LANGUAGE_KEY = 'i18nextLng'

type Fixtures = {
  /** Page with all non-localhost traffic stubbed out (offline-safe suite). */
  page: Page
}

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
    // Seed, never overwrite: a spec that switches language and reloads must see
    // its own choice survive — `addInitScript` re-runs on every navigation.
    await page.addInitScript(
      ({ key, lng }) => {
        try {
          if (localStorage.getItem(key) === null) {
            localStorage.setItem(key, lng)
          }
        } catch {
          /* storage unavailable — the app falls back to the browser language */
        }
      },
      { key: LANGUAGE_KEY, lng: DEFAULT_LANGUAGE },
    )

    await page.route('**/*', (route) => {
      const url = route.request().url()
      if (url.startsWith('data:') || LOCAL_URL.test(url)) {
        return route.continue()
      }
      if (url.includes('api.qrserver.com')) {
        return route.fulfill({
          status: 200,
          contentType: 'image/png',
          body: STUB_PNG,
        })
      }
      return route.abort()
    })

    await use(page)
  },
})

export { expect }
