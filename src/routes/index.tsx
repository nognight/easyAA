import CalculateIcon from '@mui/icons-material/Calculate'
import GroupAddIcon from '@mui/icons-material/GroupAdd'
import InsightsIcon from '@mui/icons-material/Insights'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { type ReactNode, useState } from 'react'
import { Logo } from '~/components/Logo'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'
import { useTranslation } from '~/i18n/useTranslation'
import { useAuth } from '~/lib/auth'
import { hasConvex } from '~/lib/convex'
import { api } from '../../convex/_generated/api'

export const Route = createFileRoute('/')({
  component: HomePage,
})

/** Feature highlights; the copy itself lives in the locale files. */
const highlights = [
  { key: 'setup', icon: <GroupAddIcon color="primary" /> },
  { key: 'invite', icon: <QrCode2Icon color="primary" /> },
  { key: 'split', icon: <CalculateIcon color="primary" /> },
  { key: 'settlement', icon: <InsightsIcon color="primary" /> },
] as const satisfies readonly { key: string; icon: ReactNode }[]

function HomePage() {
  if (!hasConvex) {
    return <DemoHomePage />
  }
  return <ConvexHomePage />
}

function DemoHomePage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader
        icon={<Logo size={44} title="" />}
        title={t('home.title')}
        subtitle={t('home.subtitle')}
        action={
          <Stack direction="row" spacing={1} rowGap={1} flexWrap="wrap">
            <LinkButton to="/group/create" variant="contained">
              {t('home.createGroup')}
            </LinkButton>
            <LinkButton
              to="/join/$code"
              params={{ code: 'ABC123' }}
              variant="outlined"
            >
              {t('home.joinDemo')}
            </LinkButton>
          </Stack>
        }
      />

      <FeatureHighlights />

      <Box className="mt-8 flex flex-wrap gap-2">
        <LinkButton to="/login" variant="text">
          {t('home.login')}
        </LinkButton>
        <LinkButton to="/group/grp_1" variant="text">
          {t('home.openDemo')}
        </LinkButton>
        <LinkButton to="/group/grp_1/stats" variant="text">
          {t('home.viewCharts')}
        </LinkButton>
        <LinkButton to="/group/grp_1/bills" variant="text">
          {t('home.addExpense')}
        </LinkButton>
      </Box>
    </>
  )
}

function ConvexHomePage() {
  const { t } = useTranslation()
  const auth = useAuth()
  const navigate = useNavigate()
  const [inviteCode, setInviteCode] = useState('')

  const groups = useQuery(api.groups.listMine, auth.authenticated ? {} : 'skip')

  return (
    <>
      <PageHeader
        icon={<Logo size={44} title="" />}
        title={t('home.title')}
        subtitle={t('home.subtitle')}
        action={
          <Stack direction="row" spacing={1} rowGap={1} flexWrap="wrap">
            <LinkButton to="/group/create" variant="contained">
              {t('home.createGroup')}
            </LinkButton>
            {auth.ready && !auth.authenticated ? (
              <LinkButton to="/login" variant="outlined">
                {t('home.login')}
              </LinkButton>
            ) : null}
          </Stack>
        }
      />

      {auth.authenticated ? (
        <Box className="mb-6">
          <Typography variant="h6" className="mb-3">
            {t('home.yourGroups')}
          </Typography>
          {groups === undefined ? (
            <Grid container spacing={{ xs: 1.5, sm: 2 }}>
              {[0, 1].map((index) => (
                <Grid key={index} size={{ xs: 12, sm: 6 }}>
                  <Skeleton variant="rounded" height={116} />
                </Grid>
              ))}
            </Grid>
          ) : groups.length === 0 ? (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  {t('home.noGroups')}
                </Typography>
              </CardContent>
            </Card>
          ) : (
            <Grid container spacing={{ xs: 1.5, sm: 2 }}>
              {groups.map((group) => (
                <Grid key={group._id} size={{ xs: 12, sm: 6 }}>
                  <Card className="h-full">
                    <CardContent>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        justifyContent="space-between"
                        className="mb-2"
                      >
                        <Typography variant="h6" noWrap className="min-w-0">
                          {group.name}
                        </Typography>
                        <Chip
                          label={t(`common.status.${group.status}`)}
                          size="small"
                          color={
                            group.status === 'ACTIVE' ? 'success' : 'default'
                          }
                          variant="outlined"
                        />
                      </Stack>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        justifyContent="space-between"
                        flexWrap="wrap"
                      >
                        <Typography variant="body2" color="text.secondary">
                          {t('group.inviteCodeLabel')}{' '}
                          <Box component="code" sx={{ fontWeight: 600 }}>
                            {group.inviteCode}
                          </Box>
                        </Typography>
                        <LinkButton
                          to="/group/$groupId"
                          params={{ groupId: group._id }}
                          size="small"
                          variant="outlined"
                        >
                          {t('home.openGroup')}
                        </LinkButton>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      ) : null}

      <Card className="mb-6" sx={{ maxWidth: 520 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} className="mb-2">
            {t('home.joinWithCode')}
          </Typography>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const code = inviteCode.trim().toUpperCase()
              if (!code) return
              void navigate({ to: '/join/$code', params: { code } })
            }}
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                size="small"
                fullWidth
                placeholder={t('home.inviteCodePlaceholder')}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={inviteCode.trim().length === 0}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {t('home.joinSubmit')}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>

      <FeatureHighlights />
    </>
  )
}

function FeatureHighlights() {
  const { t } = useTranslation()

  return (
    <Grid container spacing={{ xs: 1.5, sm: 2 }}>
      {highlights.map((item) => (
        <Grid key={item.key} size={{ xs: 12, sm: 6 }}>
          <Card className="h-full">
            <CardContent>
              <Stack direction="row" spacing={1.5} alignItems="center">
                {item.icon}
                <Typography
                  variant="h6"
                  sx={{ fontSize: 'clamp(1rem, 0.95rem + 0.6vw, 1.25rem)' }}
                >
                  {t(`home.highlights.${item.key}.title`)}
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                color="text.secondary"
                className="mt-2"
              >
                {t(`home.highlights.${item.key}.description`)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}
