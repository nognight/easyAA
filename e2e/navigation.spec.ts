import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

test.describe('App shell navigation', () => {
  test('exposes the group sections in the top bar', async ({ page }) => {
    await goto(page, paths.home)

    const nav = page.getByRole('banner')
    for (const label of [
      'Home',
      'Group',
      'Bills',
      'Stats',
      'Settlement',
      'Members',
    ]) {
      await expect(
        nav.getByRole('link', { name: label, exact: true }),
      ).toBeVisible()
    }
  })

  test('switches between group sub-routes', async ({ page }) => {
    const cases = [
      { label: 'Bills', heading: 'Expenses', path: paths.bills },
      { label: 'Stats', heading: 'Analytics', path: paths.stats },
      { label: 'Settlement', heading: 'Settlement', path: paths.settlement },
      { label: 'Members', heading: 'Members', path: paths.members },
    ] as const

    await goto(page, paths.dashboard)

    for (const entry of cases) {
      await page.getByRole('tab', { name: entry.label }).click()
      await expect(page).toHaveURL(new RegExp(`${entry.path}$`))
      await expect(
        page.getByRole('heading', { name: entry.heading }),
      ).toBeVisible()
    }
  })

  test('navigates through the group tabs including the archive', async ({
    page,
  }) => {
    await goto(page, paths.dashboard)

    await page.getByRole('tab', { name: 'Archive' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.archive}$`))
    await expect(
      page.getByRole('heading', { name: 'Archived view' }),
    ).toBeVisible()
  })

  test('marks the active section on the group tabs', async ({ page }) => {
    await goto(page, paths.bills)

    await expect(page.getByRole('tab', { name: 'Bills' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByRole('tab', { name: 'Stats' })).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  test('keeps the group invite code reachable from every screen', async ({
    page,
  }) => {
    await goto(page, paths.settlement)

    await expect(page.getByText(mock.group.inviteCode)).toBeVisible()
    await page.getByRole('link', { name: 'Invite by QR' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.join}$`))
  })
})
