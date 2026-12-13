import { isValidAmount } from '../../shared/expenses'

export interface Receipt {
  title?: string
  amount?: string
  billDate?: string
}

function receiptDate(text: string) {
  const iso = text.match(
    /\b(20\d{2})[-/.年]\s*(\d{1,2})[-/.月]\s*(\d{1,2})(?!\d)/,
  )
  const us = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/)
  const [, year, month, day] = iso ?? ['', us?.[3], us?.[1], us?.[2]]
  if (!year || !month || !day) return
  const date = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  if (
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date)
  )
    return date
}

const totalLabel =
  /\b(?:grand\s+total|total(?:\s+due)?|amount\s+(?:paid|due)|balance\s+due)\b|合計|合计|総計|实付|应付|お支払/i
const excluded =
  /sub\s*total|total\s+(?:tax|items?|savings)|change|discount|小計|小计|釣|找零/i

export function parseReceipt(text: string): Receipt {
  const lines = text
    .normalize('NFKC')
    .split(/\r?\n/)
    .map((line) =>
      line.trim().replace(/(?<=\p{Script=Han})\s+(?=\p{Script=Han})/gu, ''),
    )
    .filter(Boolean)
  const title = lines
    .slice(0, 5)
    .find(
      (line) =>
        line.length >= 2 &&
        line.length <= 70 &&
        /\p{L}/u.test(line) &&
        !/\d{3}|receipt|invoice|^date\b|^tel\b|レシート|領収書|收据|小票/i.test(
          line,
        ) &&
        !totalLabel.test(line) &&
        !excluded.test(line),
    )
  let amount: string | undefined
  let best = 0
  for (const [index, line] of lines.entries()) {
    if (excluded.test(line)) continue
    const label = totalLabel.exec(line)
    const value = label
      ? line.slice(label.index + label[0].length).trim() ||
        lines[index + 1] ||
        ''
      : line
    const match = value.match(
      /(?:^|\s|[:$¥€£])\s*(\d{1,3}(?:,\d{3})+|\d+)([.,]\d{2})?\s*(?:円|元|USD|CNY|JPY)?$/i,
    )
    if (!match || /[-−]\s*[$¥€£]?\s*\d/.test(value)) continue
    const score = label
      ? 2
      : /^\s*[$¥€£]/.test(value) && index === lines.length - 1
        ? 1
        : 0
    const candidate =
      match[1].replaceAll(',', '') + (match[2]?.replace(',', '.') ?? '')
    if (score && score >= best && isValidAmount(Number(candidate))) {
      amount = candidate
      best = score
    }
  }
  return { title, amount, billDate: receiptDate(lines.join('\n')) }
}
