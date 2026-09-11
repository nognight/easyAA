import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { BarChart } from '@mui/x-charts/BarChart'
import { LineChart } from '@mui/x-charts/LineChart'
import { PieChart } from '@mui/x-charts/PieChart'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { ResponsiveChart } from '~/components/ResponsiveChart'
import { StatCard } from '~/components/StatCard'
import {
  categoryColors,
  categoryLabels,
  mockBills,
  mockMembers,
} from '~/data/mock'
import { computeBalances, formatCurrency } from '~/lib/settlement'
import type { BillCategory } from '~/lib/types'

export const Route = createFileRoute('/group/$groupId/stats')({
  component: StatsPage,
})

function StatsPage() {
  const data = useMemo(() => {
    const total = mockBills.reduce((sum, bill) => sum + bill.amount, 0)

    const byCategory = new Map<BillCategory, number>()
    for (const bill of mockBills) {
      byCategory.set(
        bill.category,
        (byCategory.get(bill.category) ?? 0) + bill.amount,
      )
    }

    const byDate = new Map<string, number>()
    for (const bill of mockBills) {
      byDate.set(bill.billDate, (byDate.get(bill.billDate) ?? 0) + bill.amount)
    }

    const balances = computeBalances(mockBills, mockMembers)

    return {
      total,
      pie: [...byCategory.entries()].map(([category, amount]) => ({
        id: category,
        label: categoryLabels[category],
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
  }, [])

  const perPerson = mockMembers.length
    ? Math.round((data.total / mockMembers.length) * 100) / 100
    : 0

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Overview, category breakdown, daily trend and member contribution."
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }} className="mb-4">
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard label="Total expenses" value={formatCurrency(data.total)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard label="Bills" value={String(mockBills.length)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Average per person"
            value={formatCurrency(perPerson)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Spending days"
            value={String(data.trendDates.length)}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card className="h-full">
            <CardContent>
              <Typography variant="h6" className="mb-2">
                Category breakdown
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
                        valueFormatter: (item) => formatCurrency(item.value),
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
                Daily expense trend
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
                        label: 'Spend per day',
                        area: true,
                        // Brand primary. #4caf50 reads on both the light and
                        // the dark background (>= 2.7:1), so one value is
                        // enough for both schemes.
                        color: '#4caf50',
                        valueFormatter: (value) => formatCurrency(value ?? 0),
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
                <Typography variant="h6">Member contribution</Typography>
                <Typography variant="caption" color="text.secondary">
                  Amount paid per member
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
                        label: 'Paid',
                        // Brand secondary (yellow 500) is only legible on dark
                        // surfaces, so the series uses the 600 tone, which
                        // stays visible in both schemes.
                        color: '#ebd700',
                        valueFormatter: (value) => formatCurrency(value ?? 0),
                      },
                    ]}
                  />
                )}
              </ResponsiveChart>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  )
}
