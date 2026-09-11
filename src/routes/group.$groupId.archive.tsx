import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'
import { mockBills, mockMembers } from '~/data/mock'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import { categoryLabel } from '~/lib/categoryLabel'
import { formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/archive')({
  component: ArchivePage,
})

function ArchivePage() {
  const { t } = useTranslation()
  const { locale, currency } = useLocale()
  const money = (value: number) => formatCurrency(value, locale, currency)

  const payerName = (payerId: string) =>
    mockMembers.find((m) => m.id === payerId)?.name ?? '—'

  return (
    <>
      <PageHeader title={t('archive.title')} subtitle={t('archive.subtitle')} />

      <Alert severity="info" variant="outlined" className="mb-4">
        {t('archive.notice')}
      </Alert>

      <Card>
        <CardContent>
          {/* Phones: stacked cards, no horizontal scrolling. */}
          <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
            {mockBills.map((bill) => (
              <Box
                key={bill.id}
                className="rounded-lg border border-[color:var(--mui-palette-divider)] px-3 py-2"
              >
                <Stack direction="row" spacing={1} alignItems="baseline">
                  <Typography fontWeight={600} className="min-w-0 flex-1">
                    {bill.title}
                  </Typography>
                  <Typography fontWeight={700} sx={{ whiteSpace: 'nowrap' }}>
                    {money(bill.amount)}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {t('bills.rowSecondary', {
                    category: categoryLabel(t, bill.category),
                    payer: payerName(bill.payerId),
                    date: bill.billDate,
                  })}
                </Typography>
              </Box>
            ))}
          </Stack>

          {/* Tablet and up: the full table. */}
          <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('archive.columnDate')}</TableCell>
                  <TableCell>{t('archive.columnTitle')}</TableCell>
                  <TableCell>{t('archive.columnCategory')}</TableCell>
                  <TableCell>{t('archive.columnPayer')}</TableCell>
                  <TableCell align="right">
                    {t('archive.columnAmount')}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mockBills.map((bill) => (
                  <TableRow key={bill.id}>
                    <TableCell>{bill.billDate}</TableCell>
                    <TableCell>{bill.title}</TableCell>
                    <TableCell>{categoryLabel(t, bill.category)}</TableCell>
                    <TableCell>{payerName(bill.payerId)}</TableCell>
                    <TableCell align="right">{money(bill.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </>
  )
}
