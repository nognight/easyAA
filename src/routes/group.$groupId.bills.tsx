import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import ListItemText from '@mui/material/ListItemText'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useForm } from '@tanstack/react-form'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { PageHeader } from '~/components/PageHeader'
import {
  categoryColors,
  categoryLabels,
  mockBills,
  mockMembers,
} from '~/data/mock'
import { formatCurrency } from '~/lib/settlement'
import type { Bill, BillCategory } from '~/lib/types'

export const Route = createFileRoute('/group/$groupId/bills')({
  component: BillsPage,
})

const categories = Object.keys(categoryLabels) as BillCategory[]

function BillsPage() {
  const { groupId } = Route.useParams()
  const [bills, setBills] = useState<Bill[]>(mockBills)
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  const total = bills.reduce((sum, bill) => sum + bill.amount, 0)

  const form = useForm({
    defaultValues: {
      title: '',
      amount: '',
      category: 'FOOD' as BillCategory,
      payerId: mockMembers[0].id,
      billDate: new Date().toISOString().slice(0, 10),
      note: '',
    },
    onSubmit: ({ value }) => {
      const bill: Bill = {
        id: `b_${Date.now()}`,
        groupId,
        title: value.title.trim(),
        amount: Number(value.amount),
        category: value.category,
        payerId: value.payerId,
        billDate: value.billDate,
        note: value.note.trim() || undefined,
        creatorId: mockMembers[0].id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      setBills((prev) => [...prev, bill])
      setLastAdded(bill.title)
      form.reset()
    },
  })

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle="Every active member can add, edit or delete their own expenses."
        action={
          <Chip
            color="primary"
            variant="outlined"
            label={`Total ${formatCurrency(total)}`}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
          />
        }
      />

      <div className="grid gap-3 md:grid-cols-3 md:gap-4">
        <Card className="order-2 md:order-1 md:col-span-2">
          <CardContent>
            <Typography variant="h6" className="mb-3">
              Expense list
            </Typography>

            {lastAdded ? (
              <Alert
                severity="success"
                variant="outlined"
                className="mb-3"
                onClose={() => setLastAdded(null)}
              >
                Added “{lastAdded}”.
              </Alert>
            ) : null}

            <List disablePadding>
              {bills.map((bill) => {
                const payer = mockMembers.find((m) => m.id === bill.payerId)
                const remove = () =>
                  setBills((prev) => prev.filter((b) => b.id !== bill.id))

                // Below `sm` a single row cannot show avatar + title + meta +
                // amount + delete action without breaking words, so phones get
                // a stacked row: identity line, then meta, then amount.
                return (
                  <ListItem
                    key={bill.id}
                    disableGutters
                    divider
                    alignItems="flex-start"
                    sx={{
                      display: 'flex',
                      flexWrap: { xs: 'wrap', sm: 'nowrap' },
                      gap: { xs: 1.25, sm: 1.5 },
                      py: 1.25,
                    }}
                    secondaryAction={
                      <IconButton
                        edge="end"
                        size="small"
                        aria-label={`Delete expense ${bill.title}`}
                        onClick={remove}
                        sx={{ position: 'static', transform: 'none', mt: 0.25 }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemAvatar sx={{ minWidth: 'auto', mt: 0.25 }}>
                      <Avatar
                        sx={{
                          bgcolor: categoryColors[bill.category],
                          width: 32,
                          height: 32,
                          fontSize: 14,
                        }}
                      >
                        {categoryLabels[bill.category].charAt(0)}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      className="min-w-0 flex-1"
                      sx={{ my: 0 }}
                      primary={bill.title}
                      primaryTypographyProps={{
                        fontWeight: 600,
                        noWrap: true,
                      }}
                      secondary={`${categoryLabels[bill.category]} · paid by ${payer?.name ?? '—'} · ${bill.billDate}`}
                    />
                    <Typography
                      fontWeight={600}
                      sx={{ whiteSpace: 'nowrap', ml: { xs: 4.5, sm: 0 } }}
                    >
                      {formatCurrency(bill.amount)}
                    </Typography>
                  </ListItem>
                )
              })}
            </List>
          </CardContent>
        </Card>

        <Card className="order-1 md:order-2">
          <CardContent>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              className="mb-3"
            >
              <AddIcon color="primary" fontSize="small" />
              <Typography variant="h6">New expense</Typography>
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
                  name="title"
                  validators={{
                    onChange: ({ value }) =>
                      value.trim().length >= 2
                        ? undefined
                        : 'Title must be at least 2 characters',
                  }}
                >
                  {(field) => (
                    <TextField
                      label="Title"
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
                          : undefined
                      }
                    />
                  )}
                </form.Field>

                <form.Field
                  name="amount"
                  validators={{
                    onChange: ({ value }) => {
                      const parsed = Number(value)
                      if (value === '') return 'Amount is required'
                      if (Number.isNaN(parsed) || parsed <= 0)
                        return 'Amount must be greater than 0'
                      return undefined
                    },
                  }}
                >
                  {(field) => (
                    <TextField
                      label="Amount"
                      fullWidth
                      size="small"
                      inputMode="decimal"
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
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">$</InputAdornment>
                          ),
                        },
                      }}
                    />
                  )}
                </form.Field>

                <form.Field name="category">
                  {(field) => (
                    <TextField
                      select
                      label="Category"
                      fullWidth
                      size="small"
                      value={field.state.value}
                      onChange={(e) =>
                        field.handleChange(e.target.value as BillCategory)
                      }
                    >
                      {categories.map((category) => (
                        <MenuItem key={category} value={category}>
                          {categoryLabels[category]}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                </form.Field>

                <form.Field name="payerId">
                  {(field) => (
                    <TextField
                      select
                      label="Payer"
                      fullWidth
                      size="small"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    >
                      {mockMembers.map((member) => (
                        <MenuItem key={member.id} value={member.id}>
                          {member.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                </form.Field>

                <form.Field name="billDate">
                  {(field) => (
                    <TextField
                      label="Date"
                      type="date"
                      fullWidth
                      size="small"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  )}
                </form.Field>

                <form.Field name="note">
                  {(field) => (
                    <TextField
                      label="Note"
                      fullWidth
                      size="small"
                      multiline
                      minRows={2}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  )}
                </form.Field>

                <Divider />

                <form.Subscribe
                  selector={(state) => [state.canSubmit, state.isSubmitting]}
                >
                  {([canSubmit, isSubmitting]) => (
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={!canSubmit || isSubmitting}
                    >
                      Add expense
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
