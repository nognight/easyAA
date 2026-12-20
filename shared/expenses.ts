export function isValidAmount(amount: number): boolean {
  const cents = Math.round(amount * 100)
  return cents > 0 && Number.isSafeInteger(cents) && cents / 100 === amount
}

export type Split<Id extends string = string> = {
  mode: 'selected' | 'weights' | 'percent'
  entries: { memberId: Id; weight: number }[]
}

export function validSplit(split: Split) {
  const { entries, mode } = split
  const total = entries.reduce((sum, e) => sum + Math.round(e.weight * 100), 0)
  return (
    entries.length > 0 &&
    new Set(entries.map((e) => e.memberId)).size === entries.length &&
    entries.every(
      (e) => isValidAmount(e.weight) && (mode !== 'selected' || e.weight === 1),
    ) &&
    Number.isSafeInteger(total) &&
    (mode !== 'percent' || total === 10000)
  )
}

// Largest remainder, with ties resolved in group member order.
function allocate<Id extends string>(
  cents: number,
  split: Split<Id>,
  shares: Map<Id, number>,
) {
  const weights = new Map(
    split.entries.map((e) => [e.memberId, BigInt(Math.round(e.weight * 100))]),
  )
  const ids = [...shares.keys()].filter((id) => weights.has(id))
  if (!ids.length) return false
  const total = ids.reduce((sum, id) => sum + (weights.get(id) ?? 0n), 0n)
  let left = cents
  const ranked = ids
    .map((id) => {
      const product = BigInt(cents) * (weights.get(id) ?? 0n)
      const floor = Number(product / total)
      shares.set(id, (shares.get(id) ?? 0) + floor)
      left -= floor
      return { id, remainder: Number(product % total) }
    })
    .sort((a, b) => b.remainder - a.remainder)
  for (const { id } of ranked.slice(0, left))
    shares.set(id, (shares.get(id) ?? 0) + 1)
  return true
}

/** Pool default bills before rounding to preserve historical AA balances. */
export function splitExpenses<Id extends string>(
  bills: { payerId: Id; amount: number; split?: Split<Id> | null }[],
  members: { id: Id; name: string }[],
) {
  if (!members.length) return []
  const payments = new Map<Id, number>(members.map(({ id }) => [id, 0]))
  const shares = new Map(payments)
  let pooled = 0
  for (const bill of bills) {
    const paid = payments.get(bill.payerId)
    if (paid === undefined) continue
    const cents = Math.round(bill.amount * 100)
    if (bill.split) {
      if (!allocate(cents, bill.split, shares)) continue
    } else pooled += cents
    payments.set(bill.payerId, paid + cents)
  }
  const base = Math.floor(pooled / members.length)
  return members.map(({ id, name }, index) => {
    const paid = payments.get(id) ?? 0
    const share =
      (shares.get(id) ?? 0) + base + (index < pooled % members.length ? 1 : 0)
    return {
      memberId: id,
      name,
      paid: paid / 100,
      share: share / 100,
      net: (paid - share) / 100,
    }
  })
}
