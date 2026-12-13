export function isValidAmount(amount: number): boolean {
  const cents = Math.round(amount * 100)
  return cents > 0 && Number.isSafeInteger(cents) && cents / 100 === amount
}

/** Split participants' bills in cents, assigning leftover cents in member order. */
export function splitExpenses<Id extends string>(
  bills: { payerId: Id; amount: number }[],
  members: { id: Id; name: string }[],
) {
  if (members.length === 0) return []
  const payments = new Map<Id, number>(members.map(({ id }) => [id, 0]))
  let total = 0
  for (const bill of bills) {
    const paid = payments.get(bill.payerId)
    if (paid === undefined) continue
    const cents = Math.round(bill.amount * 100)
    payments.set(bill.payerId, paid + cents)
    total += cents
  }
  const base = Math.floor(total / members.length)
  const remainder = total % members.length
  return members.map(({ id, name }, index) => {
    const paid = payments.get(id) ?? 0
    const share = base + (index < remainder ? 1 : 0)
    return {
      memberId: id,
      name,
      paid: paid / 100,
      share: share / 100,
      net: (paid - share) / 100,
    }
  })
}
