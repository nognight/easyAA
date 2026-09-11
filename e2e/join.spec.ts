import { expect, test } from './fixtures'
import { fillField, goto, mock, paths } from './helpers'

test.describe('Join by invite code', () => {
  test('renders the invite code and a QR code for the link', async ({
    page,
  }) => {
    await goto(page, paths.join)

    await expect(
      page.getByRole('heading', { name: 'Join group' }),
    ).toBeVisible()
    await expect(page.getByText('Invite code')).toBeVisible()
    await expect(page.getByText(mock.group.inviteCode)).toBeVisible()

    const qr = page.getByRole('img', { name: 'Invite QR code' })
    await expect(qr).toBeVisible()
    await expect(qr).toHaveAttribute('src', /api\.qrserver\.com/)
    await expect(qr).toHaveAttribute('src', new RegExp(mock.group.inviteCode))

    // The stub image must actually decode — proves the QR slot is not a broken img.
    expect(
      await qr.evaluate((img) => (img as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0)
  })

  test('requires a display name of at least two characters', async ({
    page,
  }) => {
    await goto(page, paths.join)

    await fillField(page, 'Display name', 'A')

    await expect(
      page.getByText('Display name must be at least 2 characters'),
    ).toBeVisible()
  })

  test('joins the group as an anonymous member', async ({ page }) => {
    await goto(page, paths.join)

    await fillField(page, 'Display name', 'Zoe')
    await page.getByRole('button', { name: 'Join group' }).click()

    await expect(page).toHaveURL(new RegExp(`${paths.dashboard}$`))
    await expect(page.getByText(mock.members[0])).toBeVisible()
  })

  test('unknown invite codes still resolve to the join form', async ({
    page,
  }) => {
    await goto(page, '/join/ZZZ999')

    await expect(page.getByText('ZZZ999')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join group' })).toBeVisible()
  })
})
