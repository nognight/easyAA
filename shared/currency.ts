import { isValidAmount } from './expenses'

export const GROUP_CURRENCIES = ['USD', 'EUR', 'CNY', 'JPY', 'ISK'] as const
export const DEFAULT_GROUP_CURRENCY = 'USD'

export function normalizeCurrency(currency: string): string {
  const code = currency.trim().toUpperCase()
  if (!GROUP_CURRENCIES.some((supported) => supported === code)) {
    throw new Error('Unsupported group currency')
  }
  return code
}

export type Exchange = { currency: string; original: number; rate: number }

/** Rate is group currency per source unit. Round once, half up, in cents. */
export function convertExpense({ original, rate }: Exchange) {
  const scale = 100_000_000
  const units = Math.round(rate * scale)
  if (
    !isValidAmount(original) ||
    !Number.isSafeInteger(units) ||
    units <= 0 ||
    units / scale !== rate
  )
    throw new Error('Invalid amount or exchange rate')
  const cents =
    (BigInt(Math.round(original * 100)) * BigInt(units) + 50000000n) /
    100000000n
  const amount = Number(cents) / 100
  if (!isValidAmount(amount) || BigInt(Math.round(amount * 100)) !== cents)
    throw new Error('Invalid converted amount')
  return amount
}
