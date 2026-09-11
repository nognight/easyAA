import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { mockBills, mockMembers } from '~/data/mock'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import {
  computeBalances,
  computeSettlement,
  formatCurrency,
} from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/settlement')({
  component: SettlementPage,
})

function SettlementPage() {
  const { t } = useTranslation()
  const { locale, currency } = useLocale()
  const money = (value: number) => formatCurrency(value, locale, currency)

  const balances = computeBalances(mockBills, mockMembers)
  const { transfers, names } = computeSettlement(balances)
  const total = mockBills.reduce((sum, bill) => sum + bill.amount, 0)

  const theme = useTheme()
  // Full-screen sheets on phones, centred dialogs on tablet and up.
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const [detailsOpen, setDetailsOpen] = useState(false)

  // Avoid leaving a full-screen dialog open when the viewport grows.
  useEffect(() => {
    if (!fullScreen) setDetailsOpen(false)
  }, [fullScreen])

  const balanceRows = (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>{t('settlement.columnMember')}</TableCell>
            <TableCell align="right">{t('settlement.columnPaid')}</TableCell>
            <TableCell align="right">{t('settlement.columnShare')}</TableCell>
            <TableCell align="right">{t('settlement.columnNet')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {balances.map((balance) => (
            <TableRow key={balance.memberId}>
              <TableCell>{balance.name}</TableCell>
              <TableCell align="right">{money(balance.paid)}</TableCell>
              <TableCell align="right">{money(balance.share)}</TableCell>
              <TableCell
                align="right"
                sx={{
                  fontWeight: 700,
                  color:
                    balance.net > 0
                      ? 'success.main'
                      : balance.net < 0
                        ? 'error.main'
                        : 'text.secondary',
                }}
              >
                {balance.net > 0 ? '+' : ''}
                {money(balance.net)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )

  return (
    <>
      <PageHeader
        title={t('settlement.title')}
        subtitle={t('settlement.subtitle', {
          count: mockMembers.length,
          total: money(total),
        })}
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        {/* The balances table is wide by nature; on phones it moves behind a
            dialog so the transfer list (the primary action) stays above the fold. */}
        <Grid
          size={{ xs: 12, md: 6 }}
          sx={{ display: { xs: 'none', md: 'block' } }}
        >
          <Card className="h-full">
            <CardContent>
              <Typography variant="h6" className="mb-3">
                {t('settlement.balances')}
              </Typography>
              {balanceRows}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card className="h-full">
            <CardContent>
              <Typography variant="h6" className="mb-1">
                {t('settlement.transfers')}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                className="mb-3"
              >
                {transfers.length === 1
                  ? t('settlement.transfersSummaryOne', {
                      count: transfers.length,
                    })
                  : t('settlement.transfersSummary', {
                      count: transfers.length,
                    })}
              </Typography>

              <Stack spacing={1.5}>
                {transfers.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    {t('settlement.allSettled')}
                  </Typography>
                ) : (
                  transfers.map((transfer) => (
                    <Stack
                      key={`${transfer.fromMemberId}-${transfer.toMemberId}`}
                      direction="row"
                      spacing={{ xs: 1, sm: 1.5 }}
                      alignItems="center"
                      className="flex-wrap rounded-lg border border-[color:var(--mui-palette-divider)] px-3 py-2"
                    >
                      <Typography fontWeight={600}>
                        {names.get(transfer.fromMemberId)}
                      </Typography>
                      <ArrowForwardIcon fontSize="small" color="disabled" />
                      <Typography fontWeight={600}>
                        {names.get(transfer.toMemberId)}
                      </Typography>
                      <Box className="flex-1" />
                      {/* Pushes the amount to its own line on very narrow phones. */}
                      <Typography fontWeight={700} color="primary.main">
                        {money(transfer.amount)}
                      </Typography>
                    </Stack>
                  ))
                )}
              </Stack>

              <Button
                variant="outlined"
                fullWidth
                className="mt-3"
                sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                onClick={() => setDetailsOpen(true)}
              >
                {t('settlement.viewBalances')}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        fullScreen={fullScreen}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ pr: 6 }}>
          {t('settlement.balances')}
          <IconButton
            aria-label={t('common.close')}
            onClick={() => setDetailsOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ px: { xs: 1, sm: 3 } }}>
          {balanceRows}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>
            {t('settlement.close')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
