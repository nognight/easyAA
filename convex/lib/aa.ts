import type { Doc, Id } from '../_generated/dataModel'

export interface Balance {
  memberId: Id<'members'>
  name: string
  /** Total amount the member actually paid. */
  paid: number
  /** Equal (AA) share of the group total. */
  share: number
  /** `paid - share`; positive means the member is owed money. */
  net: number
}

export interface Transfer {
  fromMemberId: Id<'members'>
  toMemberId: Id<'members'>
  amount: number
}

const EPSILON = 0.005

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Equal split across participants, preserving departed members in financial history.
 *
 * total expense    = sum of all bills
 * share per person = total expense / number of members
 * net balance      = actual paid - expected share
 */
export function computeBalances(
  bills: Pick<Doc<'bills'>, 'payerId' | 'amount'>[],
  members: Pick<Doc<'members'>, '_id' | 'name' | 'status'>[],
  activeOnly = false,
): Balance[] {
  const pool = activeOnly
    ? members.filter((member) => member.status === 'ACTIVE')
    : members
  const totalCents = bills.reduce(
    (sum, bill) => sum + Math.round(bill.amount * 100),
    0,
  )
  const baseShare = pool.length > 0 ? Math.floor(totalCents / pool.length) : 0
  const remainder = pool.length > 0 ? totalCents % pool.length : 0

  return pool.map((member, index) => {
    const paidCents = bills
      .filter((bill) => bill.payerId === member._id)
      .reduce((sum, bill) => sum + Math.round(bill.amount * 100), 0)
    const shareCents = baseShare + (index < remainder ? 1 : 0)
    return {
      memberId: member._id,
      name: member.name,
      paid: paidCents / 100,
      share: shareCents / 100,
      net: (paidCents - shareCents) / 100,
    }
  })
}

/**
 * Optimized settlement: greedily match the largest debtor with the largest
 * creditor, producing a compact plan. Runs in O(n log n).
 */
export function computeSettlement(balances: Balance[]): Transfer[] {
  const creditors = balances
    .filter((balance) => balance.net > EPSILON)
    .map((balance) => ({ id: balance.memberId, amount: balance.net }))
    .sort((a, b) => b.amount - a.amount)

  const debtors = balances
    .filter((balance) => balance.net < -EPSILON)
    .map((balance) => ({ id: balance.memberId, amount: -balance.net }))
    .sort((a, b) => b.amount - a.amount)

  const transfers: Transfer[] = []
  let ci = 0
  let di = 0

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci]
    const debtor = debtors[di]
    const amount = Math.min(debtor.amount, creditor.amount)

    if (amount > EPSILON) {
      transfers.push({
        fromMemberId: debtor.id,
        toMemberId: creditor.id,
        amount: round2(amount),
      })
    }

    debtor.amount -= amount
    creditor.amount -= amount

    if (debtor.amount <= EPSILON) di += 1
    if (creditor.amount <= EPSILON) ci += 1
  }

  return transfers
}
