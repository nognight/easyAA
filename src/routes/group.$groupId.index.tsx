import EventIcon from '@mui/icons-material/Event'
import GroupIcon from '@mui/icons-material/Group'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import SavingsIcon from '@mui/icons-material/Savings'
import Avatar from '@mui/material/Avatar'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'
import { StatCard } from '~/components/StatCard'
import { categoryLabels, mockBills, mockMembers } from '~/data/mock'
import { computeBalances, formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/')({
  component: GroupDashboardPage,
})

function GroupDashboardPage() {
  const { groupId } = Route.useParams()
  const total = mockBills.reduce((sum, bill) => sum + bill.amount, 0)
  const balances = computeBalances(mockBills, mockMembers)
  const perPerson = balances[0]?.share ?? 0
  const days = new Set(mockBills.map((bill) => bill.billDate)).size

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="Total spending, headcount and the latest expenses at a glance."
        action={
          <LinkButton
            to="/group/$groupId/bills"
            params={{ groupId }}
            variant="contained"
          >
            Add expense
          </LinkButton>
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Total expenses"
            value={formatCurrency(total)}
            hint={`${mockBills.length} bills`}
            icon={<ReceiptLongIcon color="primary" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Members"
            value={String(mockMembers.length)}
            hint="Active participants"
            icon={<GroupIcon color="primary" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Average per person"
            value={formatCurrency(perPerson)}
            hint="Equal (AA) share"
            icon={<SavingsIcon color="primary" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Spending days"
            value={String(days)}
            hint="Days with recorded bills"
            icon={<EventIcon color="primary" />}
          />
        </Grid>
      </Grid>

      <Grid container spacing={{ xs: 1.5, sm: 2 }} className="mt-1">
        <Grid size={{ xs: 12, md: 7 }}>
          <Card className="h-full">
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                className="mb-2"
              >
                <Typography
                  variant="h6"
                  sx={{ fontSize: 'clamp(1rem, 0.95rem + 0.6vw, 1.25rem)' }}
                >
                  Recent expenses
                </Typography>
                <LinkButton
                  to="/group/$groupId/bills"
                  params={{ groupId }}
                  size="small"
                >
                  View all
                </LinkButton>
              </Stack>
              <List disablePadding>
                {mockBills
                  .slice(-4)
                  .reverse()
                  .map((bill) => (
                    <ListItem key={bill.id} disableGutters divider>
                      <ListItemAvatar>
                        <Avatar
                          sx={{
                            bgcolor: 'primary.light',
                            color: 'primary.dark',
                          }}
                        >
                          {bill.title.charAt(0)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={bill.title}
                        secondary={`${categoryLabels[bill.category]} · ${bill.billDate}`}
                      />
                      <Typography fontWeight={600}>
                        {formatCurrency(bill.amount)}
                      </Typography>
                    </ListItem>
                  ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Card className="h-full">
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                className="mb-2"
              >
                <Typography variant="h6">Net balances</Typography>
                <LinkButton
                  to="/group/$groupId/settlement"
                  params={{ groupId }}
                  size="small"
                >
                  Settle up
                </LinkButton>
              </Stack>
              <List disablePadding>
                {balances.map((balance) => (
                  <ListItem key={balance.memberId} disableGutters divider>
                    <ListItemAvatar>
                      <Avatar>{balance.name.charAt(0)}</Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={balance.name}
                      secondary={`paid ${formatCurrency(balance.paid)}`}
                    />
                    <Typography
                      fontWeight={700}
                      color={
                        balance.net > 0
                          ? 'success.main'
                          : balance.net < 0
                            ? 'error.main'
                            : 'text.secondary'
                      }
                    >
                      {balance.net > 0 ? '+' : ''}
                      {formatCurrency(balance.net)}
                    </Typography>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  )
}
