import { expect, test } from './fixtures'
import { fillField, goto, mock, paths } from './helpers'

test.describe('Login', () => {
  test('validates the email format', async ({ page }) => {
    await goto(page, paths.login)

    await fillField(page, 'Email', 'not-an-email')

    await expect(page.getByText('Enter a valid email address')).toBeVisible()

    await fillField(page, 'Email', 'owner@example.com')
    await expect(page.getByText('Enter a valid email address')).toBeHidden()
  })

  test('validates the password length', async ({ page }) => {
    await goto(page, paths.login)

    await fillField(page, 'Password', '123')
    await expect(
      page.getByText('Password must be at least 6 characters'),
    ).toBeVisible()

    await fillField(page, 'Password', 'secret123')
    await expect(
      page.getByText('Password must be at least 6 characters'),
    ).toBeHidden()
  })

  test('keeps the submit button disabled while the form is invalid', async ({ page }) => {
    await goto(page, paths.login)

    const submit = page.getByRole('button', { name: 'Sign in' })

    await fillField(page, 'Email', 'broken@')
    await fillField(page, 'Password', '123')
    await expect(submit).toBeDisabled()

    await fillField(page, 'Email', 'owner@example.com')
    await fillField(page, 'Password', 'secret123')
    await expect(submit).toBeEnabled()
  })

  test('signs in and lands on the group dashboard', async ({ page }) => {
    await goto(page, paths.login)

    await fillField(page, 'Email', 'owner@example.com')
    await fillField(page, 'Password', 'secret123')
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.dashboard}$`))
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
    await expect(page.getByText(mock.group.name).first()).toBeVisible()
  })

  test('tells the user the form is a demo', async ({ page }) => {
    await goto(page, paths.login)

    await expect(
      page.getByText('Demo form — no backend connected yet.'),
    ).toBeVisible()
  })
})
