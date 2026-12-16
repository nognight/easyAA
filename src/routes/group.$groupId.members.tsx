import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt'
import PersonRemoveOutlinedIcon from '@mui/icons-material/PersonRemoveOutlined'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useForm } from '@tanstack/react-form'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import { useTranslation } from '~/i18n/useTranslation'
import { readableError } from '~/lib/errors'
import { useGroupData } from '~/lib/groupContext'
import type { Member } from '~/lib/types'

export const Route = createFileRoute('/group/$groupId/members')({
  component: MembersPage,
})

function MembersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const {
    members,
    currentMember,
    isOwner,
    isArchived,
    isDemo,
    addMember,
    renameMember,
    removeMember,
    leaveGroup,
  } = useGroupData()

  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [renamingMember, setRenamingMember] = useState<Member | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [renameError, setRenameError] = useState<string | null>(null)
  const [renameSaving, setRenameSaving] = useState(false)

  const form = useForm({
    defaultValues: { name: '' },
    onSubmit: async ({ value }) => {
      setError(null)
      setNotice(null)
      try {
        const trimmed = value.name.trim()
        await addMember(trimmed)
        setNotice(t('members.added', { name: trimmed }))
        form.reset()
      } catch (cause) {
        setError(readableError(cause, t('common.genericError')))
      }
    },
  })

  const openRename = (member: Member) => {
    setRenamingMember(member)
    setRenameValue(member.name)
    setRenameError(null)
  }

  const handleRenameSave = async () => {
    if (!renamingMember) return
    const trimmed = renameValue.trim()
    if (trimmed.length < 2) {
      setRenameError(t('members.displayNameError'))
      return
    }
    setRenameSaving(true)
    setRenameError(null)
    try {
      await renameMember(renamingMember.id, trimmed)
      setNotice(t('members.renamed', { name: trimmed }))
      setRenamingMember(null)
    } catch (cause) {
      setRenameError(readableError(cause, t('common.genericError')))
    } finally {
      setRenameSaving(false)
    }
  }

  const handleRemove = async (member: Member) => {
    setError(null)
    try {
      await removeMember(member.id)
    } catch (cause) {
      setError(readableError(cause, t('common.genericError')))
    }
  }

  const handleLeave = async (member: Member) => {
    setError(null)
    try {
      await leaveGroup(member.id)
      if (!isDemo) {
        await navigate({ to: '/' })
      }
    } catch (cause) {
      setError(readableError(cause, t('common.genericError')))
    }
  }

  const canLeaveSelf =
    !isArchived &&
    !isOwner &&
    currentMember !== null &&
    currentMember.status === 'ACTIVE'

  return (
    <>
      <PageHeader
        title={t('members.title')}
        subtitle={t('members.subtitle')}
        action={
          canLeaveSelf && currentMember ? (
            <Button
              variant="outlined"
              color="warning"
              startIcon={<LogoutIcon />}
              onClick={() => void handleLeave(currentMember)}
            >
              {t('members.leaveGroup')}
            </Button>
          ) : undefined
        }
      />

      {isArchived ? (
        <Alert severity="info" variant="outlined" className="mb-4">
          {t('members.archivedNotice')}
        </Alert>
      ) : null}

      {notice ? (
        <Alert
          severity="success"
          variant="outlined"
          className="mb-4"
          onClose={() => setNotice(null)}
        >
          {notice}
        </Alert>
      ) : null}

      {error ? (
        <Alert
          severity="error"
          variant="outlined"
          className="mb-4"
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        <Card>
          <CardContent>
            <Typography variant="h6" className="mb-3">
              {t('members.listTitle')}
            </Typography>
            <List disablePadding>
              {members.map((member) => {
                const isSelf = currentMember?.id === member.id
                const canRename = !isArchived && (isOwner || isSelf)
                const canRemove =
                  !isArchived &&
                  isOwner &&
                  !isSelf &&
                  member.status === 'ACTIVE'

                return (
                  <ListItem
                    key={member.id}
                    disableGutters
                    divider
                    sx={{ gap: 1, flexWrap: 'wrap' }}
                  >
                    <ListItemAvatar sx={{ minWidth: 'auto' }}>
                      <Avatar>{member.name.charAt(0)}</Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      className="min-w-0 flex-1"
                      primary={
                        <Stack
                          direction="row"
                          spacing={0.75}
                          alignItems="center"
                        >
                          <Typography fontWeight={600} noWrap>
                            {member.name}
                          </Typography>
                          {isSelf && !isDemo ? (
                            <Chip
                              label={t('members.youBadge')}
                              size="small"
                              variant="outlined"
                            />
                          ) : null}
                        </Stack>
                      }
                      secondary={t('members.joined', {
                        date: member.joinedAt.slice(0, 10),
                      })}
                    />
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Chip
                        label={t(`common.status.${member.status}`)}
                        size="small"
                        color={
                          member.status === 'ACTIVE' ? 'success' : 'default'
                        }
                        variant="outlined"
                      />
                      {canRename ? (
                        <Tooltip
                          title={t('members.renameLabel', {
                            name: member.name,
                          })}
                        >
                          <IconButton
                            size="small"
                            aria-label={t('members.renameLabel', {
                              name: member.name,
                            })}
                            onClick={() => openRename(member)}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                      {canRemove ? (
                        <Tooltip
                          title={t('members.removeLabel', {
                            name: member.name,
                          })}
                        >
                          <IconButton
                            size="small"
                            aria-label={t('members.removeLabel', {
                              name: member.name,
                            })}
                            onClick={() => void handleRemove(member)}
                          >
                            <PersonRemoveOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                    </Stack>
                  </ListItem>
                )
              })}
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

            {!isOwner ? (
              <Typography variant="body2" color="text.secondary">
                {t('members.ownerOnlyAdd')}
              </Typography>
            ) : (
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
                        disabled={isArchived}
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

                  <form.Subscribe
                    selector={(state) => [state.canSubmit, state.isSubmitting]}
                  >
                    {([canSubmit, isSubmitting]) => (
                      <Button
                        type="submit"
                        variant="contained"
                        size="large"
                        disabled={isArchived || !canSubmit || isSubmitting}
                      >
                        {isSubmitting
                          ? t('members.submitting')
                          : t('members.submit')}
                      </Button>
                    )}
                  </form.Subscribe>
                </Stack>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={renamingMember !== null}
        onClose={() => setRenamingMember(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{t('members.renameTitle')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} className="pt-2">
            <TextField
              label={t('members.displayName')}
              fullWidth
              size="small"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
            />
            {renameError ? (
              <Alert severity="error" variant="outlined">
                {renameError}
              </Alert>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setRenamingMember(null)}
            disabled={renameSaving}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleRenameSave()}
            disabled={renameSaving}
          >
            {renameSaving ? t('common.saving') : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
