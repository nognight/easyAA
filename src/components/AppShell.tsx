import CloseIcon from '@mui/icons-material/Close'
import LogoutIcon from '@mui/icons-material/Logout'
import MenuIcon from '@mui/icons-material/Menu'
import AppBar from '@mui/material/AppBar'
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
import { useQuery } from 'convex/react'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { LanguageToggle } from '~/components/LanguageToggle'
import { Logo } from '~/components/Logo'
import { LinkButton } from '~/components/RouterButton'
import { ThemeModeToggle } from '~/components/ThemeModeToggle'
import { mockGroup } from '~/data/mock'
import { useIsDesktop } from '~/hooks/useMediaQuery'
import type { TranslationKey } from '~/i18n/useTranslation'
import { useTranslation } from '~/i18n/useTranslation'
import { useAuth } from '~/lib/auth'
import { hasConvex } from '~/lib/convex'
import type { GroupStatus } from '~/lib/types'
import { api } from '../../convex/_generated/api'

interface NavItem {
  /** Translation key rather than a literal label, so the nav follows the language. */
  labelKey: TranslationKey
  to: string
  exact?: boolean
}

interface ActiveGroupSummary {
  id: string
  name: string
  status: GroupStatus
}

function extractGroupIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/group\/([^/]+)/)
  if (!match) return null
  const segment = match[1]
  if (!segment || segment === 'create') return null
  return decodeURIComponent(segment)
}

function buildNavItems(groupId: string | null): NavItem[] {
  const items: NavItem[] = [{ labelKey: 'nav.home', to: '/', exact: true }]
  if (groupId) {
    items.push(
      { labelKey: 'nav.group', to: `/group/${groupId}`, exact: true },
      { labelKey: 'nav.bills', to: `/group/${groupId}/bills` },
      { labelKey: 'nav.stats', to: `/group/${groupId}/stats` },
      { labelKey: 'nav.settlement', to: `/group/${groupId}/settlement` },
      { labelKey: 'nav.members', to: `/group/${groupId}/members` },
    )
  }
  return items
}

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.to
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}

export function AppShell({ children }: { children: ReactNode }) {
  if (!hasConvex) {
    return <DemoAppShell>{children}</DemoAppShell>
  }
  return <ConvexAppShell>{children}</ConvexAppShell>
}

function DemoAppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const pathGroupId = extractGroupIdFromPath(pathname)
  const navGroupId = pathGroupId ?? mockGroup.id
  return (
    <AppShellView
      pathname={pathname}
      navGroupId={navGroupId}
      activeGroup={{
        id: navGroupId,
        name: mockGroup.name,
        status: mockGroup.status,
      }}
    >
      {children}
    </AppShellView>
  )
}

function ConvexAppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const auth = useAuth()
  const pathGroupId = extractGroupIdFromPath(pathname)

  const viewer = useQuery(
    api.groups.viewer,
    pathGroupId ? { groupId: pathGroupId } : 'skip',
  )
  const myGroups = useQuery(
    api.groups.listMine,
    auth.authenticated ? {} : 'skip',
  )

  const activeGroup = useMemo<ActiveGroupSummary | null>(() => {
    if (viewer?.status === 'ok') {
      return {
        id: viewer.group._id,
        name: viewer.group.name,
        status: viewer.group.status,
      }
    }
    const first = myGroups?.[0]
    if (first) {
      return {
        id: first._id,
        name: first.name,
        status: first.status,
      }
    }
    return null
  }, [myGroups, viewer])

  const navGroupId = pathGroupId ?? activeGroup?.id ?? null

  return (
    <AppShellView
      pathname={pathname}
      navGroupId={navGroupId}
      activeGroup={activeGroup}
    >
      {children}
    </AppShellView>
  )
}

function AppShellView({
  pathname,
  navGroupId,
  activeGroup,
  children,
}: {
  pathname: string
  navGroupId: string | null
  activeGroup: ActiveGroupSummary | null
  children: ReactNode
}) {
  const navigate = useNavigate()
  const auth = useAuth()
  const { t } = useTranslation()
  const [navOpen, setNavOpen] = useState(false)
  const isDesktop = useIsDesktop()

  const navItems = useMemo(() => buildNavItems(navGroupId), [navGroupId])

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
              aria-label={t('nav.openMenu')}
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
            {/* Decorative: the wordmark next to it already names the link. */}
            <Logo size={32} title="" />
            <Typography variant="h6" fontWeight={700} noWrap>
              {t('common.appName')}
            </Typography>
          </Stack>

          {isDesktop ? (
            <Stack direction="row" spacing={0.5} sx={{ ml: 2 }}>
              {navItems.map((item) => {
                const active = isActive(pathname, item)
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    size="small"
                    color={active ? 'primary' : 'inherit'}
                    sx={{ fontWeight: active ? 700 : 500 }}
                  >
                    {t(item.labelKey)}
                  </Button>
                )
              })}
            </Stack>
          ) : null}

          <Box className="flex-1" />

          <LanguageToggle />
          <ThemeModeToggle />

          {auth.enabled && auth.ready && !auth.authenticated ? (
            <LinkButton to="/login" size="small" color="inherit">
              {t('nav.login')}
            </LinkButton>
          ) : null}

          {auth.authenticated ? (
            <Tooltip title={t('nav.signOut')}>
              <IconButton
                size="small"
                aria-label={t('nav.signOut')}
                onClick={() => {
                  void auth.signOut().then(() => navigate({ to: '/' }))
                }}
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}

          {activeGroup ? (
            <Tooltip
              title={`${activeGroup.name} · ${t(`common.status.${activeGroup.status}`)}`}
            >
              <Chip
                label={`${activeGroup.name} · ${t(`common.status.${activeGroup.status}`)}`}
                size="small"
                color={activeGroup.status === 'ACTIVE' ? 'success' : 'default'}
                variant="outlined"
                sx={{
                  display: { xs: 'none', lg: 'inline-flex' },
                  maxWidth: 260,
                }}
              />
            </Tooltip>
          ) : null}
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
          <Typography fontWeight={700}>{t('nav.navigate')}</Typography>
          <IconButton
            size="small"
            aria-label={t('nav.close')}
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
              selected={isActive(pathname, item)}
              onClick={() => setNavOpen(false)}
              sx={{ minHeight: 48 }}
            >
              <ListItemText primary={t(item.labelKey)} />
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
            {t('common.appTagline')}
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
