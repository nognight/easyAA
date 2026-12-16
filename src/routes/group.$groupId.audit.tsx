import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { useEffect, useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import { hasConvex } from '~/lib/convex'
import { useGroupData } from '~/lib/groupContext'
import type { AuditActorType, AuditLogEntry } from '~/lib/types'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'

export const Route = createFileRoute('/group/$groupId/audit')({
  component: AuditPage,
})

const ACTIONS = [
  'group.create',
  'group.update',
  'group.archive',
  'group.reopen',
  'member.join',
  'member.rejoin',
  'member.add',
  'member.rename',
  'member.leave',
  'member.remove',
  'bill.create',
  'bill.update',
  'bill.delete',
  'settlement.plan',
  'settlement.settle',
] as const

const DEMO_TTL_DAYS = 14

function buildDemoAuditEntries(groupId: string): AuditLogEntry[] {
  const base = new Date('2026-08-05T21:00:00.000Z').getTime()
  const ttlMs = DEMO_TTL_DAYS * 86_400_000
  return [
    {
      id: 'audit_4',
      groupId,
      actorType: 'MEMBER',
      action: 'bill.create',
      targetTable: 'bills',
      payload: { title: 'Group dinner', amount: 210 },
      createdAt: base,
      expiresAt: base + ttlMs,
    },
    {
      id: 'audit_3',
      groupId,
      actorType: 'MEMBER',
      action: 'member.join',
      targetTable: 'members',
      payload: { name: 'Dave' },
      createdAt: base - 3 * 86_400_000,
      expiresAt: base - 3 * 86_400_000 + ttlMs,
    },
    {
      id: 'audit_2',
      groupId,
      actorType: 'OWNER',
      action: 'bill.create',
      targetTable: 'bills',
      payload: { title: 'Airport transfer', amount: 120 },
      createdAt: base - 2 * 86_400_000,
      expiresAt: base - 2 * 86_400_000 + ttlMs,
    },
    {
      id: 'audit_1',
      groupId,
      actorType: 'OWNER',
      action: 'group.create',
      targetTable: 'groups',
      payload: { name: 'Iceland Trip 2026', inviteCode: 'ABC123' },
      createdAt: base - 4 * 86_400_000,
      expiresAt: base - 4 * 86_400_000 + ttlMs,
    },
  ]
}

function formatPayload(payload: unknown): string {
  if (payload === undefined || payload === null) return '—'
  if (typeof payload !== 'object') return String(payload)
  const parts = Object.entries(payload as Record<string, unknown>)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${key}: ${String(value)}`)
  return parts.length > 0 ? parts.join(' · ') : '—'
}

function AuditPage() {
  const { group, isOwner } = useGroupData()
  const { t } = useTranslation()

  if (!isOwner) {
    return (
      <>
        <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')} />
        <Alert severity="info" variant="outlined">
          {t('audit.ownerOnly')}
        </Alert>
      </>
    )
  }

  if (!hasConvex || !group) {
    return <DemoAuditPage groupId={group?.id ?? 'grp_1'} />
  }

  return <ConvexAuditPage groupId={group.id as Id<'groups'>} />
}

function DemoAuditPage({ groupId }: { groupId: string }) {
  const [actorFilter, setActorFilter] = useState<'ALL' | AuditActorType>('ALL')
  const [actionFilter, setActionFilter] = useState<string>('ALL')

  const allEntries = buildDemoAuditEntries(groupId)
  const filtered = allEntries.filter((entry) => {
    if (actorFilter !== 'ALL' && entry.actorType !== actorFilter) return false
    if (actionFilter !== 'ALL' && entry.action !== actionFilter) return false
    return true
  })

  return (
    <AuditLogView
      entries={filtered}
      ttlDays={DEMO_TTL_DAYS}
      loading={false}
      hasMore={false}
      actorFilter={actorFilter}
      actionFilter={actionFilter}
      onActorFilterChange={setActorFilter}
      onActionFilterChange={setActionFilter}
      onLoadMore={() => {}}
    />
  )
}

function ConvexAuditPage({ groupId }: { groupId: Id<'groups'> }) {
  const [actorFilter, setActorFilter] = useState<'ALL' | AuditActorType>('ALL')
  const [actionFilter, setActionFilter] = useState<string>('ALL')
  const [before, setBefore] = useState<number | undefined>(undefined)
  const [accumulated, setAccumulated] = useState<AuditLogEntry[]>([])

  const retention = useQuery(api.auditLogs.retention, { groupId })
  const page = useQuery(api.auditLogs.list, {
    groupId,
    limit: 50,
    before,
    actorType: actorFilter === 'ALL' ? undefined : actorFilter,
    action: actionFilter === 'ALL' ? undefined : actionFilter,
  })

  const handleActorChange = (next: 'ALL' | AuditActorType) => {
    setActorFilter(next)
    setBefore(undefined)
    setAccumulated([])
  }

  const handleActionChange = (next: string) => {
    setActionFilter(next)
    setBefore(undefined)
    setAccumulated([])
  }

  useEffect(() => {
    if (!page) return
    const mapped: AuditLogEntry[] = page.rows.map((row) => ({
      id: row._id,
      groupId: row.groupId,
      actorId: row.actorId,
      actorType: row.actorType,
      action: row.action,
      targetTable: row.targetTable,
      targetId: row.targetId,
      payload: row.payload,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    }))
    if (before === undefined) {
      setAccumulated(mapped)
    } else {
      setAccumulated((prev) => {
        const seen = new Set(prev.map((item) => item.id))
        const next = [...prev]
        for (const item of mapped) {
          if (!seen.has(item.id)) next.push(item)
        }
        return next
      })
    }
  }, [before, page])

  return (
    <AuditLogView
      entries={accumulated}
      ttlDays={retention?.ttlDays ?? DEMO_TTL_DAYS}
      loading={page === undefined && accumulated.length === 0}
      hasMore={page?.nextBefore !== undefined}
      actorFilter={actorFilter}
      actionFilter={actionFilter}
      onActorFilterChange={handleActorChange}
      onActionFilterChange={handleActionChange}
      onLoadMore={() => {
        if (page?.nextBefore !== undefined) {
          setBefore(page.nextBefore)
        }
      }}
    />
  )
}

function AuditLogView({
  entries,
  ttlDays,
  loading,
  hasMore,
  actorFilter,
  actionFilter,
  onActorFilterChange,
  onActionFilterChange,
  onLoadMore,
}: {
  entries: AuditLogEntry[]
  ttlDays: number
  loading: boolean
  hasMore: boolean
  actorFilter: 'ALL' | AuditActorType
  actionFilter: string
  onActorFilterChange: (next: 'ALL' | AuditActorType) => void
  onActionFilterChange: (next: string) => void
  onLoadMore: () => void
}) {
  const { t } = useTranslation()
  const { locale } = useLocale()

  const formatTime = (ms: number) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms))

  const actorLabel = (actor: AuditActorType) => {
    if (actor === 'OWNER') return t('audit.actorOwner')
    if (actor === 'MEMBER') return t('audit.actorMember')
    return t('audit.actorSystem')
  }

  return (
    <>
      <PageHeader
        title={t('audit.title')}
        subtitle={t('audit.subtitle')}
        action={
          <Stack
            direction="row"
            spacing={1}
            rowGap={1}
            flexWrap="wrap"
            alignItems="center"
          >
            <TextField
              select
              size="small"
              label={t('audit.filterActor')}
              value={actorFilter}
              onChange={(e) =>
                onActorFilterChange(e.target.value as 'ALL' | AuditActorType)
              }
              sx={{ minWidth: 120 }}
            >
              <MenuItem value="ALL">{t('audit.filterAll')}</MenuItem>
              <MenuItem value="OWNER">{t('audit.actorOwner')}</MenuItem>
              <MenuItem value="MEMBER">{t('audit.actorMember')}</MenuItem>
              <MenuItem value="SYSTEM">{t('audit.actorSystem')}</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label={t('audit.filterAction')}
              value={actionFilter}
              onChange={(e) => onActionFilterChange(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="ALL">{t('audit.filterAll')}</MenuItem>
              {ACTIONS.map((action) => (
                <MenuItem key={action} value={action}>
                  {action}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        }
      />

      <Alert severity="info" variant="outlined" className="mb-4">
        {t('audit.retentionNotice', { days: ttlDays })}
      </Alert>

      <Card>
        <CardContent>
          {loading ? (
            <Stack spacing={1.5}>
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} variant="rounded" height={44} />
              ))}
            </Stack>
          ) : entries.length === 0 ? (
            <Typography variant="body2" color="text.secondary" className="py-4">
              {t('audit.empty')}
            </Typography>
          ) : (
            <>
              {/* Phones: stacked cards */}
              <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
                {entries.map((entry) => (
                  <Box
                    key={entry.id}
                    className="rounded-lg border border-[color:var(--mui-palette-divider)] px-3 py-2"
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      className="mb-1 flex-wrap"
                    >
                      <Chip
                        size="small"
                        variant="outlined"
                        color={
                          entry.actorType === 'OWNER' ? 'primary' : 'default'
                        }
                        label={actorLabel(entry.actorType)}
                      />
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        component="code"
                      >
                        {entry.action}
                      </Typography>
                    </Stack>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                    >
                      {formatTime(entry.createdAt)}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ wordBreak: 'break-word' }}
                    >
                      {formatPayload(entry.payload)}
                    </Typography>
                  </Box>
                ))}
              </Stack>

              {/* Desktop table */}
              <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('audit.columnTime')}</TableCell>
                      <TableCell>{t('audit.columnActor')}</TableCell>
                      <TableCell>{t('audit.columnAction')}</TableCell>
                      <TableCell>{t('audit.columnDetails')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          {formatTime(entry.createdAt)}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            variant="outlined"
                            color={
                              entry.actorType === 'OWNER'
                                ? 'primary'
                                : 'default'
                            }
                            label={actorLabel(entry.actorType)}
                          />
                        </TableCell>
                        <TableCell>
                          <Box component="code" sx={{ fontWeight: 600 }}>
                            {entry.action}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ wordBreak: 'break-word' }}>
                          {formatPayload(entry.payload)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {hasMore ? (
                <Box className="mt-4 flex justify-center">
                  <Button variant="outlined" onClick={onLoadMore}>
                    {t('audit.loadMore')}
                  </Button>
                </Box>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </>
  )
}
