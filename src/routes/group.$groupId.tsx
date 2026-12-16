import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { LinkButton, LinkTab } from '~/components/RouterButton'
import type { TranslationKey } from '~/i18n/useTranslation'
import { useTranslation } from '~/i18n/useTranslation'
import { readableError } from '~/lib/errors'
import { GroupProvider, useGroupData } from '~/lib/groupContext'
import { GROUP_CURRENCIES } from '../../shared/currency'

export const Route = createFileRoute('/group/$groupId')({
  component: GroupLayout,
})

const baseTabs = [
  { labelKey: 'nav.group', to: '/group/$groupId' },
  { labelKey: 'nav.bills', to: '/group/$groupId/bills' },
  { labelKey: 'nav.stats', to: '/group/$groupId/stats' },
  { labelKey: 'nav.settlement', to: '/group/$groupId/settlement' },
  { labelKey: 'nav.members', to: '/group/$groupId/members' },
  { labelKey: 'nav.archive', to: '/group/$groupId/archive' },
] as const satisfies readonly { labelKey: TranslationKey; to: string }[]

const auditTab = {
  labelKey: 'nav.audit' as TranslationKey,
  to: '/group/$groupId/audit' as const,
}

function GroupLayout() {
  const { groupId } = Route.useParams()
  return (
    <GroupProvider groupId={groupId}>
      <GroupLayoutContent groupId={groupId} />
    </GroupProvider>
  )
}

function GroupLayoutContent({ groupId }: { groupId: string }) {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const {
    status,
    group,
    isOwner,
    currency,
    updateGroup,
    isArchived,
    bills,
    settlements,
  } = useGroupData()

  const [editOpen, setEditOpen] = useState(false)
  const [editName, setEditName] = useState('')
  const [editCurrency, setEditCurrency] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const tabs = useMemo(
    () => (isOwner ? [...baseTabs, auditTab] : [...baseTabs]),
    [isOwner],
  )

  const activeIndex = tabs.reduce((match, tab, index) => {
    const resolved = tab.to.replace('$groupId', groupId)
    if (pathname === resolved) return index
    if (tab.to.endsWith('$groupId')) return match
    return pathname.startsWith(resolved) ? index : match
  }, 0)

  if (status === 'loading') {
    return (
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={96} />
        <Skeleton variant="rounded" height={44} />
        <Skeleton variant="rounded" height={240} />
      </Stack>
    )
  }

  if (status === 'not_found') {
    return (
      <Card sx={{ maxWidth: 520 }}>
        <CardContent>
          <Typography variant="h6" className="mb-1">
            {t('group.notFoundTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mb-4">
            {t('group.notFoundBody')}
          </Typography>
          <LinkButton to="/" variant="contained">
            {t('common.backHome')}
          </LinkButton>
        </CardContent>
      </Card>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <Card sx={{ maxWidth: 520 }}>
        <CardContent>
          <Typography variant="h6" className="mb-1">
            {t('group.unauthenticatedTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mb-4">
            {t('group.unauthenticatedBody')}
          </Typography>
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <LinkButton to="/login" variant="contained">
              {t('nav.login')}
            </LinkButton>
            <LinkButton to="/" variant="outlined">
              {t('common.backHome')}
            </LinkButton>
          </Stack>
        </CardContent>
      </Card>
    )
  }

  if (status === 'forbidden' || group === null) {
    return (
      <Card sx={{ maxWidth: 520 }}>
        <CardContent>
          <Typography variant="h6" className="mb-1">
            {t('group.forbiddenTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" className="mb-4">
            {t('group.forbiddenBody')}
          </Typography>
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            <LinkButton to="/" variant="contained">
              {t('common.backHome')}
            </LinkButton>
            <LinkButton to="/login" variant="outlined">
              {t('nav.login')}
            </LinkButton>
          </Stack>
        </CardContent>
      </Card>
    )
  }

  const hasRecords = bills.length > 0 || settlements.length > 0
  const currencyLocked = isArchived || (currency !== null && hasRecords)

  const confirmingCurrency = !isArchived && currency === null && !!editCurrency

  const openEditDialog = () => {
    setEditName(group.name)
    setEditCurrency(currency ?? '')
    setEditError(null)
    setEditOpen(true)
  }

  const handleSaveGroup = async () => {
    const trimmed = editName.trim()
    if (trimmed.length < 3) {
      setEditError(t('createGroup.nameError'))
      return
    }
    setSaving(true)
    setEditError(null)
    try {
      await updateGroup({
        name: trimmed,
        ...(!currencyLocked && editCurrency && editCurrency !== currency
          ? { currency: editCurrency }
          : {}),
      })
      setEditOpen(false)
    } catch (cause) {
      setEditError(readableError(cause, t('common.genericError')))
    } finally {
      setSaving(false)
    }
  }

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
                {group.name}
              </Typography>
              <Chip
                label={t(`common.status.${group.status}`)}
                size="small"
                color={group.status === 'ACTIVE' ? 'success' : 'default'}
                variant="outlined"
              />
              {group.currency || currency === null ? (
                <Chip
                  label={group.currency ?? t('group.currencyUnset')}
                  size="small"
                  variant="outlined"
                />
              ) : null}
              {isOwner ? (
                <Tooltip title={t('group.renameGroup')}>
                  <IconButton
                    size="small"
                    aria-label={t('group.renameGroup')}
                    onClick={openEditDialog}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              ) : null}
            </Stack>
            <Typography
              variant="body2"
              color="text.secondary"
              className="mt-1"
              sx={{ wordBreak: 'break-word' }}
            >
              {t('group.inviteCodeLabel')}{' '}
              <Box component="code" sx={{ fontWeight: 600 }}>
                {group.inviteCode}
              </Box>{' '}
              {t('group.joinUrl', { code: group.inviteCode })}
            </Typography>
          </Box>

          <LinkButton
            to="/join/$code"
            params={{ code: group.inviteCode }}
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

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{t('group.renameTitle')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} className="pt-2">
            <TextField
              label={t('createGroup.name')}
              fullWidth
              size="small"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <TextField
              select
              label={t('common.currency')}
              fullWidth
              size="small"
              value={currencyLocked ? (currency ?? '') : editCurrency}
              disabled={currencyLocked}
              helperText={
                currencyLocked
                  ? t('group.currencyLocked')
                  : currency === null && hasRecords
                    ? t('group.currencyOriginal')
                    : undefined
              }
              onChange={(e) => setEditCurrency(e.target.value)}
            >
              {currency === null && (
                <MenuItem value="">{t('group.currencyUnset')}</MenuItem>
              )}
              {GROUP_CURRENCIES.map((code) => (
                <MenuItem key={code} value={code}>
                  {code}
                </MenuItem>
              ))}
            </TextField>
            {editError ? (
              <Alert severity="error" variant="outlined">
                {editError}
              </Alert>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleSaveGroup()}
            disabled={saving}
          >
            {saving
              ? t('common.saving')
              : confirmingCurrency
                ? t('group.confirmCurrency', { currency: editCurrency })
                : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
