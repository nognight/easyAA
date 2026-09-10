import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import { LinkButton, LinkTab } from '~/components/RouterButton'
import { mockGroup } from '~/data/mock'

export const Route = createFileRoute('/group/$groupId')({
  component: GroupLayout,
})

const tabs = [
  { label: 'Dashboard', to: '/group/$groupId' },
  { label: 'Bills', to: '/group/$groupId/bills' },
  { label: 'Stats', to: '/group/$groupId/stats' },
  { label: 'Settlement', to: '/group/$groupId/settlement' },
  { label: 'Members', to: '/group/$groupId/members' },
  { label: 'Archive', to: '/group/$groupId/archive' },
] as const

function GroupLayout() {
  const { groupId } = Route.useParams()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const activeIndex = tabs.reduce((match, tab, index) => {
    const resolved = tab.to.replace('$groupId', groupId)
    if (pathname === resolved) return index
    if (tab.to.endsWith('$groupId') ) return match
    return pathname.startsWith(resolved) ? index : match
  }, 0)

  return (
    <>
      <Paper
        variant="outlined"
        className="mb-5 p-4"
        sx={{ borderColor: '#e6e8f0' }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
        >
          <div>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h2" sx={{ fontSize: '1.4rem' }}>
                {mockGroup.name}
              </Typography>
              <Chip
                label={mockGroup.status}
                size="small"
                color={mockGroup.status === 'ACTIVE' ? 'success' : 'default'}
                variant="outlined"
              />
            </Stack>
            <Typography variant="body2" color="text.secondary" className="mt-1">
              Invite code{' '}
              <Box component="code" sx={{ fontWeight: 600 }}>
                {mockGroup.inviteCode}
              </Box>{' '}
              · join URL /join/{mockGroup.inviteCode}
            </Typography>
          </div>

          <LinkButton
            to="/join/$code"
            params={{ code: mockGroup.inviteCode }}
            startIcon={<QrCode2Icon />}
            variant="outlined"
          >
            Invite by QR
          </LinkButton>
        </Stack>
      </Paper>

      <Tabs
        value={activeIndex}
        variant="scrollable"
        allowScrollButtonsMobile
        className="mb-5"
        sx={{ borderBottom: '1px solid #e6e8f0' }}
      >
        {tabs.map((tab) => (
          <LinkTab
            key={tab.to}
            to={tab.to}
            params={{ groupId }}
            label={tab.label}
          />
        ))}
      </Tabs>

      <Outlet />
    </>
  )
}
