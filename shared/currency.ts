export const GROUP_CURRENCIES = ['USD', 'EUR', 'CNY', 'JPY', 'ISK'] as const
export const DEFAULT_GROUP_CURRENCY = 'USD'

export function normalizeCurrency(currency: string): string {
  const code = currency.trim().toUpperCase()
  if (!GROUP_CURRENCIES.some((supported) => supported === code)) {
    throw new Error('Unsupported group currency')
  }
  return code
}
