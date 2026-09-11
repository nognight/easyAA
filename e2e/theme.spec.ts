import { expect, test } from './fixtures'
import { goto, paths } from './helpers'

const surface = 'body'

test.describe('Colour scheme', () => {
  test('follows the OS preference by default', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await goto(page, paths.home)

    await expect(page.locator('html')).toHaveAttribute(
      'data-mui-color-scheme',
      'dark',
    )
    await expect(page.locator(surface)).toHaveCSS(
      'background-color',
      'rgb(11, 15, 22)',
    )
  })

  test('cycles system → light → dark and persists the override', async ({
    page,
  }) => {
    await goto(page, paths.home)

    const toggle = page.getByRole('button', { name: /^Theme:/ })

    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute(
      'data-mui-color-scheme',
      'light',
    )
    expect(await page.evaluate(() => localStorage.getItem('mui-mode'))).toBe(
      'light',
    )

    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute(
      'data-mui-color-scheme',
      'dark',
    )
    expect(await page.evaluate(() => localStorage.getItem('mui-mode'))).toBe(
      'dark',
    )

    await toggle.click()
    expect(await page.evaluate(() => localStorage.getItem('mui-mode'))).toBe(
      'system',
    )

    // The saved override is applied by the inline bootstrap script, before React.
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-mui-color-scheme')
  })

  test('survives a reload in the dark scheme', async ({ page }) => {
    await goto(page, paths.home)
    await page.getByRole('button', { name: /^Theme:/ }).click() // -> light
    await page.getByRole('button', { name: /^Theme:/ }).click() // -> dark

    await page.reload()

    await expect(page.locator('html')).toHaveAttribute(
      'data-mui-color-scheme',
      'dark',
    )
  })
})
