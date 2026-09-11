import QrCode2Icon from '@mui/icons-material/QrCode2'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { LinkButton, LinkTab } from '~/components/RouterButton'
import { mockGroup } from '~/data/mock'
import type { TranslationKey } from '~/i18n/useTranslation'
import { useTranslation } from '~/i18n/useTranslation'

export const Route = createFileRoute('/group/$groupId')({
  component: GroupLayout,
})

const tabs = [
  { labelKey: 'nav.group', to: '/group/$groupId' },
  { labelKey: 'nav.bills', to: '/group/$groupId/bills' },
  { labelKey: 'nav.stats', to: '/group/$groupId/stats' },
  { labelKey: 'nav.settlement', to: '/group/$groupId/settlement' },
  { labelKey: 'nav.members', to: '/group/$groupId/members' },
  { labelKey: 'nav.archive', to: '/group/$groupId/archive' },
] as const satisfies readonly { labelKey: TranslationKey; to: string }[]

function GroupLayout() {
  const { groupId } = Route.useParams()
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const activeIndex = tabs.reduce((match, tab, index) => {
    const resolved = tab.to.replace('$groupId', groupId)
    if (pathname === resolved) return index
    if (tab.to.endsWith('$groupId')) return match
    return pathname.startsWith(resolved) ? index : match
  }, 0)

  return (
    <>
      <Paper
        variant="outlined"
        className="mb-4 p-3 sm:mb-5 sm:p-4"
        sx={{ borderColor: 'divider' }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 2, sm: 2 }}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
        >
          <Box className="min-w-0">
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              className="flex-wrap"
            >
              <Typography
                variant="h2"
                sx={{ fontSize: 'clamp(1.1rem, 0.95rem + 1.6vw, 1.4rem)' }}
              >
                {mockGroup.name}
              </Typography>
              <Chip
                label={t(`common.status.${mockGroup.status}`)}
                size="small"
                color={mockGroup.status === 'ACTIVE' ? 'success' : 'default'}
                variant="outlined"
              />
            </Stack>
            <Typography
              variant="body2"
              color="text.secondary"
              className="mt-1"
              sx={{ wordBreak: 'break-word' }}
            >
              {t('group.inviteCodeLabel')}{' '}
              <Box component="code" sx={{ fontWeight: 600 }}>
                {mockGroup.inviteCode}
              </Box>{' '}
              {t('group.joinUrl', { code: mockGroup.inviteCode })}
            </Typography>
          </Box>

          <LinkButton
            to="/join/$code"
            params={{ code: mockGroup.inviteCode }}
            startIcon={<QrCode2Icon />}
            variant="outlined"
          >
            {t('group.inviteByQr')}
          </LinkButton>
        </Stack>
      </Paper>

      <Tabs
        value={activeIndex}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        // Edge-to-edge swipeable tabs on phones, aligned with the container
        // from `sm` upwards.
        sx={{
          mb: { xs: 3, sm: 5 },
          borderBottom: '1px solid',
          borderBottomColor: 'divider',
          minHeight: 44,
          mx: { xs: -2, sm: 0 },
          px: { xs: 1, sm: 0 },
        }}
      >
        {tabs.map((tab) => (
          <LinkTab
            key={tab.to}
            to={tab.to}
            params={{ groupId }}
            label={t(tab.labelKey)}
          />
        ))}
      </Tabs>

      <Outlet />
    </>
  )
}
