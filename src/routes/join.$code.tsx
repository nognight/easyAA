import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'
import { useTranslation } from '~/i18n/useTranslation'
import { useAuth } from '~/lib/auth'
import { hasConvex } from '~/lib/convex'
import { readableError } from '~/lib/errors'
import { buildJoinUrl, buildQrImageUrl } from '~/lib/qr'
import type { GroupStatus } from '~/lib/types'
import { api } from '../../convex/_generated/api'

export const Route = createFileRoute('/join/$code')({
  component: JoinGroupPage,
})

function JoinGroupPage() {
  const { code } = Route.useParams()
  if (!hasConvex) {
    return <DemoJoinGroupPage code={code} />
  }
  return <ConvexJoinGroupPage code={code} />
}

function DemoJoinGroupPage({ code }: { code: string }) {
  const navigate = useNavigate()
  return (
    <JoinGroupView
      code={code}
      loading={false}
      notFound={false}
      onJoin={async () => {
        await navigate({ to: '/group/$groupId', params: { groupId: 'grp_1' } })
      }}
    />
  )
}

function ConvexJoinGroupPage({ code }: { code: string }) {
  const navigate = useNavigate()
  const auth = useAuth()
  const inviteGroup = useQuery(api.groups.getByInviteCode, { inviteCode: code })
  const existingMember = useQuery(
    api.members.me,
    auth.authenticated && inviteGroup ? { groupId: inviteGroup._id } : 'skip',
  )
  const joinMutation = useMutation(api.members.join)

  const handleJoin = async (displayName: string) => {
    if (!auth.authenticated) {
      await auth.signIn('anonymous', {})
    }

    // Retry briefly if the WebSocket session token is still settling right
    // after anonymous sign-in.
    let lastError: unknown = null
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const result = await joinMutation({
          inviteCode: code,
          name: displayName.trim(),
        })
        await navigate({
          to: '/group/$groupId',
          params: { groupId: result.groupId },
        })
        return
      } catch (cause) {
        lastError = cause
        const message = cause instanceof Error ? cause.message : ''
        if (message.includes('You must be signed in') && attempt < 4) {
          await new Promise((resolve) => setTimeout(resolve, 250))
          continue
        }
        throw cause
      }
    }
    throw lastError
  }

  return (
    <JoinGroupView
      code={code}
      loading={inviteGroup === undefined}
      notFound={inviteGroup === null}
      groupName={inviteGroup?.name}
      groupStatus={inviteGroup?.status}
      existingGroupId={
        existingMember?.status === 'ACTIVE' && inviteGroup
          ? inviteGroup._id
          : undefined
      }
      onJoin={handleJoin}
    />
  )
}

function JoinGroupView({
  code,
  loading,
  notFound,
  groupName,
  groupStatus,
  existingGroupId,
  onJoin,
}: {
  code: string
  loading: boolean
  notFound: boolean
  groupName?: string
  groupStatus?: GroupStatus
  existingGroupId?: string
  onJoin: (displayName: string) => Promise<void>
}) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const joinUrl = buildJoinUrl(code)

  const form = useForm({
    defaultValues: { displayName: '' },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        await onJoin(value.displayName)
      } catch (cause) {
        setError(readableError(cause, t('common.genericError')))
      }
    },
  })

  return (
    <>
      <PageHeader title={t('join.title')} subtitle={t('join.subtitle')} />

      <Card sx={{ maxWidth: 440, width: '100%' }}>
        <CardContent>
          {loading ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={88} />
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="rounded" height={42} />
            </Stack>
          ) : notFound ? (
            <Stack spacing={2}>
              <Alert severity="warning" variant="outlined">
                {t('join.notFound', { code })}
              </Alert>
              <LinkButton to="/" variant="outlined">
                {t('common.backHome')}
              </LinkButton>
            </Stack>
          ) : (
            <>
              <Box className="mb-4 flex flex-wrap items-center gap-3">
                <Box
                  component="img"
                  alt={t('join.qrAlt')}
                  src={buildQrImageUrl(joinUrl, 96)}
                  sx={{
                    width: { xs: 80, sm: 96 },
                    height: { xs: 80, sm: 96 },
                    borderRadius: 1,
                  }}
                />
                <Box className="min-w-0">
                  {groupName ? (
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      className="mb-1 flex-wrap"
                    >
                      <Typography variant="subtitle1" fontWeight={700}>
                        {groupName}
                      </Typography>
                      {groupStatus ? (
                        <Chip
                          label={t(`common.status.${groupStatus}`)}
                          size="small"
                          color={
                            groupStatus === 'ACTIVE' ? 'success' : 'default'
                          }
                          variant="outlined"
                        />
                      ) : null}
                    </Stack>
                  ) : null}
                  <Typography variant="body2" color="text.secondary">
                    {t('join.inviteCode')}
                  </Typography>
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{ wordBreak: 'break-all' }}
                  >
                    {code}
                  </Typography>
                </Box>
              </Box>

              {existingGroupId ? (
                <Stack spacing={2}>
                  <LinkButton
                    to="/group/$groupId"
                    params={{ groupId: existingGroupId }}
                    variant="contained"
                    size="large"
                  >
                    {t('join.openExisting')}
                  </LinkButton>
                </Stack>
              ) : groupStatus === 'ARCHIVED' ? (
                <Alert severity="info" variant="outlined">
                  {t('join.archivedNotice')}
                </Alert>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    void form.handleSubmit()
                  }}
                >
                  <Stack spacing={2.5}>
                    <form.Field
                      name="displayName"
                      validators={{
                        onChange: ({ value }) =>
                          value.trim().length >= 2
                            ? undefined
                            : t('join.displayNameError'),
                      }}
                    >
                      {(field) => (
                        <TextField
                          label={t('join.displayName')}
                          fullWidth
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          error={
                            field.state.meta.isTouched &&
                            field.state.meta.errors.length > 0
                          }
                          helperText={
                            field.state.meta.isTouched
                              ? field.state.meta.errors[0]
                              : t('join.displayNameHint')
                          }
                        />
                      )}
                    </form.Field>

                    {error ? (
                      <Alert severity="error" variant="outlined">
                        {error}
                      </Alert>
                    ) : null}

                    <form.Subscribe
                      selector={(state) => [
                        state.canSubmit,
                        state.isSubmitting,
                      ]}
                    >
                      {([canSubmit, isSubmitting]) => (
                        <Button
                          type="submit"
                          variant="contained"
                          size="large"
                          disabled={!canSubmit || isSubmitting}
                        >
                          {isSubmitting
                            ? t('join.submitting')
                            : t('join.submit')}
                        </Button>
                      )}
                    </form.Subscribe>
                  </Stack>
                </form>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </>
  )
}
