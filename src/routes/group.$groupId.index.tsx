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
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import { categoryLabel } from '~/lib/categoryLabel'
import { useGroupData } from '~/lib/groupContext'
import { formatCurrency } from '~/lib/settlement'

export const Route = createFileRoute('/group/$groupId/')({
  component: GroupDashboardPage,
})

function GroupDashboardPage() {
  const { groupId } = Route.useParams()
  const { t } = useTranslation()
  const { locale } = useLocale()
  const { bills, activeMembers, balances, currency, isArchived } =
    useGroupData()
  const money = (value: number) => formatCurrency(value, locale, currency)

  const total = bills.reduce((sum, bill) => sum + bill.amount, 0)
  const perPerson = balances.length ? total / balances.length : 0
  const days = new Set(bills.map((bill) => bill.billDate)).size
  const recentBills = bills.slice(-4).reverse()

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        action={
          isArchived ? undefined : (
            <LinkButton
              to="/group/$groupId/bills"
              params={{ groupId }}
              variant="contained"
            >
              {t('dashboard.addExpense')}
            </LinkButton>
          )
        }
      />

      <Grid container spacing={{ xs: 1.5, sm: 2 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.totalExpenses')}
            value={money(total)}
            hint={t('dashboard.billsCount', { count: bills.length })}
            icon={<ReceiptLongIcon color="primary" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.members')}
            value={String(activeMembers.length)}
            hint={t('dashboard.activeParticipants')}
            icon={<GroupIcon color="primary" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.averagePerPerson')}
            value={money(perPerson)}
            hint={
              bills.some((b) => b.split) ? undefined : t('dashboard.equalShare')
            }
            icon={<SavingsIcon color="primary" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label={t('dashboard.spendingDays')}
            value={String(days)}
            hint={t('dashboard.daysWithBills')}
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
                  {t('dashboard.recentExpenses')}
                </Typography>
                <LinkButton
                  to="/group/$groupId/bills"
                  params={{ groupId }}
                  size="small"
                >
                  {t('common.viewAll')}
                </LinkButton>
              </Stack>
              {recentBills.length === 0 ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  className="py-4"
                >
                  {t('dashboard.noExpenses')}
                </Typography>
              ) : (
                <List disablePadding>
                  {recentBills.map((bill) => (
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
                        secondary={`${categoryLabel(t, bill.category)} · ${bill.billDate}`}
                      />
                      <Typography fontWeight={600}>
                        {money(bill.amount)}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              )}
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
                <Typography variant="h6">
                  {t('dashboard.netBalances')}
                </Typography>
                <LinkButton
                  to="/group/$groupId/settlement"
                  params={{ groupId }}
                  size="small"
                >
                  {t('dashboard.settleUp')}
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
                      secondary={t('dashboard.paidAmount', {
                        amount: money(balance.paid),
                      })}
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
                      {money(balance.net)}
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
