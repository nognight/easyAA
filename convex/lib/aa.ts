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
 * Equal split (AA) across all active members.
 *
 * total expense    = sum of all bills
 * share per person = total expense / number of members
 * net balance      = actual paid - expected share
 */
export function computeBalances(
  bills: Pick<Doc<'bills'>, 'payerId' | 'amount'>[],
  members: Pick<Doc<'members'>, '_id' | 'name' | 'status'>[],
  activeOnly = true,
): Balance[] {
  const pool = activeOnly
    ? members.filter((member) => member.status === 'ACTIVE')
    : members
  const total = bills.reduce((sum, bill) => sum + bill.amount, 0)
  const share = pool.length > 0 ? total / pool.length : 0

  return pool.map((member) => {
    const paid = bills
      .filter((bill) => bill.payerId === member._id)
      .reduce((sum, bill) => sum + bill.amount, 0)

    return {
      memberId: member._id,
      name: member.name,
      paid: round2(paid),
      share: round2(share),
      net: round2(paid - share),
    }
  })
}

/**
 * Optimized settlement: greedily match the largest debtor with the largest
 * creditor, which minimizes the number of transfers. Runs in O(n log n).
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
