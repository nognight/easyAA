import { createFileRoute } from '@tanstack/react-router'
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
import { PageHeader } from '~/components/PageHeader'
import { categoryLabels, mockBills, mockMembers } from '~/data/mock'
import { formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/archive')({
  component: ArchivePage,
})

function ArchivePage() {
  const payerName = (payerId: string) =>
    mockMembers.find((m) => m.id === payerId)?.name ?? '—'

  return (
    <>
      <PageHeader
        title="Archived view"
        subtitle="Closed groups become read-only for long-term record keeping."
      />

      <Alert severity="info" variant="outlined" className="mb-4">
        The QR code still resolves, but opens the group in read-only mode. Adding
        members and creating, editing or deleting expenses are disabled.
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
                    {formatCurrency(bill.amount)}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {bill.billDate} · {categoryLabels[bill.category]} · paid by{' '}
                  {payerName(bill.payerId)}
                </Typography>
              </Box>
            ))}
          </Stack>

          {/* Tablet and up: the full table. */}
          <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Payer</TableCell>
                  <TableCell align="right">Amount</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mockBills.map((bill) => (
                  <TableRow key={bill.id}>
                    <TableCell>{bill.billDate}</TableCell>
                    <TableCell>{bill.title}</TableCell>
                    <TableCell>{categoryLabels[bill.category]}</TableCell>
                    <TableCell>{payerName(bill.payerId)}</TableCell>
                    <TableCell align="right">
                      {formatCurrency(bill.amount)}
                    </TableCell>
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
