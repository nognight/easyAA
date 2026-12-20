import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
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
import { useEffect, useState } from 'react'
import { ExpenseExports, splitDescription } from '~/components/ExpenseExports'
import {
  ExpenseOptions,
  expenseValues,
  initialOptions,
} from '~/components/ExpenseOptions'
import { PageHeader } from '~/components/PageHeader'
import { ReceiptScanner } from '~/components/ReceiptScanner'
import { BILL_CATEGORIES, categoryColors } from '~/data/mock'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import { categoryLabel } from '~/lib/categoryLabel'
import { readableError } from '~/lib/errors'
import { useGroupData } from '~/lib/groupContext'
import { formatCurrency } from '~/lib/settlement'
import type { Bill, BillCategory } from '~/lib/types'
import { isValidAmount } from '../../shared/expenses'

export const Route = createFileRoute('/group/$groupId/bills')({
  component: BillsPage,
})

function validateAmountInput(
  value: string,
  t: ReturnType<typeof useTranslation>['t'],
): string | undefined {
  const parsed = Number(value)
  if (value === '') return t('bills.amountRequired')
  if (!Number.isFinite(parsed) || parsed <= 0) return t('bills.amountPositive')
  if (!isValidAmount(parsed) || !/^(?:\d+\.?\d*|\.\d+)$/.test(value.trim())) {
    return t('bills.amountInvalid')
  }
  return undefined
}

