import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'
import { mockBills, mockMembers } from '~/data/mock'
import { computeBalances, computeSettlement, formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/settlement')({
  component: SettlementPage,
})

function SettlementPage() {
  const balances = computeBalances(mockBills, mockMembers)
  const { transfers, names } = computeSettlement(balances)
  const total = mockBills.reduce((sum, bill) => sum + bill.amount, 0)

  return (
    <>
      <PageHeader
        title="Settlement"
        subtitle={`Equal split across ${mockMembers.length} members · total ${formatCurrency(total)}`}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card className="h-full">
            <CardContent>
              <Typography variant="h6" className="mb-3">
                Balances
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Member</TableCell>
                      <TableCell align="right">Paid</TableCell>
                      <TableCell align="right">Share</TableCell>
                      <TableCell align="right">Net</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {balances.map((balance) => (
                      <TableRow key={balance.memberId}>
                        <TableCell>{balance.name}</TableCell>
                        <TableCell align="right">
                          {formatCurrency(balance.paid)}
                        </TableCell>
                        <TableCell align="right">
                          {formatCurrency(balance.share)}
                        </TableCell>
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
                          {formatCurrency(balance.net)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card className="h-full">
            <CardContent>
              <Typography variant="h6" className="mb-1">
                Optimized transfers
              </Typography>
              <Typography variant="body2" color="text.secondary" className="mb-3">
                {transfers.length} transfer{transfers.length === 1 ? '' : 's'} —
                the fewest needed to settle all balances.
              </Typography>

              <Stack spacing={1.5}>
                {transfers.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Everyone is settled up.
                  </Typography>
                ) : (
                  transfers.map((transfer) => (
                    <Stack
                      key={`${transfer.fromMemberId}-${transfer.toMemberId}`}
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                      className="rounded-lg border border-[#e6e8f0] px-3 py-2"
                    >
                      <Typography fontWeight={600}>
                        {names.get(transfer.fromMemberId)}
                      </Typography>
                      <ArrowForwardIcon fontSize="small" color="disabled" />
                      <Typography fontWeight={600}>
                        {names.get(transfer.toMemberId)}
                      </Typography>
                      <div className="flex-1" />
                      <Typography fontWeight={700} color="primary.main">
                        {formatCurrency(transfer.amount)}
                      </Typography>
                    </Stack>
                  ))
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  )
}
