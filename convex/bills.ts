import { v } from 'convex/values'
import { convertExpense, normalizeCurrency } from '../shared/currency'
import { validSplit } from '../shared/expenses'
import type { Doc } from './_generated/dataModel'
import type { MutationCtx } from './_generated/server'
import { mutation, query } from './_generated/server'
import {
  assertActive,
  assertNotArchived,
  requireActor,
  requireGroupRead,
  resolveGroupAccess,
} from './lib/access'
import { recordAudit } from './lib/audit'
import {
  assertAmount,
  assertBillDate,
  assertGroupMember,
  assertTitle,
} from './lib/bills'
import { clearPendingSettlements } from './lib/settlements'
import { billCategory, billOptions } from './lib/validators'

async function validateOptions(
  ctx: MutationCtx,
  group: Doc<'groups'>,
  {
    amount,
    exchange,
    split,
  }: Pick<Doc<'bills'>, 'amount' | 'exchange' | 'split'>,
) {
  if (
    exchange &&
    (!group.currency ||
      normalizeCurrency(exchange.currency) !== exchange.currency ||
      group.currency === exchange.currency ||
      convertExpense(exchange) !== amount)
  )
    throw new Error('Invalid currency conversion')
  if (split) {
    if (!validSplit(split)) throw new Error('Invalid expense split')
    await Promise.all(
      split.entries.map(async ({ memberId }) => {
        const member = await ctx.db.get(memberId)
        if (member?.groupId !== group._id)
          throw new Error('Invalid participant')
      }),
    )
  }
}

export const create = mutation({
  args: {
    groupId: v.id('groups'),
    ...billOptions,
    title: v.string(),
    amount: v.number(),
    category: billCategory,
    payerId: v.id('members'),
    billDate: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const access = await resolveGroupAccess(ctx, args.groupId, actor)
    assertNotArchived(access)
    assertActive(access, 'add expenses')

    const title = assertTitle(args.title)
    assertAmount(args.amount)
    await validateOptions(ctx, access.group, args)
    const billDate = assertBillDate(args.billDate)
    await assertGroupMember(ctx, args.groupId, args.payerId)

    // Owners may record expenses on behalf of a member; anonymous members can
    // only ever be credited as the creator of their own rows.
    const creatorId = access.member?._id ?? args.payerId
    const now = Date.now()

    await clearPendingSettlements(ctx, args.groupId)
    const billId = await ctx.db.insert('bills', {
      split: args.split,
      exchange: args.exchange,
      groupId: args.groupId,
      title,
      amount: args.amount,
      category: args.category,
      payerId: args.payerId,
      billDate,
      note: args.note?.trim() || undefined,
      creatorId,
      createdAt: now,
      updatedAt: now,
    })

    await recordAudit(ctx, {
      groupId: args.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'bill.create',
      targetTable: 'bills',
      targetId: billId,
      payload: {
        title,
        split: args.split,
        exchange: args.exchange,
        amount: args.amount,
        payerId: args.payerId,
      },
    })

    return billId
  },
})

