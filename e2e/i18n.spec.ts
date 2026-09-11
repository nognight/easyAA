import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

/**
 * The app ships three languages — English, Simplified Chinese and Japanese —
 * through i18next (`src/i18n`). These specs drive the toolbar switcher and check
 * that the copy, the `<html lang>` attribute and the number formatting all
 * follow, including across a reload.
 *
 * The toolbar button's accessible name is itself translated (`Language` /
 * `语言` / `言語`), so the helper matches whichever label is on screen.
 */

/** Switches the UI language through the toolbar menu. */
async function switchTo(page: Page, menuItem: string): Promise<void> {
  await page.getByRole('button', { name: /^(Language|语言|言語)$/ }).click()
  await page.getByRole('menuitem', { name: menuItem }).click()
}

test.describe('Language switcher', () => {
  test('defaults to English and exposes all three languages', async ({
    page,
  }) => {
    await goto(page, paths.home)

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(
      page.getByRole('heading', {
        name: 'Group expense sharing, minus the spreadsheet',
      }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Language' }).click()
    for (const language of ['English', '中文', '日本語']) {
      await expect(page.getByRole('menuitem', { name: language })).toBeVisible()
    }
  })

  test('switches to Chinese and translates the shell and dashboard', async ({
    page,
  }) => {
    await goto(page, paths.dashboard)

    await switchTo(page, '中文')

    await expect(page.locator('html')).toHaveAttribute('lang', 'zh')
    await expect(page.getByRole('heading', { name: '总览' })).toBeVisible()
    // Nav and stat labels, matched exactly so the page subtitle does not collide.
    await expect(
      page.getByRole('link', { name: '结算', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('总支出', { exact: true })).toBeVisible()
    await expect(page.getByText('6 笔账单', { exact: true })).toBeVisible()
    await expect(page.getByText('AA 平均份额', { exact: true })).toBeVisible()
    // Category labels are translated too.
    await expect(page.getByText(/餐饮 · 2026-08-05/)).toBeVisible()
    // Currency formatting follows the language (CNY): same figure, `zh-CN` glyphs.
    await expect(page.getByText('¥1,820.00').first()).toBeVisible()
  })

  test('switches to Japanese and keeps the money format intact', async ({
    page,
  }) => {
    await goto(page, paths.settlement)

    await switchTo(page, '日本語')

    await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
    await expect(page.getByRole('heading', { name: '精算' })).toBeVisible()
    await expect(
      page.getByText('最適な送金プラン', { exact: true }),
    ).toBeVisible()
    // Same three transfers, formatted for `ja-JP`.
    await expect(page.getByText('￥368.6', { exact: true })).toBeVisible()
  })

  test('applies the saved language before the first paint and survives reload', async ({
    page,
  }) => {
    await goto(page, paths.home)

    await switchTo(page, '中文')
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh')

    expect(await page.evaluate(() => localStorage.getItem('i18nextLng'))).toBe(
      'zh',
    )

    await page.reload()

    // The inline script in `index.html` resolves the language before React
    // mounts, so the attribute is right from the first paint.
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh')
    await expect(
      page.getByRole('heading', { name: '群组记账，告别表格' }),
    ).toBeVisible()
  })

  test('keeps the demo data and invite code untranslated', async ({ page }) => {
    await goto(page, paths.dashboard)

    await switchTo(page, '日本語')

    // Dataset values are data, not copy.
    await expect(page.getByText(mock.group.name).first()).toBeVisible()
    await expect(page.getByText(mock.group.inviteCode)).toBeVisible()
    await expect(page.getByText('招待コード').first()).toBeVisible()
    await expect(page.getByText('/join/ABC123')).toBeVisible()
  })
})
