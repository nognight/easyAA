import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined'
import UnarchiveOutlinedIcon from '@mui/icons-material/UnarchiveOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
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
import { useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import { categoryLabel } from '~/lib/categoryLabel'
import { readableError } from '~/lib/errors'
import { useGroupData } from '~/lib/groupContext'
import { formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/archive')({
  component: ArchivePage,
})

function ArchivePage() {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const {
    group,
    bills,
    members,
    isOwner,
    isArchived,
    currency,
    setGroupStatus,
  } = useGroupData()
  const money = (value: number) => formatCurrency(value, locale, currency)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const payerName = (payerId: string) =>
    members.find((m) => m.id === payerId)?.name ?? '—'

  const toggleArchive = async () => {
    setError(null)
    setBusy(true)
    try {
      await setGroupStatus(isArchived ? 'ACTIVE' : 'ARCHIVED')
    } catch (cause) {
      setError(readableError(cause, t('common.genericError')))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title={t('archive.title')}
        subtitle={
          group?.closedAt
            ? `${t('archive.subtitle')} · ${t('archive.closedOn', {
                date: group.closedAt.slice(0, 10),
              })}`
            : t('archive.subtitle')
        }
        action={
          isOwner ? (
            <Button
              variant={isArchived ? 'outlined' : 'contained'}
              color={isArchived ? 'primary' : 'warning'}
              startIcon={
                isArchived ? <UnarchiveOutlinedIcon /> : <ArchiveOutlinedIcon />
              }
              disabled={busy}
              onClick={() => void toggleArchive()}
            >
              {isArchived
                ? t('archive.reopenAction')
                : t('archive.archiveAction')}
            </Button>
          ) : undefined
        }
      />

      <Alert severity="info" variant="outlined" className="mb-4">
        {t('archive.notice')}
      </Alert>

      {error ? (
        <Alert
          severity="error"
          variant="outlined"
          className="mb-4"
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      ) : null}

      <Card>
        <CardContent>
          {bills.length === 0 ? (
            <Typography variant="body2" color="text.secondary" className="py-4">
              {t('archive.empty')}
            </Typography>
          ) : (
            <>
              {/* Phones: stacked cards, no horizontal scrolling. */}
              <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
                {bills.map((bill) => (
                  <Box
                    key={bill.id}
                    className="rounded-lg border border-[color:var(--mui-palette-divider)] px-3 py-2"
                  >
                    <Stack direction="row" spacing={1} alignItems="baseline">
                      <Typography fontWeight={600} className="min-w-0 flex-1">
                        {bill.title}
                      </Typography>
                      <Typography
                        fontWeight={700}
                        sx={{ whiteSpace: 'nowrap' }}
                      >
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
                    {bills.map((bill) => (
                      <TableRow key={bill.id}>
                        <TableCell>{bill.billDate}</TableCell>
                        <TableCell>{bill.title}</TableCell>
                        <TableCell>{categoryLabel(t, bill.category)}</TableCell>
                        <TableCell>{payerName(bill.payerId)}</TableCell>
                        <TableCell align="right">
                          {money(bill.amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </CardContent>
      </Card>
    </>
  )
}
