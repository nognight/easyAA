import { createFileRoute } from '@tanstack/react-router'
import Alert from '@mui/material/Alert'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import { PageHeader } from '~/components/PageHeader'
import { categoryLabels, mockBills, mockMembers } from '~/data/mock'
import { formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/archive')({
  component: ArchivePage,
})

function ArchivePage() {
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
          <TableContainer>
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
                    <TableCell>
                      {mockMembers.find((m) => m.id === bill.payerId)?.name ?? '—'}
                    </TableCell>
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
