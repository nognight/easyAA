import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

test.describe('Settlement', () => {
  test('shows the equal-split summary', async ({ page }) => {
    await goto(page, paths.settlement)

    await expect(
      page.getByRole('heading', { name: 'Settlement' }),
    ).toBeVisible()
    await expect(
      page.getByText(`Equal split across 4 members · total ${mock.total}`),
    ).toBeVisible()
  })

  test('renders the balances table on desktop', async ({ page }) => {
    await goto(page, paths.settlement)

    const table = page.getByRole('table').first()
    await expect(table).toBeVisible()

    const headers = table.locator('thead th')
    await expect(headers).toHaveCount(4)
    await expect(
      table.getByRole('columnheader', { name: 'Member' }),
    ).toBeVisible()
    await expect(table.getByRole('columnheader', { name: 'Net' })).toBeVisible()

    for (const [name, net] of Object.entries(mock.balances)) {
      const row = table.locator('tbody tr').filter({ hasText: name })
      await expect(row).toContainText(mock.sharePerPerson)
      await expect(row).toContainText(net)
    }
  })

  test('lists the fewest possible transfers', async ({ page }) => {
    await goto(page, paths.settlement)

    await expect(page.getByText('Optimized transfers')).toBeVisible()
    await expect(
      page.getByText('3 transfers — the fewest needed to settle all balances.'),
    ).toBeVisible()

    for (const transfer of mock.transfers) {
      const row = page
        .locator('div')
        .filter({
          hasText: new RegExp(
            `^${transfer.from}\\s*→?\\s*${transfer.to}\\s*\\${transfer.amount}$`,
          ),
        })
        .last()
      await expect(row).toBeVisible()
    }
  })

  test('keeps the transfer list visible on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await goto(page, paths.settlement)

    // The table collapses into a dialog on phones; the transfer list stays.
    const balancesTable = page.getByRole('table').first()
    await expect(balancesTable).toBeHidden()

    await page.getByRole('button', { name: 'View balances' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByRole('dialog').getByRole('table')).toBeVisible()

    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Close' })
      .last()
      .click()
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('saves a settlement plan and marks a transfer settled', async ({
    page,
  }) => {
    await goto(page, paths.settlement)

    await page.getByRole('button', { name: 'Save settlement plan' }).click()
    await expect(
      page.getByText('Saved settlement plan with 3 transfers.'),
    ).toBeVisible()
    await expect(page.getByText('Tracked transfers')).toBeVisible()

    const markButtons = page.getByRole('button', { name: 'Mark settled' })
    await expect(markButtons).toHaveCount(3)
    await markButtons.first().click()

    await expect(page.getByText('SETTLED', { exact: true })).toHaveCount(1)
    await expect(markButtons).toHaveCount(2)
  })
})
