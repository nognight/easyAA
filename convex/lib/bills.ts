import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function assertAmount(amount: number): void {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isSafeInteger(Math.round(amount * 100)) ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 0.00001
  ) {
    throw new Error(
      'Amount must be positive, within the safe range, and have at most two decimal places',
    )
  }
}

export function assertTitle(title: string): string {
  const trimmed = title.trim()
  if (trimmed.length === 0) {
    throw new Error('Title is required')
  }
  return trimmed
}

export function assertBillDate(billDate: string): string {
  if (
    !DATE_PATTERN.test(billDate) ||
    !Number.isFinite(Date.parse(billDate)) ||
    new Date(billDate).toISOString().slice(0, 10) !== billDate
  ) {
    throw new Error('billDate must be an ISO date (YYYY-MM-DD)')
  }
  return billDate
}

export async function assertGroupMember(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<'groups'>,
  memberId: Id<'members'>,
): Promise<void> {
  const member = await ctx.db.get(memberId)
  if (member === null || member.groupId !== groupId) {
    throw new Error('Payer must be a member of this group')
  }
}
