import type { ReactNode } from 'react'
import { Link as RouterLink, useRouterState } from '@tanstack/react-router'
import AppBar from '@mui/material/AppBar'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import BalanceIcon from '@mui/icons-material/Balance'

interface NavItem {
  label: string
  to: string
}

const navItems: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Group', to: '/group/grp_1' },
  { label: 'Bills', to: '/group/grp_1/bills' },
  { label: 'Stats', to: '/group/grp_1/stats' },
  { label: 'Settlement', to: '/group/grp_1/settlement' },
  { label: 'Members', to: '/group/grp_1/members' },
]

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <Box className="flex min-h-full flex-col bg-[var(--mui-palette-background-default)]">
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: '1px solid #e6e8f0', bgcolor: 'background.paper' }}
      >
        <Toolbar className="gap-3">
          <Stack
            component={RouterLink}
            to="/"
            direction="row"
            spacing={1}
            alignItems="center"
            className="no-underline"
            sx={{ color: 'text.primary' }}
          >
            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
              <BalanceIcon fontSize="small" />
            </Avatar>
            <Typography variant="h6" fontWeight={700}>
              EasyAA
            </Typography>
          </Stack>

          <Stack
            direction="row"
            spacing={0.5}
            className="hidden md:flex"
            sx={{ ml: 2 }}
          >
            {navItems.map((item) => {
              const active =
                item.to === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.to)
              return (
                <Button
                  key={item.to}
                  component={RouterLink}
                  to={item.to}
                  size="small"
                  color={active ? 'primary' : 'inherit'}
                  sx={{ fontWeight: active ? 700 : 500 }}
                >
                  {item.label}
                </Button>
              )
            })}
          </Stack>

          <Box className="flex-1" />

          <Chip
            label="Iceland Trip 2026 · ACTIVE"
            size="small"
            color="success"
            variant="outlined"
            sx={{ display: { xs: 'none', lg: 'inline-flex' } }}
          />
        </Toolbar>
      </AppBar>

      <Box component="main" className="flex-1 py-6">
        <Container maxWidth="lg">{children}</Container>
      </Box>

      <Box
        component="footer"
        className="border-t border-[#e6e8f0] py-4"
        sx={{ bgcolor: 'background.paper' }}
      >
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary">
            EasyAA — group expense sharing with automatic AA split and
            optimized settlement.
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
