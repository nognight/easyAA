import { expect, test } from './fixtures'
import { fillField, goto, mock, paths } from './helpers'

test.describe('Members', () => {
  test('lists every member with join date and status', async ({ page }) => {
    await goto(page, paths.members)

    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible()

    for (const name of mock.members) {
      const row = page.getByRole('listitem').filter({ hasText: name }).first()
      await expect(row).toContainText(/Joined 2026-08-0/)
      await expect(row).toContainText('ACTIVE')
    }
  })

  test('validates the display name before adding a member', async ({
    page,
  }) => {
    await goto(page, paths.members)

    await fillField(page, 'Display name', 'X')
    await expect(
      page.getByText('Name must be at least 2 characters'),
    ).toBeVisible()

    await fillField(page, 'Display name', 'Erin')
    await expect(
      page.getByText('Name must be at least 2 characters'),
    ).toBeHidden()
    await expect(page.getByRole('button', { name: 'Add member' })).toBeEnabled()
  })

  test('resets the form after a member is submitted', async ({ page }) => {
    await goto(page, paths.members)

    await fillField(page, 'Display name', 'Erin')
    await page.getByRole('button', { name: 'Add member' }).click()

    await expect(page.getByLabel('Display name')).toHaveValue('')
  })
})
