import { expect, test } from './fixtures'
import { fillField, goto, mock, paths, selectOption } from './helpers'

test.describe('Expenses', () => {
  test('lists every bill with amount, category and payer', async ({ page }) => {
    await goto(page, paths.bills)

    await expect(page.getByRole('heading', { name: 'Expenses' })).toBeVisible()
    await expect(page.getByText(`Total ${mock.total}`)).toBeVisible()

    for (const bill of mock.bills) {
      const row = page
        .getByRole('listitem')
        .filter({ hasText: bill.title })
        .first()
      await expect(row).toContainText(bill.amount)
      await expect(row).toContainText(bill.category)
      await expect(row).toContainText(bill.payer)
    }
  })

  test('validates the title and the amount', async ({ page }) => {
    await goto(page, paths.bills)

    await fillField(page, 'Title', 'A')
    await expect(
      page.getByText('Title must be at least 2 characters'),
    ).toBeVisible()

    await fillField(page, 'Amount', '0')
    await expect(page.getByText('Amount must be greater than 0')).toBeVisible()

    await fillField(page, 'Amount', '1.001')
    await expect(
      page.getByText('Enter a valid amount with up to 2 decimal places'),
    ).toBeVisible()

    await fillField(page, 'Amount', 'Infinity')
    await expect(page.getByText('Amount must be greater than 0')).toBeVisible()

    await fillField(page, 'Amount', 'abc')
    await expect(page.getByText('Amount must be greater than 0')).toBeVisible()
  })

  test('adds an expense, updates the total and shows a confirmation', async ({
    page,
  }) => {
    await goto(page, paths.bills)

    await expect(page.getByRole('listitem')).toHaveCount(mock.bills.length)

    await fillField(page, 'Title', 'Coffee run')
    await fillField(page, 'Amount', '12.5')
    await selectOption(page, 'Payer', 'Carol')
    await fillField(page, 'Note', 'Morning brew')

    await page.getByRole('button', { name: 'Add expense' }).click()

    await expect(page.getByText('Added “Coffee run”.')).toBeVisible()
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Coffee run' }),
    ).toContainText('$12.50')
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Coffee run' }),
    ).toContainText('Carol')
    await expect(page.getByRole('listitem')).toHaveCount(mock.bills.length + 1)

    // Total = 1,820.00 + 12.50
    await expect(page.getByText('Total $1,832.50')).toBeVisible()

    // The form is reset for the next entry.
    await expect(page.getByLabel('Title')).toHaveValue('')
    await expect(page.getByLabel('Amount')).toHaveValue('')
  })

  test('accepts a category other than the default', async ({ page }) => {
    await goto(page, paths.bills)

    await fillField(page, 'Title', 'Museum pass')
    await fillField(page, 'Amount', '80')
    await selectOption(page, 'Category', 'Tickets')
    await page.getByRole('button', { name: 'Add expense' }).click()

    const row = page.getByRole('listitem').filter({ hasText: 'Museum pass' })
    await expect(row).toContainText('Tickets')
  })

  test('deletes a bill and recalculates the total', async ({ page }) => {
    await goto(page, paths.bills)

    await page
      .getByRole('button', { name: 'Delete expense Airport transfer' })
      .click()

    await expect(
      page.getByRole('listitem').filter({ hasText: 'Airport transfer' }),
    ).toHaveCount(0)
    // 1,820.00 - 120.00
    await expect(page.getByText('Total $1,700.00')).toBeVisible()
  })

  test('edits an existing expense and updates the total', async ({ page }) => {
    await goto(page, paths.bills)

    await page
      .getByRole('button', { name: 'Edit expense Airport transfer' })
      .click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Title').fill('Shuttle bus')
    await dialog.getByLabel('Amount').fill('150')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText('Updated “Shuttle bus”.')).toBeVisible()
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Shuttle bus' }),
    ).toContainText('$150.00')
    // 1,820.00 - 120.00 + 150.00
    await expect(page.getByText('Total $1,850.00')).toBeVisible()
  })
})

test('converts a percentage expense, reopens it and exports the report', async ({
  page,
}) => {
  await goto(page, paths.bills)
  await fillField(page, 'Title', 'Louvre tickets')
  await fillField(page, 'Amount', '20')
  await selectOption(page, 'Expense currency', 'EUR')
  await fillField(page, 'Exchange rate', '1.125')
  await selectOption(page, 'Split by', 'Percentages')
  await page.getByRole('checkbox', { name: 'Bob' }).check()
  await fillField(page, 'Bob %', '75')
  const submit = page.getByRole('button', { name: 'Add expense' })
  await submit.click()
  await expect(page.getByText(/Percentages must total/)).toBeVisible()
  await page.getByRole('checkbox', { name: 'Carol' }).check()
  await fillField(page, 'Carol %', '25')
  await submit.click()
  const row = page.getByRole('listitem').filter({ hasText: 'Louvre tickets' })
  await expect(row).toContainText('$22.50')
  await expect(row).toContainText('Bob 75%')
  await row.getByRole('button', { name: /Edit expense/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Amount')).toHaveValue('20')
  await expect(dialog.getByLabel('Exchange rate')).toHaveValue('1.125')
  await expect(dialog.getByLabel('Carol %')).toHaveValue('25')
  await page.keyboard.press('Escape')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export Excel' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('easyAA.xlsx')
  expect(await file.failure()).toBeNull()
  await page.emulateMedia({ media: 'print' })
  await page.evaluate(() => {
    window.print = () => {}
  })
  await page.getByRole('button', { name: 'Print / Save PDF' }).click()
  const report = page.locator('.expense-report')
  await expect(report).toBeVisible()
  await expect(report).toContainText('Louvre tickets')
  await expect(report).toContainText('Balances')
  const pdf = await page.pdf()
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  await expect(report).toBeHidden()
})
