import { expect, test } from './fixtures'
import { goto, paths } from './helpers'

/**
 * Guards the app icon set: the browser tab icon, the install icons and the
 * in-app brand mark must all stay reachable. A missing `public/` file is a 404
 * that no unit test would catch, and the favicon is the first thing the browser
 * requests, so it is worth a dedicated check.
 */
test.describe('App icon set', () => {
  test('declares the favicon, touch icons and manifest', async ({ page }) => {
    await goto(page, paths.home)

    await expect(
      page.locator('link[rel="icon"][type="image/svg+xml"]'),
    ).toHaveAttribute('href', '/favicon.svg')
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      'href',
      '/apple-touch-icon.png',
    )
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    )
  })

  test('serves every icon file referenced by the document and manifest', async ({
    page,
    request,
  }) => {
    await goto(page, paths.home)

    const manifest = await request.get('/manifest.webmanifest')
    expect(manifest.ok()).toBeTruthy()
    const { icons } = (await manifest.json()) as {
      icons: { src: string }[]
    }

    const hrefs = await page
      .locator(
        'link[rel="icon"], link[rel="apple-touch-icon"], link[rel="mask-icon"]',
      )
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute('href') ?? ''),
      )

    for (const href of [...hrefs, ...icons.map((icon) => icon.src)]) {
      const response = await request.get(href)
      expect(response.ok(), `${href} should be served`).toBeTruthy()
    }
  })

  test('renders the brand mark next to the wordmark in the toolbar', async ({
    page,
  }) => {
    await goto(page, paths.home)

    const brand = page.getByRole('banner').getByRole('link', { name: 'EasyAA' })
    // Decorative mark: the accessible name comes from the wordmark only.
    await expect(brand.locator('svg[viewBox="0 0 64 64"]')).toBeVisible()
    await expect(brand.getByText('EasyAA')).toBeVisible()
  })
})
