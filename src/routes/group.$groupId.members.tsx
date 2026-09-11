import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useForm } from '@tanstack/react-form'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '~/components/PageHeader'
import { mockMembers } from '~/data/mock'
import { useTranslation } from '~/i18n/useTranslation'

export const Route = createFileRoute('/group/$groupId/members')({
  component: MembersPage,
})

function MembersPage() {
  const { t } = useTranslation()

  const form = useForm({
    defaultValues: { name: '' },
    onSubmit: ({ value }) => {
      // Convex mutation placeholder — adding members requires owner rights.
      console.info('add member', value.name)
      form.reset()
    },
  })

  return (
    <>
      <PageHeader title={t('members.title')} subtitle={t('members.subtitle')} />

      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        <Card>
          <CardContent>
            <Typography variant="h6" className="mb-3">
              {t('members.listTitle')}
            </Typography>
            <List disablePadding>
              {mockMembers.map((member) => (
                <ListItem key={member.id} disableGutters divider>
                  <ListItemAvatar>
                    <Avatar>{member.name.charAt(0)}</Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={member.name}
                    secondary={t('members.joined', {
                      date: member.joinedAt.slice(0, 10),
                    })}
                  />
                  <Chip
                    label={t(`common.status.${member.status}`)}
                    size="small"
                    color={member.status === 'ACTIVE' ? 'success' : 'default'}
                    variant="outlined"
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              className="mb-3"
            >
              <PersonAddAltIcon color="primary" fontSize="small" />
              <Typography variant="h6">{t('members.addTitle')}</Typography>
            </Stack>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                event.stopPropagation()
                void form.handleSubmit()
              }}
            >
              <Stack spacing={2}>
                <form.Field
                  name="name"
                  validators={{
                    onChange: ({ value }) =>
                      value.trim().length >= 2
                        ? undefined
                        : t('members.displayNameError'),
                  }}
                >
                  {(field) => (
                    <TextField
                      label={t('members.displayName')}
                      fullWidth
                      size="small"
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
                          : t('members.displayNameHint')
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
                      {t('members.submit')}
                    </Button>
                  )}
                </form.Subscribe>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
