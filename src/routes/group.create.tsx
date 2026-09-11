import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'

export const Route = createFileRoute('/group/create')({
  component: CreateGroupPage,
})

function CreateGroupPage() {
  const navigate = useNavigate()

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
        title="Create group"
        subtitle="A unique invite code and QR code are generated automatically."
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
                      : 'Group name must be at least 3 characters',
                }}
              >
                {(field) => (
                  <TextField
                    label="Group name"
                    fullWidth
                    placeholder="Iceland Trip 2026"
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
                    label="Currency"
                    fullWidth
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  >
                    {['USD', 'EUR', 'CNY', 'ISK'].map((code) => (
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
                    Create group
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
