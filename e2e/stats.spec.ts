import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

test.describe('Analytics', () => {
  test('renders the headline numbers', async ({ page }) => {
    await goto(page, paths.stats)

    await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible()
    await expect(page.getByText('Total expenses')).toBeVisible()
    await expect(page.getByText(mock.total)).toBeVisible()
    await expect(page.getByText('Average per person')).toBeVisible()
    await expect(page.getByText(mock.sharePerPerson)).toBeVisible()
  })

  test('renders the pie, line and bar charts', async ({ page }) => {
    await goto(page, paths.stats)

    await expect(
      page.getByRole('heading', { name: 'Category breakdown' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Daily expense trend' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Member contribution' }),
    ).toBeVisible()

    // MUI X charts draw into a sized SVG surface.
    const surfaces = page.locator('svg.MuiChartsSurface-root')
    await expect(surfaces).toHaveCount(3)
    for (let index = 0; index < 3; index += 1) {
      const box = await surfaces.nth(index).boundingBox()
      expect(box?.width ?? 0).toBeGreaterThan(100)
      expect(box?.height ?? 0).toBeGreaterThan(100)
    }
  })

  test('labels every category and member', async ({ page }) => {
    await goto(page, paths.stats)

    for (const category of [
      'Transportation',
      'Accommodation',
      'Food & Drinks',
      'Tickets',
    ]) {
      await expect(
        page.getByText(category, { exact: true }).first(),
      ).toBeVisible()
    }
    for (const member of mock.members) {
      await expect(
        page.getByText(member, { exact: true }).first(),
      ).toBeVisible()
    }
  })
})
