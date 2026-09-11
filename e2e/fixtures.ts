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

type Fixtures = {
  /** Page with all non-localhost traffic stubbed out (offline-safe suite). */
  page: Page
}

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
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
