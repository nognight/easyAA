import { expect, test } from './fixtures'
import { goto, paths, selectOption } from './helpers'

test.describe('Audit log', () => {
  test('renders retention notice and recent group actions', async ({
    page,
  }) => {
    await goto(page, paths.audit)

    await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('14 days')

    const table = page.getByRole('table')
    await expect(table).toBeVisible()
    await expect(table.getByText('group.create')).toBeVisible()
    await expect(table.getByText('bill.create').first()).toBeVisible()
  })

  test('filters audit entries by actor and action', async ({ page }) => {
    await goto(page, paths.audit)

    await selectOption(page, 'Actor', 'Member')
    const table = page.getByRole('table')
    await expect(table.getByText('member.join')).toBeVisible()
    await expect(table.getByText('group.create')).toHaveCount(0)

    await selectOption(page, 'Action', 'member.join')
    await expect(table.locator('tbody tr')).toHaveCount(1)
  })
})
