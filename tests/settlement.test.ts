import { expect, test } from 'vitest'
import { mockBills, mockMembers } from '../src/data/mock'
import {
  computeBalances,
  computeSettlement,
  formatCurrency,
} from '../src/lib/settlement'

test('an uneven split allocates every cent and settles in full', () => {
  const members = mockMembers.slice(0, 3)
  const bills = [{ ...mockBills[0], payerId: members[0].id, amount: 10 }]
  const balances = computeBalances(bills, members)
  expect(balances.map((b) => b.share)).toEqual([3.34, 3.33, 3.33])
  expect(balances.map((b) => b.net)).toEqual([6.66, -3.33, -3.33])
  expect(computeSettlement(balances).transfers.map((t) => t.amount)).toEqual([
    3.33, 3.33,
  ])
})

test('departed payers retain credit unless the split is active-only', () => {
  const members = [
    mockMembers[0],
    { ...mockMembers[1], status: 'LEFT' as const },
  ]
  const bills = [{ ...mockBills[0], payerId: members[1].id, amount: 10 }]
  expect(computeBalances(bills, members).map((b) => b.net)).toEqual([-5, 5])
  expect(computeBalances(bills, members, true).map((b) => b.net)).toEqual([0])
})

test('unset currency stays symbol-free across languages', () => {
  for (const locale of ['en-US', 'zh-CN', 'ja-JP']) {
    expect(formatCurrency(1234.56, locale, null)).toBe('1,234.56')
  }
  expect(formatCurrency(1234, 'en-US', 'JPY')).toBe('¥1,234')
})
