import { expect, test } from './fixtures'
import { goto, mock, paths } from './helpers'

test.describe('Archived view', () => {
  test('explains that archived groups are read-only', async ({ page }) => {
    await goto(page, paths.archive)

    await expect(
      page.getByRole('heading', { name: 'Archived view' }),
    ).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('read-only')
    // No expense form in the archived view.
    await expect(page.getByRole('button', { name: 'Add expense' })).toHaveCount(
      0,
    )
  })

  test('keeps the full history accessible', async ({ page }) => {
    await goto(page, paths.archive)

    const table = page.getByRole('table')
    await expect(table).toBeVisible()
    await expect(
      table.getByRole('columnheader', { name: 'Amount' }),
    ).toBeVisible()

    for (const bill of mock.bills) {
      await expect(table.getByRole('cell', { name: bill.title })).toBeVisible()
      await expect(table.getByRole('cell', { name: bill.amount })).toBeVisible()
    }
  })
})
