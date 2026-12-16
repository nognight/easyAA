import { expect, test } from './fixtures'
import { fillField, goto, paths, selectOption } from './helpers'

test.describe('Create group', () => {
  test('rejects a group name shorter than three characters', async ({
    page,
  }) => {
    await goto(page, paths.createGroup)

    await fillField(page, 'Group name', 'AB')

    await expect(
      page.getByText('Group name must be at least 3 characters'),
    ).toBeVisible()
  })

  test('offers the supported currencies', async ({ page }) => {
    await goto(page, paths.createGroup)

    await page.getByRole('combobox', { name: 'Currency' }).click()

    for (const currency of ['USD', 'EUR', 'CNY', 'JPY', 'ISK']) {
      await expect(page.getByRole('option', { name: currency })).toBeVisible()
    }
  })

  test('locks the currency of a group with bills', async ({ page }) => {
    await goto(page, paths.dashboard)
    await page.getByRole('button', { name: 'Rename group' }).click()
    await expect(
      page.getByRole('combobox', { name: 'Currency' }),
    ).toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText(/Currency is locked/)).toBeVisible()
  })

  test('creates a group and opens its dashboard', async ({ page }) => {
    await goto(page, paths.createGroup)

    await fillField(page, 'Group name', 'Ski Weekend 2026')
    await selectOption(page, 'Currency', 'EUR')
    await expect(page.getByRole('combobox', { name: 'Currency' })).toHaveText(
      /EUR/,
    )

    await page.getByRole('button', { name: 'Create group' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.dashboard}$`))
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  })
})
