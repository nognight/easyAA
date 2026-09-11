import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

test.describe('Group dashboard', () => {
  test('shows the group header with invite code', async ({ page }) => {
    await goto(page, paths.dashboard)

    await expect(
      page.getByRole('heading', { name: mock.group.name }),
    ).toBeVisible()
    await expect(page.getByText('ACTIVE', { exact: true })).toBeVisible()
    await expect(page.getByText(/Invite code/)).toBeVisible()
    await expect(page.getByText(mock.group.inviteCode)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Invite by QR' })).toBeVisible()
  })

  test('summarises totals, headcount and AA share', async ({ page }) => {
    await goto(page, paths.dashboard)

    await expect(page.getByText('TOTAL EXPENSES')).toBeVisible()
    await expect(page.getByText(mock.total)).toBeVisible()
    await expect(page.getByText(`${mock.totalBills} bills`)).toBeVisible()
    await expect(page.getByText(mock.sharePerPerson)).toBeVisible()
    await expect(page.getByText('Equal (AA) share')).toBeVisible()
    await expect(page.getByText('Spending days')).toBeVisible()
    await expect(page.getByText('4', { exact: true }).first()).toBeVisible()
  })

  test('lists the most recent expenses', async ({ page }) => {
    await goto(page, paths.dashboard)

    await expect(page.getByText('Recent expenses')).toBeVisible()
    // The four newest bills, newest first.
    for (const bill of mock.bills.slice(-4).reverse()) {
      await expect(page.getByText(bill.title, { exact: true })).toBeVisible()
    }
  })

  test('lists net balances per member with sign and colour', async ({
    page,
  }) => {
    await goto(page, paths.dashboard)

    await expect(page.getByText('Net balances')).toBeVisible()

    for (const [name, net] of Object.entries(mock.balances)) {
      const row = page.getByRole('listitem').filter({ hasText: name }).first()
      await expect(row).toContainText(net)
    }

    const bob = page.getByRole('listitem').filter({ hasText: 'Bob' }).first()
    await expect(bob.locator('.MuiTypography-root').last()).toHaveCSS(
      'color',
      'rgb(46, 125, 50)',
    )
  })

  test('links to settlement and the expense form', async ({ page }) => {
    await goto(page, paths.dashboard)

    await page.getByRole('link', { name: 'Settle up' }).click()
    await expect(page).toHaveURL(new RegExp(`${paths.settlement}$`))

    await goto(page, paths.dashboard)
    await page.getByRole('link', { name: 'Add expense' }).click()
    await expect(page).toHaveURL(new RegExp(`${paths.bills}$`))
    await expect(page.getByRole('heading', { name: 'Expenses' })).toBeVisible()
  })
})
