import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { PageHeader } from '~/components/PageHeader'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()

  const form = useForm({
    defaultValues: { email: '', password: '' },
    onSubmit: async ({ value }) => {
      // Demo only — wire to Convex Auth when the backend lands.
      console.info('login attempt', value.email)
      await navigate({ to: '/group/$groupId', params: { groupId: 'grp_1' } })
    },
  })

  return (
    <>
      <PageHeader
        title="Login"
        subtitle="Group owners need an account; anonymous members join by QR code."
      />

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
              <form.Field
                name="email"
                validators={{
                  onChange: ({ value }) =>
                    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
                      ? undefined
                      : 'Enter a valid email address',
                }}
              >
                {(field) => (
                  <TextField
                    label="Email"
                    type="email"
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
                        : undefined
                    }
                  />
                )}
              </form.Field>

              <form.Field
                name="password"
                validators={{
                  onChange: ({ value }) =>
                    value.length >= 6
                      ? undefined
                      : 'Password must be at least 6 characters',
                }}
              >
                {(field) => (
                  <TextField
                    label="Password"
                    type="password"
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
                        : undefined
                    }
                  />
                )}
              </form.Field>

              <Alert severity="info" variant="outlined">
                Demo form — no backend connected yet.
              </Alert>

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
                    {isSubmitting ? 'Signing in…' : 'Sign in'}
                  </Button>
                )}
              </form.Subscribe>

              <Typography variant="caption" color="text.secondary">
                Registered users can create groups, manage members and archive
                groups.
              </Typography>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
