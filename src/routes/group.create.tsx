import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'
import { useTranslation } from '~/i18n/useTranslation'

export const Route = createFileRoute('/group/create')({
  component: CreateGroupPage,
})

function CreateGroupPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const form = useForm({
    defaultValues: {
      name: '',
      currency: 'USD',
    },
    onSubmit: async ({ value }) => {
      console.info('create group', value)
      await navigate({ to: '/group/$groupId', params: { groupId: 'grp_1' } })
    },
  })

  return (
    <>
      <PageHeader
        title={t('createGroup.title')}
        subtitle={t('createGroup.subtitle')}
      />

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
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  >
                    {['USD', 'EUR', 'CNY', 'JPY', 'ISK'].map((code) => (
                      <MenuItem key={code} value={code}>
                        {code}
                      </MenuItem>
                    ))}
                  </TextField>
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
                    {t('createGroup.submit')}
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
