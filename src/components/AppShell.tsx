import BalanceIcon from '@mui/icons-material/Balance'
import CloseIcon from '@mui/icons-material/Close'
import LogoutIcon from '@mui/icons-material/Logout'
import MenuIcon from '@mui/icons-material/Menu'
import AppBar from '@mui/material/AppBar'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import {
  Link as RouterLink,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { LinkButton } from '~/components/RouterButton'
import { ThemeModeToggle } from '~/components/ThemeModeToggle'
import { useIsDesktop } from '~/hooks/useMediaQuery'
import { useAuth } from '~/lib/auth'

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

function isActive(pathname: string, to: string): boolean {
  return to === '/' ? pathname === '/' : pathname.startsWith(to)
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()
  const auth = useAuth()
  const [navOpen, setNavOpen] = useState(false)
  const isDesktop = useIsDesktop()

  // Close the mobile drawer as soon as we are wide enough for the inline nav,
  // and whenever a navigation happens. The body only calls the setter, so the
  // dependency arrays are the only thing that decides when it re-runs.
  useEffect(() => {
    if (isDesktop) setNavOpen(false)
  }, [isDesktop])

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run on navigation
  useEffect(() => {
    setNavOpen(false)
  }, [pathname])

  return (
    <Box className="flex min-h-full flex-col bg-[var(--mui-palette-background-default)]">
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          borderBottom: '1px solid',
          borderBottomColor: 'divider',
          bgcolor: 'background.paper',
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        <Toolbar className="gap-2">
          {isDesktop ? null : (
            <IconButton
              edge="start"
              aria-label="Open navigation"
              aria-expanded={navOpen}
              onClick={() => setNavOpen(true)}
              size="small"
            >
              <MenuIcon />
            </IconButton>
          )}

          <Stack
            component={RouterLink}
            to="/"
            direction="row"
            spacing={1}
            alignItems="center"
            className="min-w-0 no-underline"
            sx={{ color: 'text.primary' }}
          >
            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
              <BalanceIcon fontSize="small" />
            </Avatar>
            <Typography variant="h6" fontWeight={700} noWrap>
              EasyAA
            </Typography>
          </Stack>

          {isDesktop ? (
            <Stack direction="row" spacing={0.5} sx={{ ml: 2 }}>
              {navItems.map((item) => {
                const active = isActive(pathname, item.to)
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
          ) : null}

          <Box className="flex-1" />

          <ThemeModeToggle />

          {auth.enabled && auth.ready && !auth.authenticated ? (
            <LinkButton to="/login" size="small" color="inherit">
              Login
            </LinkButton>
          ) : null}

          {auth.authenticated ? (
            <Tooltip title="Sign out">
              <IconButton
                size="small"
                aria-label="Sign out"
                onClick={() => {
                  void auth.signOut().then(() => navigate({ to: '/' }))
                }}
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}

          <Tooltip title="Iceland Trip 2026 · ACTIVE">
            <Chip
              label="Iceland Trip 2026 · ACTIVE"
              size="small"
              color="success"
              variant="outlined"
              sx={{
                display: { xs: 'none', lg: 'inline-flex' },
                maxWidth: 260,
              }}
            />
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={navOpen}
        onClose={() => setNavOpen(false)}
        ModalProps={{ keepMounted: true }}
        PaperProps={{ sx: { width: 'min(80vw, 300px)' } }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          className="px-4 py-3"
        >
          <Typography fontWeight={700}>Navigate</Typography>
          <IconButton
            size="small"
            aria-label="Close navigation"
            onClick={() => setNavOpen(false)}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
        <Divider />
        <List sx={{ py: 1 }}>
          {navItems.map((item) => (
            <ListItemButton
              key={item.to}
              component={RouterLink}
              to={item.to}
              selected={isActive(pathname, item.to)}
              onClick={() => setNavOpen(false)}
              sx={{ minHeight: 48 }}
            >
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>

      <Box
        component="main"
        className="flex-1"
        sx={{
          py: { xs: 2, sm: 3 },
          paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          {children}
        </Container>
      </Box>

      <Box
        component="footer"
        className="border-t border-[color:var(--mui-palette-divider)] py-4"
        sx={{
          bgcolor: 'background.paper',
          paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Typography variant="body2" color="text.secondary">
            EasyAA — group expense sharing with automatic AA split and optimized
            settlement.
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
