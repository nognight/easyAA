import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

test.describe('Home page', () => {
  test('renders the hero, feature highlights and shell chrome', async ({
    page,
  }) => {
    await goto(page, paths.home)

    await expect(
      page.getByRole('heading', {
        name: 'Group expense sharing, minus the spreadsheet',
      }),
    ).toBeVisible()

    for (const title of [
      'Instant group setup',
      'QR code invitation',
      'Automatic AA split',
      'Optimized settlement',
    ]) {
      await expect(page.getByText(title, { exact: true })).toBeVisible()
    }

    // App shell: brand, primary nav and footer.
    await expect(page.getByRole('banner').getByText('EasyAA')).toBeVisible()
    await expect(
      page.getByText(/group expense sharing with automatic AA split/i),
    ).toBeVisible()
  })

  test('shows demo data through the dashboard, charts and bill links', async ({
    page,
  }) => {
    await goto(page, paths.home)

    await expect(page.getByRole('link', { name: 'Create group' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Open demo dashboard' }),
    ).toBeVisible()

    await page.getByRole('link', { name: 'Open demo dashboard' }).click()
    await expect(page).toHaveURL(new RegExp(`${paths.dashboard}$`))
    await expect(page.getByText(mock.total)).toBeVisible()
  })

  test('navigates to the create-group form', async ({ page }) => {
    await goto(page, paths.home)

    await page.getByRole('link', { name: 'Create group' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.createGroup}$`))
    await expect(
      page.getByRole('heading', { name: 'Create group' }),
    ).toBeVisible()
  })

  test('navigates to the join page from the demo invite button', async ({
    page,
  }) => {
    await goto(page, paths.home)

    await page.getByRole('link', { name: 'Join demo group' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.join}$`))
    await expect(
      page.getByRole('heading', { name: 'Join group' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: mock.group.inviteCode }),
    ).toBeVisible()
  })
})
