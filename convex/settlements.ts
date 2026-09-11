import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import type { MutationCtx, QueryCtx } from './_generated/server'
import { mutation, query } from './_generated/server'
import { computeBalances, computeSettlement } from './lib/aa'
import {
  assertActive,
  assertNotArchived,
  requireActor,
  resolveGroupAccess,
} from './lib/access'
import { recordAudit } from './lib/audit'
import { settlementStatus } from './lib/validators'

async function loadGroupState(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<'groups'>,
) {
  const members = await ctx.db
    .query('members')
    .withIndex('by_group', (q) => q.eq('groupId', groupId))
    .collect()
  const bills = await ctx.db
    .query('bills')
    .withIndex('by_group', (q) => q.eq('groupId', groupId))
    .collect()
  return { members, bills }
}

/** Net balance per active member — drives the dashboard and settlement pages. */
export const balances = query({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const { members, bills } = await loadGroupState(ctx, args.groupId)
    return computeBalances(bills, members)
  },
})

/** Near-optimal transfer plan; nothing is persisted until `plan` runs. */
export const preview = query({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const { members, bills } = await loadGroupState(ctx, args.groupId)
    const balances = computeBalances(bills, members)
    const transfers = computeSettlement(balances)
    const names: Record<string, string> = {}
    for (const balance of balances) {
      names[balance.memberId] = balance.name
    }
    return { transfers, names, balances }
  },
})

export const list = query({
  args: {
    groupId: v.id('groups'),
    status: v.optional(settlementStatus),
  },
  handler: async (ctx, args) => {
    const { status } = args
    if (status !== undefined) {
      return await ctx.db
        .query('settlements')
        .withIndex('by_group_and_status', (q) =>
          q.eq('groupId', args.groupId).eq('status', status),
        )
        .collect()
    }
    return await ctx.db
      .query('settlements')
      .withIndex('by_group', (q) => q.eq('groupId', args.groupId))
      .collect()
  },
})

/**
 * Persists the optimized transfer plan, replacing any previous pending plan so
 * a group never accumulates competing sets of transfers.
 */
export const plan = mutation({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const access = await resolveGroupAccess(ctx, args.groupId, actor)
    assertNotArchived(access)
    assertActive(access, 'generate a settlement plan')

    const { members, bills } = await loadGroupState(ctx, args.groupId)
    const transfers = computeSettlement(computeBalances(bills, members))

    const previous = await ctx.db
      .query('settlements')
      .withIndex('by_group_and_status', (q) =>
        q.eq('groupId', args.groupId).eq('status', 'PENDING'),
      )
      .collect()
    for (const row of previous) {
      await ctx.db.delete(row._id)
    }

    const now = Date.now()
    for (const transfer of transfers) {
      await ctx.db.insert('settlements', {
        groupId: args.groupId,
        fromMemberId: transfer.fromMemberId,
        toMemberId: transfer.toMemberId,
        amount: transfer.amount,
        status: 'PENDING',
        createdAt: now,
      })
    }

    await recordAudit(ctx, {
      groupId: args.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'settlement.plan',
      targetTable: 'settlements',
      payload: { transferCount: transfers.length },
    })

    return transfers.length
  },
})

/** Marks one planned transfer as paid, keeping the row for history. */
export const markSettled = mutation({
  args: { settlementId: v.id('settlements') },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const settlement = await ctx.db.get(args.settlementId)
    if (settlement === null) throw new Error('Settlement not found')

    const access = await resolveGroupAccess(ctx, settlement.groupId, actor)
    assertNotArchived(access)
    assertActive(access, 'update settlements')

    if (settlement.status === 'SETTLED') return

    await ctx.db.patch(args.settlementId, { status: 'SETTLED' })
    await recordAudit(ctx, {
      groupId: settlement.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'settlement.settle',
      targetTable: 'settlements',
      targetId: args.settlementId,
      payload: {
        fromMemberId: settlement.fromMemberId,
        toMemberId: settlement.toMemberId,
        amount: settlement.amount,
      },
    })
  },
})
