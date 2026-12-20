import { expect, test } from 'vitest'
import { convertExpense } from '../shared/currency'
import { splitExpenses, validSplit } from '../shared/expenses'

test('weighted and percentage allocations preserve every cent alongside legacy bills', () => {
  const members = ['a', 'b', 'c'].map((id) => ({ id, name: id }))
  const bill = { payerId: 'a', amount: 0.01 }
  for (const mode of ['weights', 'percent'] as const) {
    const unit = mode === 'weights' ? 0.5 : 25
    const split = {
      mode,
      entries: [
        { memberId: 'c', weight: unit * 3 },
        { memberId: 'b', weight: unit },
      ],
    }
    expect(validSplit(split)).toBe(true)
    const result = splitExpenses(
      [bill, bill, { ...bill, amount: 1.02, split }],
      members,
    )
    expect(result.map((b) => b.share)).toEqual([0.01, 0.27, 0.76])
    expect(result.map((b) => b.net)).toEqual([1.03, -0.27, -0.76])
  }
})
test('conversion rounds half cents up and rejects invalid rates or amounts', () => {
  const exchange = { currency: 'EUR', original: 1, rate: 1.005 }
  expect(convertExpense(exchange)).toBe(1.01)
  for (const rate of [0, -1, NaN, Infinity, 0.000000001, 0.001])
    expect(() => convertExpense({ ...exchange, rate })).toThrow()
  expect(() => convertExpense({ ...exchange, original: 0.001 })).toThrow()
})
