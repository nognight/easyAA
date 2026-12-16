import type { Page } from '@playwright/test'
import { expect } from './fixtures'

/** Demo dataset from `src/data/mock.ts`, used to assert rendered values. */
export const mock = {
  group: { name: 'Iceland Trip 2026', inviteCode: 'ABC123', groupId: 'grp_1' },
  members: ['Alice', 'Bob', 'Carol', 'Dave'],
  bills: [
    {
      title: 'Airport transfer',
      amount: '$120.00',
      category: 'Transportation',
      payer: 'Alice',
    },
    {
      title: 'Guesthouse 3 nights',
      amount: '$960.00',
      category: 'Accommodation',
      payer: 'Bob',
    },
    {
      title: 'Groceries',
      amount: '$86.40',
      category: 'Food & Drinks',
      payer: 'Carol',
    },
    {
      title: 'Blue Lagoon tickets',
      amount: '$300.00',
      category: 'Tickets',
      payer: 'Alice',
    },
    {
      title: 'Rental car fuel',
      amount: '$143.60',
      category: 'Transportation',
      payer: 'Dave',
    },
    {
      title: 'Group dinner',
      amount: '$210.00',
      category: 'Food & Drinks',
      payer: 'Bob',
    },
  ],
  total: '$1,820.00',
  totalBills: 6,
  sharePerPerson: '$455.00',
  balances: {
    Alice: '-$35.00',
    Bob: '+$715.00',
    Carol: '-$368.60',
    Dave: '-$311.40',
  },
  transfers: [
    { from: 'Carol', to: 'Bob', amount: '$368.60' },
    { from: 'Dave', to: 'Bob', amount: '$311.40' },
    { from: 'Alice', to: 'Bob', amount: '$35.00' },
  ],
} as const

export const paths = {
  home: '/',
  login: '/login',
  createGroup: '/group/create',
  dashboard: `/group/${mock.group.groupId}`,
  bills: `/group/${mock.group.groupId}/bills`,
  stats: `/group/${mock.group.groupId}/stats`,
  settlement: `/group/${mock.group.groupId}/settlement`,
  members: `/group/${mock.group.groupId}/members`,
  archive: `/group/${mock.group.groupId}/archive`,
  audit: `/group/${mock.group.groupId}/audit`,
  join: `/join/${mock.group.inviteCode}`,
} as const

/** Navigate and wait until the router has rendered the page. */
export async function goto(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await page.waitForLoadState('domcontentloaded')
  await expect(page.locator('#root')).toBeVisible()
}

/** Total document width versus the viewport — the responsive-layout smoke test. */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
}

/** MUI `TextField select`: open the listbox and pick an option. */
export async function selectOption(
  page: Page,
  fieldLabel: string,
  optionLabel: string,
): Promise<void> {
  await page.getByRole('combobox', { name: fieldLabel }).click()
  await page.getByRole('option', { name: optionLabel, exact: true }).click()
}

/** Fill a MUI text field (label associated through `htmlFor`), then blur it. */
export async function fillField(
  page: Page,
  label: string,
  value: string,
): Promise<void> {
  const field = page.getByLabel(label)
  await field.fill(value)
  await field.blur()
}
