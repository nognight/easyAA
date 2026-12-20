import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useTranslation } from '~/i18n/useTranslation'
import { categoryLabel } from '~/lib/categoryLabel'
import { useGroupData } from '~/lib/groupContext'
import type { Bill, Member } from '~/lib/types'

export function splitDescription(
  bill: Bill,
  members: Member[],
  t: ReturnType<typeof useTranslation>['t'],
) {
  const { split } = bill
  if (!split) return t('bills.everyone')
  return (
    t(`bills.${split.mode}`) +
    ': ' +
    split.entries
      .map(({ memberId, weight }) => {
        const name = members.find((m) => m.id === memberId)?.name ?? '—'
        return split.mode === 'selected'
          ? name
          : `${name} ${weight}${split.mode === 'percent' ? '%' : ''}`
      })
      .join(', ')
  )
}

export function ExpenseExports() {
  const { t } = useTranslation()
  const { bills, balances, members, memberNames, currency, group } =
    useGroupData()
  const [error, setError] = useState(false)
  const [printing, setPrinting] = useState(false)
  function report() {
    const expenses = [
      [
        t('bills.date'),
        t('bills.titleLabel'),
        t('bills.category'),
        t('bills.payer'),
        `${t('bills.amount')} ${currency ?? ''}`,
        t('bills.original'),
        t('bills.currency'),
        t('bills.rate'),
        t('bills.split'),
        t('bills.note'),
      ],
      ...bills.map((b) => [
        b.billDate,
        b.title,
        categoryLabel(t, b.category),
        memberNames.get(b.payerId),
        b.amount,
        b.exchange?.original,
        b.exchange?.currency,
        b.exchange?.rate,
        splitDescription(b, members, t),
        b.note,
      ]),
    ]
    const totals = [
      [
        t('settlement.columnMember'),
        t('settlement.columnPaid'),
        t('settlement.columnShare'),
        t('settlement.columnNet'),
      ],
      ...balances.map((b) => [b.name, b.paid, b.share, b.net]),
    ]
    return [
      { sheet: t('bills.title'), data: expenses },
      { sheet: t('settlement.balances'), data: totals },
    ]
  }
  async function excel() {
    setError(false)
    try {
      const { default: write } = await import('write-excel-file/browser')
      await write(
        report().map(({ sheet, data }) => ({
          sheet,
          data,
          columns: data[0].map(() => ({ width: 22 })),
        })),
      ).toFile('easyAA.xlsx')
    } catch {
      setError(true)
    }
  }
  function print() {
    flushSync(() => setPrinting(true))
    window.addEventListener('afterprint', () => setPrinting(false), {
      once: true,
    })
    window.print()
  }
  return (
    <>
      <Button size="small" onClick={excel}>
        {t('bills.exportExcel')}
      </Button>
      <Button size="small" onClick={print}>
        {t('bills.print')}
      </Button>
      {error && <Alert severity="error">{t('common.genericError')}</Alert>}
      {printing &&
        createPortal(
          <section className="expense-report">
            <h1>
              {group?.name} {currency}
            </h1>
            {report().map(({ sheet, data: [header, ...rows] }) => (
              <table key={sheet}>
                <caption>{sheet}</caption>
                <thead>
                  <tr>
                    {header.map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={
                        sheet === t('bills.title')
                          ? bills[i].id
                          : balances[i].memberId
                      }
                    >
                      {row.map((value, j) => (
                        <td key={header[j]}>{value}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </section>,
          document.body,
        )}
    </>
  )
}
