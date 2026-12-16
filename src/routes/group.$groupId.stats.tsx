import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { BarChart } from '@mui/x-charts/BarChart'
import { LineChart } from '@mui/x-charts/LineChart'
import { PieChart } from '@mui/x-charts/PieChart'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { ResponsiveChart } from '~/components/ResponsiveChart'
import { StatCard } from '~/components/StatCard'
import { categoryColors } from '~/data/mock'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import { categoryLabel } from '~/lib/categoryLabel'
import { useGroupData } from '~/lib/groupContext'
import { computeBalances, formatCurrency } from '~/lib/settlement'
import type { BillCategory } from '~/lib/types'

export const Route = createFileRoute('/group/$groupId/stats')({
  component: StatsPage,
})

type DateRangePreset = 'ALL' | '7D' | '30D' | 'CUSTOM'

function shiftDays(daysAgo: number): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString().slice(0, 10)
}

function StatsPage() {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const { bills, members, currency } = useGroupData()
  const money = (value: number) => formatCurrency(value, locale, currency)

  const [range, setRange] = useState<DateRangePreset>('ALL')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const filteredBills = useMemo(() => {
    let from = ''
    let to = ''
    if (range === '7D') {
      from = shiftDays(7)
    } else if (range === '30D') {
      from = shiftDays(30)
    } else if (range === 'CUSTOM') {
      from = fromDate
      to = toDate
    }

    return bills.filter((bill) => {
      if (from && bill.billDate < from) return false
      if (to && bill.billDate > to) return false
      return true
    })
  }, [bills, fromDate, range, toDate])

  const data = useMemo(() => {
    const total = filteredBills.reduce((sum, bill) => sum + bill.amount, 0)

    const byCategory = new Map<BillCategory, number>()
    for (const bill of filteredBills) {
      byCategory.set(
        bill.category,
        (byCategory.get(bill.category) ?? 0) + bill.amount,
      )
    }

    const byDate = new Map<string, number>()
    for (const bill of filteredBills) {
      byDate.set(bill.billDate, (byDate.get(bill.billDate) ?? 0) + bill.amount)
    }

    const balances = computeBalances(filteredBills, members)

    return {
      total,
      pie: [...byCategory.entries()].map(([category, amount]) => ({
        id: category,
        label: categoryLabel(t, category),
        value: Math.round(amount * 100) / 100,
        color: categoryColors[category],
      })),
      trendDates: [...byDate.keys()].sort(),
      trendValues: [...byDate.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, amount]) => Math.round(amount * 100) / 100),
      memberNames: balances.map((b) => b.name),
      memberPaid: balances.map((b) => b.paid),
    }
  }, [filteredBills, members, t])

  const perPerson = members.length
    ? Math.round((data.total / members.length) * 100) / 100
    : 0

  return (
    <>
      <PageHeader
        title={t('stats.title')}
        subtitle={t('stats.subtitle')}
        action={
          <Stack
            direction="row"
            spacing={1}
            rowGap={1}
            flexWrap="wrap"
            alignItems="center"
          >
            <TextField
              select
              size="small"
              label={t('stats.dateRange')}
              value={range}
              onChange={(e) => setRange(e.target.value as DateRangePreset)}
              sx={{ minWidth: 148 }}
            >
              <MenuItem value="ALL">{t('stats.rangeAll')}</MenuItem>
              <MenuItem value="7D">{t('stats.range7d')}</MenuItem>
              <MenuItem value="30D">{t('stats.range30d')}</MenuItem>
              <MenuItem value="CUSTOM">{t('stats.rangeCustom')}</MenuItem>
            </TextField>
            {range === 'CUSTOM' ? (
              <>
                <TextField
                  type="date"
                  size="small"
                  label={t('stats.fromDate')}
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  type="date"
                  size="small"
                  label={t('stats.toDate')}
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </>
            ) : null}
          </Stack>
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }} className="mb-4">
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.totalExpenses')}
            value={money(data.total)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('stats.bills')}
            value={String(filteredBills.length)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.averagePerPerson')}
            value={money(perPerson)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.spendingDays')}
            value={String(data.trendDates.length)}
          />
        </Grid>
      </Grid>

      {filteredBills.length === 0 ? (
        <Card>
          <CardContent>
            <Typography variant="body2" color="text.secondary" className="py-4">
              {t('stats.empty')}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card className="h-full">
              <CardContent>
                <Typography variant="h6" className="mb-2">
                  {t('stats.categoryBreakdown')}
                </Typography>
                <ResponsiveChart minWidth={240} height={260}>
                  {(width) => (
                    <PieChart
                      width={width}
                      height={260}
                      series={[
                        {
                          data: data.pie,
                          innerRadius: 50,
                          paddingAngle: 2,
                          cornerRadius: 4,
                          valueFormatter: (item) => money(item.value),
                        },
                      ]}
                    />
                  )}
                </ResponsiveChart>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Card className="h-full">
              <CardContent>
                <Typography variant="h6" className="mb-2">
                  {t('stats.dailyTrend')}
                </Typography>
                <ResponsiveChart minWidth={320} height={260}>
                  {(width) => (
                    <LineChart
                      width={width}
                      height={260}
                      xAxis={[{ scaleType: 'point', data: data.trendDates }]}
                      series={[
                        {
                          data: data.trendValues,
                          label: t('stats.spendPerDay'),
                          area: true,
                          // Brand primary. #4caf50 reads on both the light and
                          // the dark background (>= 2.7:1), so one value is
                          // enough for both schemes.
                          color: '#4caf50',
                          valueFormatter: (value) => money(value ?? 0),
                        },
                      ]}
                    />
                  )}
                </ResponsiveChart>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Card>
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={1}
                  className="mb-2 flex-wrap"
                >
                  <Typography variant="h6">
                    {t('stats.memberContribution')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t('stats.amountPaidPerMember')}
                  </Typography>
                </Stack>
                <ResponsiveChart minWidth={320} height={280}>
                  {(width) => (
                    <BarChart
                      width={width}
                      height={280}
                      xAxis={[{ scaleType: 'band', data: data.memberNames }]}
                      series={[
                        {
                          data: data.memberPaid,
                          label: t('stats.paid'),
                          // Brand secondary (yellow 500) is only legible on dark
                          // surfaces, so the series uses the 600 tone, which
                          // stays visible in both schemes.
                          color: '#ebd700',
                          valueFormatter: (value) => money(value ?? 0),
                        },
                      ]}
                    />
                  )}
                </ResponsiveChart>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </>
  )
}