function BillsPage() {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const {
    bills,
    members,
    currentMember,
    isOwner,
    isArchived,
    isDemo,
    currency,
    createBill,
    updateBill,
    removeBill,
  } = useGroupData()
  const money = (value: number) => formatCurrency(value, locale, currency)

  const [options, setOptions] = useState(() => initialOptions())
  const [editOptions, setEditOptions] = useState(() => initialOptions())
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editingBill, setEditingBill] = useState<Bill | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editCategory, setEditCategory] = useState<BillCategory>('FOOD')
  const [editPayerId, setEditPayerId] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [editSaving, setEditSaving] = useState(false)

  const defaultPayerId = currentMember?.id ?? members[0]?.id ?? ''
  const total = bills.reduce((sum, bill) => sum + bill.amount, 0)

  const form = useForm({
    defaultValues: {
      title: '',
      amount: '',
      category: 'FOOD' as BillCategory,
      payerId: defaultPayerId,
      billDate: new Date().toISOString().slice(0, 10),
      note: '',
    },
    onSubmit: async ({ value }) => {
      setError(null)
      const payerId = value.payerId || defaultPayerId
      try {
        const trimmedTitle = value.title.trim()
        await createBill({
          title: trimmedTitle,
          ...expenseValues(options, Number(value.amount), currency, t),
          category: value.category,
          payerId,
          billDate: value.billDate,
          note: value.note.trim() || undefined,
        })
        setNotice(t('bills.added', { title: trimmedTitle }))
        form.reset()
        setOptions(initialOptions())
        if (defaultPayerId) {
          form.setFieldValue('payerId', defaultPayerId)
        }
      } catch (cause) {
        setError(readableError(cause, t('common.genericError')))
      }
    },
  })

  // Keep payerId populated once members finish loading asynchronously.
  useEffect(() => {
    if (!form.state.values.payerId && defaultPayerId) {
      form.setFieldValue('payerId', defaultPayerId)
    }
  }, [defaultPayerId, form])

  const canModifyBill = (bill: Bill): boolean => {
    if (isArchived) return false
    if (isDemo || isOwner) return true
    return currentMember !== null && bill.creatorId === currentMember.id
  }

  const handleRemove = async (bill: Bill) => {
    setError(null)
    try {
      await removeBill(bill.id)
    } catch (cause) {
      setError(readableError(cause, t('common.genericError')))
    }
  }

  const openEdit = (bill: Bill) => {
    setEditingBill(bill)
    setEditTitle(bill.title)
    setEditOptions(initialOptions(bill))
    setEditAmount(String(bill.exchange?.original ?? bill.amount))
    setEditCategory(bill.category)
    setEditPayerId(bill.payerId)
    setEditDate(bill.billDate)
    setEditNote(bill.note ?? '')
    setEditError(null)
  }

  const handleSaveEdit = async () => {
    if (!editingBill) return
    if (editTitle.trim().length < 2) {
      setEditError(t('bills.titleError'))
      return
    }
    const amountError = validateAmountInput(editAmount, t)
    if (amountError) {
      setEditError(amountError)
      return
    }
    setEditSaving(true)
    setEditError(null)
    try {
      const trimmedTitle = editTitle.trim()
      await updateBill(editingBill.id, {
        title: trimmedTitle,
        ...expenseValues(editOptions, Number(editAmount), currency, t),
        category: editCategory,
        payerId: editPayerId,
        billDate: editDate,
        note: editNote,
      })
      setNotice(t('bills.updated', { title: trimmedTitle }))
      setEditingBill(null)
    } catch (cause) {
      setEditError(readableError(cause, t('common.genericError')))
    } finally {
      setEditSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title={t('bills.title')}
        subtitle={t('bills.subtitle')}
        action={
          <Chip
            color="primary"
            variant="outlined"
            label={t('bills.totalChip', { amount: money(total) })}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
          />
        }
      />

      {isArchived ? (
        <Alert severity="info" variant="outlined" className="mb-4">
          {t('bills.archivedNotice')}
        </Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-3 md:gap-4">
        <Card className="order-2 md:order-1 md:col-span-2">
          <CardContent>
            <Typography variant="h6" className="mb-3">
              {t('bills.listTitle')}
            </Typography>
            {bills.length > 0 && <ExpenseExports />}

            {notice ? (
              <Alert
                severity="success"
                variant="outlined"
                className="mb-3"
                onClose={() => setNotice(null)}
              >
                {notice}
              </Alert>
            ) : null}

            {error ? (
              <Alert
                severity="error"
                variant="outlined"
                className="mb-3"
                onClose={() => setError(null)}
              >
                {error}
              </Alert>
            ) : null}

            {bills.length === 0 ? (
              <Typography
                variant="body2"
                color="text.secondary"
                className="py-4"
              >
                {t('bills.empty')}
              </Typography>
            ) : (
              <List disablePadding>
                {bills.map((bill) => {
                  const payer = members.find((m) => m.id === bill.payerId)
                  const editable = canModifyBill(bill)

                  // Below `sm` a single row cannot show avatar + title + meta +
                  // amount + action buttons without breaking words, so phones
                  // get a wrapped row.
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
                        editable ? (
                          <Stack
                            direction="row"
                            spacing={0.25}
                            sx={{ position: 'static', transform: 'none' }}
                          >
                            <IconButton
                              size="small"
                              aria-label={t('bills.editLabel', {
                                title: bill.title,
                              })}
                              onClick={() => openEdit(bill)}
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              edge="end"
                              size="small"
                              aria-label={t('bills.deleteLabel', {
                                title: bill.title,
                              })}
                              onClick={() => void handleRemove(bill)}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        ) : undefined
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
                          {categoryLabel(t, bill.category).charAt(0)}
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
                        secondary={[
                          t('bills.rowSecondary', {
                            category: categoryLabel(t, bill.category),
                            payer: payer?.name ?? '—',
                            date: bill.billDate,
                          }),
                          bill.exchange &&
                            bill.exchange.original +
                              ' ' +
                              bill.exchange.currency +
                              ' × ' +
                              bill.exchange.rate,
                          bill.split && splitDescription(bill, members, t),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      />
                      <Typography
                        fontWeight={600}
                        sx={{ whiteSpace: 'nowrap', ml: { xs: 4.5, sm: 0 } }}
                      >
                        {money(bill.amount)}
                      </Typography>
                    </ListItem>
                  )
                })}
              </List>
            )}
          </CardContent>
        </Card>

        {isArchived ? null : (
          <Card className="order-1 md:order-2">
            <CardContent>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                className="mb-3"
              >
                <AddIcon color="primary" fontSize="small" />
                <Typography variant="h6">{t('bills.newExpense')}</Typography>
              </Stack>

              <ReceiptScanner
                onApply={({ title, amount, billDate }) => {
                  if (title) form.setFieldValue('title', title)
                  if (amount) form.setFieldValue('amount', amount)
                  if (billDate) form.setFieldValue('billDate', billDate)
                }}
              />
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
                          : t('bills.titleError'),
                    }}
                  >
                    {(field) => (
                      <TextField
                        label={t('bills.titleLabel')}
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
                      onChange: ({ value }) => validateAmountInput(value, t),
                    }}
                  >
                    {(field) => (
                      <TextField
                        label={t('bills.amount')}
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
                              <InputAdornment position="start">
                                {currencySymbol(
                                  locale,
                                  options.source || currency,
                                )}
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    )}
                  </form.Field>

                  <form.Subscribe selector={(state) => state.values.amount}>
                    {(amount) => (
                      <ExpenseOptions
                        original={amount}
                        currency={currency}
                        members={members}
                        value={options}
                        onChange={setOptions}
                      />
                    )}
                  </form.Subscribe>
                  <form.Field name="category">
                    {(field) => (
                      <TextField
                        select
                        label={t('bills.category')}
                        fullWidth
                        size="small"
                        value={field.state.value}
                        onChange={(e) =>
                          field.handleChange(e.target.value as BillCategory)
                        }
                      >
                        {BILL_CATEGORIES.map((category) => (
                          <MenuItem key={category} value={category}>
                            {categoryLabel(t, category)}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  </form.Field>

                  <form.Field name="payerId">
                    {(field) => (
                      <TextField
                        select
                        label={t('bills.payer')}
                        fullWidth
                        size="small"
                        value={field.state.value || defaultPayerId}
                        onChange={(e) => field.handleChange(e.target.value)}
                      >
                        {members.map((member) => (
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
                        label={t('bills.date')}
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
                        label={t('bills.note')}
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
                        disabled={
                          !canSubmit || isSubmitting || members.length === 0
                        }
                      >
                        {isSubmitting
                          ? t('bills.submitting')
                          : t('bills.submit')}
                      </Button>
                    )}
                  </form.Subscribe>
                </Stack>
              </form>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog
        open={editingBill !== null}
        onClose={() => setEditingBill(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{t('bills.editTitle')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} className="pt-2">
            <TextField
              label={t('bills.titleLabel')}
              fullWidth
              size="small"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <TextField
              label={t('bills.amount')}
              fullWidth
              size="small"
              inputMode="decimal"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      {currencySymbol(locale, editOptions.source || currency)}
                    </InputAdornment>
                  ),
                },
              }}
            />
            <ExpenseOptions
              original={editAmount}
              currency={currency}
              members={members}
              value={editOptions}
              onChange={setEditOptions}
            />
            <TextField
              select
              label={t('bills.category')}
              fullWidth
              size="small"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value as BillCategory)}
            >
              {BILL_CATEGORIES.map((category) => (
                <MenuItem key={category} value={category}>
                  {categoryLabel(t, category)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label={t('bills.payer')}
              fullWidth
              size="small"
              value={editPayerId}
              onChange={(e) => setEditPayerId(e.target.value)}
            >
              {members.map((member) => (
                <MenuItem key={member.id} value={member.id}>
                  {member.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={t('bills.date')}
              type="date"
              fullWidth
              size="small"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label={t('bills.note')}
              fullWidth
              size="small"
              multiline
              minRows={2}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
            />
            {editError ? (
              <Alert severity="error" variant="outlined">
                {editError}
              </Alert>
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingBill(null)} disabled={editSaving}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleSaveEdit()}
            disabled={editSaving}
          >
            {editSaving ? t('common.saving') : t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

/** Currency symbol for the amount prefix (no decimals), per active locale. */
function currencySymbol(locale: string, currency: string | null): string {
  if (!currency) return ''
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).formatToParts(0)
  return parts.find((part) => part.type === 'currency')?.value ?? currency
}
