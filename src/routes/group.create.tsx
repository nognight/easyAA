import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'
import { useTranslation } from '~/i18n/useTranslation'
import { useAuth } from '~/lib/auth'
import { hasConvex } from '~/lib/convex'
import { readableError } from '~/lib/errors'
import { buildJoinUrl } from '~/lib/qr'
import { api } from '../../convex/_generated/api'
import { DEFAULT_GROUP_CURRENCY, GROUP_CURRENCIES } from '../../shared/currency'

export const Route = createFileRoute('/group/create')({
  component: CreateGroupPage,
})

function CreateGroupPage() {
  if (!hasConvex) {
    return <DemoCreateGroupPage />
  }
  return <ConvexCreateGroupPage />
}

function DemoCreateGroupPage() {
  const navigate = useNavigate()
  return (
    <CreateGroupForm
      requiresSignIn={false}
      onCreate={async () => {
        await navigate({ to: '/group/$groupId', params: { groupId: 'grp_1' } })
      }}
    />
  )
}

function ConvexCreateGroupPage() {
  const navigate = useNavigate()
  const auth = useAuth()
  const createGroup = useMutation(api.groups.create)
  const updateGroup = useMutation(api.groups.update)

  return (
    <CreateGroupForm
      requiresSignIn={auth.ready && !auth.authenticated}
      onCreate={async ({ name, currency }) => {
        const result = await createGroup({
          name: name.trim(),
          currency,
        })
        const qrCodeUrl = buildJoinUrl(result.inviteCode)
        await updateGroup({
          groupId: result.groupId,
          qrCodeUrl,
        })
        await navigate({
          to: '/group/$groupId',
          params: { groupId: result.groupId },
        })
      }}
    />
  )
}

function CreateGroupForm({
  requiresSignIn,
  onCreate,
}: {
  requiresSignIn: boolean
  onCreate: (input: { name: string; currency: string }) => Promise<void>
}) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      name: '',
      currency: DEFAULT_GROUP_CURRENCY,
    },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        await onCreate(value)
      } catch (cause) {
        setError(readableError(cause, t('common.genericError')))
      }
    },
  })

  return (
    <>
      <PageHeader
        title={t('createGroup.title')}
        subtitle={t('createGroup.subtitle')}
      />

      {requiresSignIn ? (
        <Alert
          severity="info"
          variant="outlined"
          className="mb-4"
          sx={{ maxWidth: 520 }}
          action={
            <LinkButton to="/login" size="small" variant="contained">
              {t('createGroup.signInAction')}
            </LinkButton>
          }
        >
          {t('createGroup.signInRequired')}
        </Alert>
      ) : null}

      <Card sx={{ maxWidth: 520, width: '100%' }}>
        <CardContent>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              event.stopPropagation()
              void form.handleSubmit()
            }}
          >
            <Stack spacing={2.5}>
              <form.Field
                name="name"
                validators={{
                  onChange: ({ value }) =>
                    value.trim().length >= 3
                      ? undefined
                      : t('createGroup.nameError'),
                }}
              >
                {(field) => (
                  <TextField
                    label={t('createGroup.name')}
                    fullWidth
                    placeholder={t('createGroup.namePlaceholder')}
                    disabled={requiresSignIn}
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
                        : undefined
                    }
                  />
                )}
              </form.Field>

              <form.Field name="currency">
                {(field) => (
                  <TextField
                    select
                    label={t('common.currency')}
                    fullWidth
                    disabled={requiresSignIn}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  >
                    {GROUP_CURRENCIES.map((code) => (
                      <MenuItem key={code} value={code}>
                        {code}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </form.Field>

              {error ? (
                <Alert severity="error" variant="outlined">
                  {error}
                </Alert>
              ) : null}

              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting]}
              >
                {([canSubmit, isSubmitting]) => (
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={requiresSignIn || !canSubmit || isSubmitting}
                  >
                    {isSubmitting
                      ? t('createGroup.submitting')
                      : t('createGroup.submit')}
                  </Button>
                )}
              </form.Subscribe>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
