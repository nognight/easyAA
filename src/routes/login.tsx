import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { LinkButton } from '~/components/RouterButton'
import { useTranslation } from '~/i18n/useTranslation'
import { convexAuthEnabled, useAuth } from '~/lib/auth'
import { readableError } from '~/lib/errors'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

/** The demo group the mock-data shell lands on after a successful sign-in. */
const DEMO_GROUP_ID = 'grp_1'

function LoginPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  // Without a Convex deployment the page keeps working against mock data.
  const auth = useAuth()
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn')
  const [error, setError] = useState<string | null>(null)

  const isSignUp = mode === 'signUp'

  const form = useForm({
    defaultValues: { email: '', password: '', name: '' },
    onSubmit: async ({ value }) => {
      setError(null)
      // Without a deployment the form is a demo: it validates and navigates,
      // but there is no session to create. `Demo form` says as much on screen.
      if (!convexAuthEnabled) {
        await navigate({
          to: '/group/$groupId',
          params: { groupId: DEMO_GROUP_ID },
        })
        return
      }
      try {
        await auth.signIn('password', {
          email: value.email,
          password: value.password,
          ...(isSignUp
            ? { name: value.name, flow: 'signUp' }
            : { flow: 'signIn' }),
        })
        await navigate({ to: '/' })
      } catch (cause) {
        setError(readableError(cause, t('login.genericError')))
      }
    },
  })

  return (
    <>
      <PageHeader
        title={isSignUp ? t('login.signUpTitle') : t('login.signInTitle')}
        subtitle={t('login.subtitle')}
      />

      {convexAuthEnabled && auth.ready && auth.authenticated ? (
        <Alert
          severity="info"
          variant="outlined"
          className="mb-4"
          sx={{ maxWidth: 440 }}
          action={
            <LinkButton to="/" size="small">
              {t('common.backHome')}
            </LinkButton>
          }
        >
          {t('login.alreadySignedIn')}
        </Alert>
      ) : null}

      <Card sx={{ maxWidth: 440, width: '100%' }}>
        <CardContent>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              event.stopPropagation()
              void form.handleSubmit()
            }}
          >
            <Stack spacing={2.5}>
              {isSignUp ? (
                <form.Field
                  name="name"
                  validators={{
                    onChange: ({ value }) =>
                      value.trim().length >= 2
                        ? undefined
                        : t('login.nameError'),
                  }}
                >
                  {(field) => (
                    <TextField
                      label={t('login.name')}
                      fullWidth
                      autoComplete="name"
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
              ) : null}

              <form.Field
                name="email"
                validators={{
                  onChange: ({ value }) =>
                    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
                      ? undefined
                      : t('login.emailError'),
                }}
              >
                {(field) => (
                  <TextField
                    label={t('login.email')}
                    type="email"
                    fullWidth
                    autoComplete="email"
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

              <form.Field
                name="password"
                validators={{
                  onChange: ({ value }) =>
                    value.length >= 6 ? undefined : t('login.passwordError'),
                }}
              >
                {(field) => (
                  <TextField
                    label={t('login.password')}
                    type="password"
                    fullWidth
                    autoComplete={
                      isSignUp ? 'new-password' : 'current-password'
                    }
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

              {error === null ? null : (
                <Alert severity="error" variant="outlined">
                  {error}
                </Alert>
              )}

              {convexAuthEnabled ? null : (
                <Alert severity="info" variant="outlined">
                  {t('login.demoNotice')}
                </Alert>
              )}

              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting]}
              >
                {([canSubmit, isSubmitting]) => (
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={!canSubmit || isSubmitting}
                  >
                    {isSubmitting
                      ? isSignUp
                        ? t('login.submittingSignUp')
                        : t('login.submittingSignIn')
                      : isSignUp
                        ? t('login.submitSignUp')
                        : t('login.submitSignIn')}
                  </Button>
                )}
              </form.Subscribe>

              <Divider />

              <Typography variant="body2" color="text.secondary">
                {isSignUp ? t('login.existingUser') : t('login.newUser')}{' '}
                <Link
                  component="button"
                  type="button"
                  onClick={() => {
                    setError(null)
                    setMode(isSignUp ? 'signIn' : 'signUp')
                  }}
                >
                  {isSignUp ? t('login.signInLink') : t('login.signUpLink')}
                </Link>
              </Typography>

              <Typography variant="caption" color="text.secondary">
                {t('login.note')}
              </Typography>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
