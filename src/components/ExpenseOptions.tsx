import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { useTranslation } from '~/i18n/useTranslation'
import type { Bill, Member } from '~/lib/types'
import { convertExpense, GROUP_CURRENCIES } from '../../shared/currency'
import { type Split, validSplit } from '../../shared/expenses'

type Options = {
  source: string
  rate: string
  mode: Split['mode'] | 'everyone'
  weights: Record<string, string>
}

export function initialOptions(bill?: Bill): Options {
  return {
    source: bill?.exchange?.currency ?? '',
    rate: String(bill?.exchange?.rate ?? ''),
    mode: bill?.split?.mode ?? 'everyone',
    weights: Object.fromEntries(
      bill?.split?.entries.map((e) => [e.memberId, String(e.weight)]) ?? [],
    ),
  }
}

export function expenseValues(
  options: Options,
  original: number,
  currency: string | null,
  t: ReturnType<typeof useTranslation>['t'],
) {
  const { source, mode, weights } = options
  const split =
    mode === 'everyone'
      ? null
      : {
          mode,
          entries: Object.entries(weights).map(([memberId, value]) => ({
            memberId,
            weight: mode === 'selected' ? 1 : Number(value),
          })),
        }
  if (split && !validSplit(split)) throw new Error(t('bills.badSplit'))
  if (!source || source === currency)
    return { amount: original, split, exchange: null }
  const exchange = { currency: source, original, rate: Number(options.rate) }
  try {
    return { amount: convertExpense(exchange), split, exchange }
  } catch {
    throw new Error(t('bills.badRate'))
  }
}

export function ExpenseOptions({
  value,
  onChange,
  members,
  currency,
  original,
}: {
  value: Options
  onChange: (value: Options) => void
  members: Member[]
  currency: string | null
  original: string
}) {
  const { t } = useTranslation()
  const { mode, weights, source, rate } = value
  const foreign = source && source !== currency
  let preview = ''
  if (foreign && rate && original) {
    try {
      preview =
        convertExpense({
          original: Number(original),
          rate: Number(rate),
          currency: source,
        }).toFixed(2) +
        ' ' +
        currency
    } catch {
      preview = t('bills.badRate')
    }
  }
  return (
    <>
      {currency && (
        <TextField
          select
          fullWidth
          size="small"
          label={t('bills.currency')}
          value={source || currency}
          onChange={(e) =>
            onChange({
              ...value,
              source: e.target.value === currency ? '' : e.target.value,
              rate: '',
            })
          }
        >
          {GROUP_CURRENCIES.map((code) => (
            <MenuItem key={code} value={code}>
              {code}
            </MenuItem>
          ))}
        </TextField>
      )}
      {foreign && (
        <TextField
          fullWidth
          size="small"
          label={`${t('bills.rate')} (${currency} / ${source})`}
          value={rate}
          helperText={preview || `1 ${source} = ? ${currency}`}
          type="number"
          slotProps={{ htmlInput: { step: 'any' } }}
          onChange={(e) => onChange({ ...value, rate: e.target.value })}
        />
      )}
      <TextField
        select
        fullWidth
        size="small"
        label={t('bills.split')}
        value={mode}
        onChange={(e) =>
          onChange({
            ...value,
            mode: e.target.value as Options['mode'],
            weights: {},
          })
        }
      >
        {(['everyone', 'selected', 'weights', 'percent'] as const).map(
          (key) => (
            <MenuItem key={key} value={key}>
              {t(`bills.${key}`)}
            </MenuItem>
          ),
        )}
      </TextField>
      {mode !== 'everyone' &&
        members.map(({ id, name }) => {
          const checked = Object.hasOwn(weights, id)
          return (
            <div key={id} className="flex flex-wrap items-center gap-1">
              <FormControlLabel
                sx={{ flex: 1, overflowWrap: 'anywhere' }}
                label={name}
                control={
                  <Checkbox
                    checked={checked}
                    onChange={(_, selected) => {
                      const next = { ...weights }
                      if (selected) next[id] = mode === 'percent' ? '' : '1'
                      else delete next[id]
                      onChange({ ...value, weights: next })
                    }}
                  />
                }
              />
              {checked && mode !== 'selected' && (
                <TextField
                  size="small"
                  sx={{ width: 120 }}
                  type="number"
                  slotProps={{ htmlInput: { step: 'any' } }}
                  label={`${name} ${mode === 'percent' ? '%' : t('bills.weight')}`}
                  value={weights[id]}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      weights: { ...weights, [id]: e.target.value },
                    })
                  }
                />
              )}
            </div>
          )
        })}
    </>
  )
}
