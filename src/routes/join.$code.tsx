import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'
import { useTranslation } from '~/i18n/useTranslation'

export const Route = createFileRoute('/join/$code')({
  component: JoinGroupPage,
})

function JoinGroupPage() {
  const { code } = Route.useParams()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const form = useForm({
    defaultValues: { displayName: '' },
    onSubmit: async ({ value }) => {
      console.info('join group', code, value.displayName)
      await navigate({ to: '/group/$groupId', params: { groupId: 'grp_1' } })
    },
  })

  return (
    <>
      <PageHeader title={t('join.title')} subtitle={t('join.subtitle')} />

      <Card sx={{ maxWidth: 440, width: '100%' }}>
        <CardContent>
          <Box className="mb-4 flex flex-wrap items-center gap-3">
            <Box
              component="img"
              alt={t('join.qrAlt')}
              src={`https://api.qrserver.com/v1/create-qr-code/?size=96x96&data=${encodeURIComponent(
                code,
              )}`}
              sx={{
                width: { xs: 80, sm: 96 },
                height: { xs: 80, sm: 96 },
                borderRadius: 1,
              }}
            />
            <Box className="min-w-0">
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

              <form.Subscribe selector={(state) => [state.canSubmit]}>
                {([canSubmit]) => (
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={!canSubmit}
                  >
                    {t('join.submit')}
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