export const update = mutation({
  args: {
    billId: v.id('bills'),
    ...billOptions,
    title: v.optional(v.string()),
    amount: v.optional(v.number()),
    category: v.optional(billCategory),
    payerId: v.optional(v.id('members')),
    billDate: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const bill = await ctx.db.get(args.billId)
    if (bill === null) throw new Error('Bill not found')

    const access = await resolveGroupAccess(ctx, bill.groupId, actor)
    assertNotArchived(access)
    assertActive(access, 'edit expenses')
    if (!access.isOwner && bill.creatorId !== access.member?._id) {
      throw new Error('You can only edit your own expenses')
    }

    const patch: {
      split?: typeof bill.split
      exchange?: typeof bill.exchange
      title?: string
      amount?: number
      category?: typeof bill.category
      payerId?: typeof bill.payerId
      billDate?: string
      note?: string
    } = {}
    if (args.split !== undefined) patch.split = args.split
    if (args.exchange !== undefined) patch.exchange = args.exchange
    if (args.title !== undefined) patch.title = assertTitle(args.title)
    if (args.amount !== undefined) {
      assertAmount(args.amount)
      patch.amount = args.amount
    }
    if (args.category !== undefined) patch.category = args.category
    if (args.billDate !== undefined)
      patch.billDate = assertBillDate(args.billDate)
    if (args.payerId !== undefined) {
      await assertGroupMember(ctx, bill.groupId, args.payerId)
      patch.payerId = args.payerId
    }
    if (args.note !== undefined) patch.note = args.note.trim() || undefined

    await validateOptions(ctx, access.group, { ...bill, ...patch })
    if (Object.keys(patch).length === 0) return

    await clearPendingSettlements(ctx, bill.groupId)
    await ctx.db.patch(args.billId, { ...patch, updatedAt: Date.now() })
    await recordAudit(ctx, {
      groupId: bill.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'bill.update',
      targetTable: 'bills',
      targetId: args.billId,
      payload: patch,
    })
  },
})

export const remove = mutation({
  args: { billId: v.id('bills') },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const bill = await ctx.db.get(args.billId)
    if (bill === null) throw new Error('Bill not found')

    const access = await resolveGroupAccess(ctx, bill.groupId, actor)
    assertNotArchived(access)
    assertActive(access, 'delete expenses')
    if (!access.isOwner && bill.creatorId !== access.member?._id) {
      throw new Error('You can only delete your own expenses')
    }

    await clearPendingSettlements(ctx, bill.groupId)
    await ctx.db.delete(args.billId)
    await recordAudit(ctx, {
      groupId: bill.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'bill.delete',
      targetTable: 'bills',
      targetId: args.billId,
      payload: { title: bill.title, amount: bill.amount },
    })
  },
})

export const get = query({
  args: { billId: v.id('bills') },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.billId)
    if (row === null) return null
    await requireGroupRead(ctx, row.groupId)
    return row
  },
})

export const list = query({
  args: {
    groupId: v.id('groups'),
    category: v.optional(billCategory),
    from: v.optional(v.string()),
    to: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireGroupRead(ctx, args.groupId)
    const bills = await ctx.db
      .query('bills')
      .withIndex('by_group_and_date', (q) => q.eq('groupId', args.groupId))
      .collect()

    return bills
      .filter(
        (bill) =>
          args.category === undefined || bill.category === args.category,
      )
      .filter((bill) => args.from === undefined || bill.billDate >= args.from)
      .filter((bill) => args.to === undefined || bill.billDate <= args.to)
      .sort(
        (a, b) =>
          a.billDate.localeCompare(b.billDate) || a.createdAt - b.createdAt,
      )
  },
})

/** Aggregates powering the analytics dashboard. */
export const summary = query({
  args: {
    groupId: v.id('groups'),
    from: v.optional(v.string()),
    to: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireGroupRead(ctx, args.groupId)
    const bills = (
      await ctx.db
        .query('bills')
        .withIndex('by_group_and_date', (q) => q.eq('groupId', args.groupId))
        .collect()
    )
      .filter((bill) => args.from === undefined || bill.billDate >= args.from)
      .filter((bill) => args.to === undefined || bill.billDate <= args.to)

    const total = bills.reduce((sum, bill) => sum + bill.amount, 0)
    const byCategory: Record<string, number> = {}
    const byDate: Record<string, number> = {}

    for (const bill of bills) {
      byCategory[bill.category] = (byCategory[bill.category] ?? 0) + bill.amount
      byDate[bill.billDate] = (byDate[bill.billDate] ?? 0) + bill.amount
    }

    return {
      total: Math.round(total * 100) / 100,
      billCount: bills.length,
      spendingDays: Object.keys(byDate).length,
      byCategory,
      byDate,
    }
  },
})
