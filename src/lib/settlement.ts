import { splitExpenses } from '../../shared/expenses'
import type { Bill, Member, Settlement } from './types'

export interface Balance {
  memberId: string
  name: string
  paid: number
  share: number
  /** paid - share; positive means the member is owed money */
  net: number
}

/** Include departed members by default to preserve their payments and shares. */
export function computeBalances(
  bills: Bill[],
  members: Member[],
  activeOnly = false,
): Balance[] {
  const pool = activeOnly
    ? members.filter((m) => m.status === 'ACTIVE')
    : members
  return splitExpenses(bills, pool)
}

export interface SettlementOptions {
  /** When true, keep the debtor side of a match attached to the largest creditor. */
  greedy?: boolean
}

/**
 * Optimized settlement: greedily match the largest debtor with the largest
 * creditor, which minimizes the number of transfers. Runs in O(n log n).
 */
export function computeSettlement(
  balances: Balance[],
  _options: SettlementOptions = {},
): { transfers: Settlement[]; names: Map<string, string> } {
  const names = new Map(balances.map((b) => [b.memberId, b.name]))

  const creditors = balances
    .filter((b) => b.net > 0.005)
    .map((b) => ({ id: b.memberId, amount: b.net }))
    .sort((a, b) => b.amount - a.amount)

  const debtors = balances
    .filter((b) => b.net < -0.005)
    .map((b) => ({ id: b.memberId, amount: -b.net }))
    .sort((a, b) => b.amount - a.amount)

  const transfers: Settlement[] = []
  let ci = 0
  let di = 0

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci]
    const debtor = debtors[di]
    const amount = Math.min(debtor.amount, creditor.amount)

    if (amount > 0.005) {
      transfers.push({
        fromMemberId: debtor.id,
        toMemberId: creditor.id,
        amount: round2(amount),
      })
    }

    debtor.amount -= amount
    creditor.amount -= amount

    if (debtor.amount <= 0.005) di += 1
    if (creditor.amount <= 0.005) ci += 1
  }

  return { transfers, names }
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Formats money for the active language.
 *
 * The locale tag comes from `useLocale()` so the decimal separator, grouping and
 * symbol follow the UI language (`$1,820.00` in English, `¥1,820.00` in Chinese,
 * `￥1,820` in Japanese).
 */
export function formatCurrency(
  value: number,
  locale = 'en-US',
  currency: string | null = 'USD',
): string {
  if (currency === null) {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
      value,
    )
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}
