import { expect, test } from 'vitest'
import { parseReceipt } from '../src/lib/receipt'

test('selects the final total over subtotal, cash and change', () => {
  expect(
    parseReceipt(
      'RECEIPT\nOak Cafe\n12/09/2026\nSubtotal $12.00\nTax $1.50\nTOTAL $13.50\nCash $20.00\nChange $6.50',
    ),
  ).toEqual({
    title: 'Oak Cafe',
    amount: '13.50',
    billDate: '2026-12-09',
  })
})

test('recognizes Japanese and Chinese labels and full-width digits', () => {
  expect(
    parseReceipt('東京食堂\n2026年3月2日\n小計 1000\n合 計 ￥１,１００円'),
  ).toEqual({
    title: '東京食堂',
    amount: '1100',
    billDate: '2026-03-02',
  })
  expect(parseReceipt('咖啡店\n合计 88元\n实付\n¥78.50').amount).toBe('78.50')
})

test('leaves missing or invalid data for manual entry', () => {
  expect(
    parseReceipt('2026-02-30\nSubtotal $7.00\nTOTAL -$2.00\nChange $2.00'),
  ).toEqual({})
})
