import { expect, test } from '../fixtures'
import { goto, horizontalOverflow, mock, paths } from '../helpers'

const screens = [
  { name: 'home', path: paths.home },
  { name: 'login', path: paths.login },
  { name: 'create group', path: paths.createGroup },
  { name: 'join', path: paths.join },
  { name: 'dashboard', path: paths.dashboard },
  { name: 'bills', path: paths.bills },
  { name: 'stats', path: paths.stats },
  { name: 'settlement', path: paths.settlement },
  { name: 'members', path: paths.members },
  { name: 'archive', path: paths.archive },
  { name: 'audit', path: paths.audit },
] as const

test.describe('Mobile layout', () => {
  test('stays on a 320px viewport without side scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })

    for (const screen of screens) {
      await goto(page, screen.path)
      const overflow = await horizontalOverflow(page)
      expect(
        overflow,
        `${screen.name} overflows by ${overflow}px`,
      ).toBeLessThanOrEqual(0)
    }
  })

  test('opens the navigation drawer on phones', async ({ page }) => {
    await goto(page, paths.dashboard)

    // Inline nav is desktop-only.
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Home', exact: true }),
    ).toHaveCount(0)

    await page.getByRole('button', { name: 'Open navigation' }).click()
    const drawer = page.getByRole('presentation')
    await expect(drawer).toBeVisible()

    await drawer.getByRole('link', { name: 'Settlement' }).click()
    await expect(page).toHaveURL(new RegExp(`${paths.settlement}$`))
    await expect(drawer).toBeHidden()
  })

  test('stacks the settlement table behind a dialog', async ({ page }) => {
    await goto(page, paths.settlement)

    await expect(page.getByText('Optimized transfers')).toBeVisible()
    await expect(page.getByRole('table')).toBeHidden()

    await page.getByRole('button', { name: 'View balances' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).last().click()
    await expect(dialog).toBeHidden()
  })

  test('renders the archived bills as stacked cards', async ({ page }) => {
    await goto(page, paths.archive)

    // The table variant is hidden and the stacked cards carry the data instead.
    const stacked = page
      .getByRole('paragraph')
      .filter({ hasText: mock.bills[0].title })
    await expect(stacked).toBeVisible()
    await expect(stacked.locator('..')).toContainText(mock.bills[0].amount)

    for (const bill of mock.bills) {
      await expect(
        page.getByRole('paragraph').filter({ hasText: bill.title }),
      ).toBeVisible()
    }
  })

  test('keeps adding an expense usable on a small screen', async ({ page }) => {
    await goto(page, paths.bills)

    await page.getByLabel('Title').fill('Taxi')
    await page.getByLabel('Amount').fill('25')
    await page.getByRole('button', { name: 'Add expense' }).click()

    await expect(
      page.getByRole('listitem').filter({ hasText: 'Taxi' }),
    ).toBeVisible()
    await expect(page.getByText('Total $1,845.00')).toBeVisible()
  })
})

test('receipt scanner recovers from an unreadable photo without changing the expense', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await goto(page, paths.bills)
  await page.getByLabel('Amount').fill('12')
  await page.getByRole('button', { name: 'Scan receipt' }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'broken.png',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid'),
  })
  await expect(page.getByRole('alert')).toContainText('Could not read')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByLabel('Amount')).toHaveValue('12')
})
