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

export const Route = createFileRoute('/group/$groupId/members')({
  component: MembersPage,
})

function MembersPage() {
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
      <PageHeader
        title="Members"
        subtitle="Leaving a group is a soft delete — historical records are preserved."
      />

      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        <Card>
          <CardContent>
            <Typography variant="h6" className="mb-3">
              Member list
            </Typography>
            <List disablePadding>
              {mockMembers.map((member) => (
                <ListItem key={member.id} disableGutters divider>
                  <ListItemAvatar>
                    <Avatar>{member.name.charAt(0)}</Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={member.name}
                    secondary={`Joined ${member.joinedAt.slice(0, 10)}`}
                  />
                  <Chip
                    label={member.status}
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
              <Typography variant="h6">Add member</Typography>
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
                        : 'Name must be at least 2 characters',
                  }}
                >
                  {(field) => (
                    <TextField
                      label="Display name"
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
                          : 'Unique within the group'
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
                      Add member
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
