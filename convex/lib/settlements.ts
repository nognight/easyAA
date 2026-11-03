import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'

/** Financial edits invalidate unpaid plans while preserving completed payments. */
export async function clearPendingSettlements(
  ctx: MutationCtx,
  groupId: Id<'groups'>,
) {
  const pending = await ctx.db
    .query('settlements')
    .withIndex('by_group', (q) => q.eq('groupId', groupId))
    .collect()
  for (const row of pending) {
    if (row.status !== 'SETTLED') await ctx.db.delete(row._id)
  }
}
