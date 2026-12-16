import { getAuthUserId } from '@convex-dev/auth/server'
import { v } from 'convex/values'
import type { Doc, Id } from './_generated/dataModel'
import type { MutationCtx } from './_generated/server'
import { mutation, query } from './_generated/server'
import {
  assertActive,
  assertNotArchived,
  assertOwner,
  requireActor,
  requireGroupRead,
  resolveGroupAccess,
} from './lib/access'
import { recordAudit } from './lib/audit'
import { clearPendingSettlements } from './lib/settlements'
import { memberStatus } from './lib/validators'

/**
 * Joining a group is account-free in the product sense: the invite screen
 * signs the visitor in anonymously, so we know *which user* the member row
 * belongs to without asking them to register.
 */
/** Anonymous join: a display name that is unique inside the group. */
export const join = mutation({
  args: { inviteCode: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    const { userId } = await requireActor(ctx)

    const inviteCode = args.inviteCode.trim().toUpperCase()
    const group = await ctx.db
      .query('groups')
      .withIndex('by_invite_code', (q) => q.eq('inviteCode', inviteCode))
      .first()

    if (group === null) {
      throw new Error('Invite code not found')
    }

    const name = args.name.trim()
    if (name.length < 2) {
      throw new Error('Display name must be at least 2 characters')
    }

    if (group.status === 'ARCHIVED') {
      throw new Error('This group is archived and no longer accepts members')
    }

    const existing = await ctx.db
      .query('members')
      .withIndex('by_group_and_user', (q) =>
        q.eq('groupId', group._id).eq('userId', userId),
      )
      .first()
    if (existing?.status === 'ACTIVE')
      throw new Error('You have already joined this group')

    const taken = await ctx.db
      .query('members')
      .withIndex('by_group_and_name', (q) =>
        q.eq('groupId', group._id).eq('name', name),
      )
      .first()

    if (taken !== null && taken._id !== existing?._id) {
      throw new Error('That display name is already taken in this group')
    }

    if (existing !== null) {
      await ctx.db.patch(existing._id, {
        name,
        status: 'ACTIVE',
        leftAt: undefined,
      })
      await recordAudit(ctx, {
        groupId: group._id,
        actorId: userId,
        actorType: 'MEMBER',
        action: 'member.rejoin',
        targetTable: 'members',
        targetId: existing._id,
      })
      return { groupId: group._id, memberId: existing._id }
    }

    await clearPendingSettlements(ctx, group._id)
    const memberId = await ctx.db.insert('members', {
      groupId: group._id,
      name,
      status: 'ACTIVE',
      joinedAt: Date.now(),
      userId,
    })

    await recordAudit(ctx, {
      groupId: group._id,
      actorId: userId,
      actorType: 'MEMBER',
      action: 'member.join',
      targetTable: 'members',
      targetId: memberId,
      payload: { name },
    })

    return { groupId: group._id, memberId }
  },
})

/** Owner-only: add a named participant directly without an invite scan. */
export const add = mutation({
  args: { groupId: v.id('groups'), name: v.string() },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const access = await resolveGroupAccess(ctx, args.groupId, actor)
    assertNotArchived(access)
    assertOwner(access, 'add members')

    const name = args.name.trim()
    if (name.length < 2) {
      throw new Error('Display name must be at least 2 characters')
    }

    const taken = await ctx.db
      .query('members')
      .withIndex('by_group_and_name', (q) =>
        q.eq('groupId', args.groupId).eq('name', name),
      )
      .first()

    if (taken !== null) {
      throw new Error('That display name is already taken in this group')
    }

    await clearPendingSettlements(ctx, args.groupId)
    const memberId = await ctx.db.insert('members', {
      groupId: args.groupId,
      name,
      status: 'ACTIVE',
      joinedAt: Date.now(),
    })

    await recordAudit(ctx, {
      groupId: args.groupId,
      actorId: actor.userId,
      actorType: 'OWNER',
      action: 'member.add',
      targetTable: 'members',
      targetId: memberId,
      payload: { name },
    })

    return { memberId }
  },
})

export const list = query({
  args: {
    groupId: v.id('groups'),
    status: v.optional(memberStatus),
    activeOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireGroupRead(ctx, args.groupId)
    const { status } = args
    if (status !== undefined) {
      return await ctx.db
        .query('members')
        .withIndex('by_group_and_status', (q) =>
          q.eq('groupId', args.groupId).eq('status', status),
        )
        .collect()
    }

    const members = await ctx.db
      .query('members')
      .withIndex('by_group', (q) => q.eq('groupId', args.groupId))
      .collect()

    return args.activeOnly === true
      ? members.filter((member) => member.status === 'ACTIVE')
      : members
  },
})

export const get = query({
  args: { memberId: v.id('members') },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.memberId)
    if (row === null) return null
    await requireGroupRead(ctx, row.groupId)
    return row
  },
})

/** The signed-in user's member row in a group, if any. */
export const me = query({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    return await ctx.db
      .query('members')
      .withIndex('by_group_and_user', (q) =>
        q.eq('groupId', args.groupId).eq('userId', userId),
      )
      .first()
  },
})

async function assertRenamable(
  ctx: MutationCtx,
  args: { memberId: Id<'members'>; name: string },
  member: Doc<'members'>,
): Promise<void> {
  const name = args.name.trim()
  if (name.length < 2) {
    throw new Error('Display name must be at least 2 characters')
  }
  const taken = await ctx.db
    .query('members')
    .withIndex('by_group_and_name', (q) =>
      q.eq('groupId', member.groupId).eq('name', name),
    )
    .first()
  if (taken !== null && taken._id !== member._id) {
    throw new Error('That display name is already taken in this group')
  }
}

/** Owners rename members; members rename only themselves. */
export const rename = mutation({
  args: { memberId: v.id('members'), name: v.string() },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const member = await ctx.db.get(args.memberId)
    if (member === null) throw new Error('Member not found')

    const access = await resolveGroupAccess(ctx, member.groupId, actor)
    const isSelf = access.member?._id === member._id
    if (!access.isOwner && !isSelf) {
      throw new Error('You can only rename yourself')
    }
    assertNotArchived(access)

    await assertRenamable(ctx, args, member)

    const name = args.name.trim()
    await ctx.db.patch(args.memberId, { name })
    await recordAudit(ctx, {
      groupId: member.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'member.rename',
      targetTable: 'members',
      targetId: args.memberId,
      payload: { from: member.name, to: name },
    })
  },
})

/** Soft delete: `status = LEFT`, historical bills and settlements survive. */
export const leave = mutation({
  args: { memberId: v.id('members') },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const member = await ctx.db.get(args.memberId)
    if (member === null) throw new Error('Member not found')

    const access = await resolveGroupAccess(ctx, member.groupId, actor)
    const isSelf = access.member?._id === member._id
    if (!access.isOwner && !isSelf) {
      throw new Error('You can only leave the group yourself')
    }
    assertActive(access, 'leave the group')

    if (member.status === 'LEFT') return

    await ctx.db.patch(args.memberId, { status: 'LEFT', leftAt: Date.now() })
    await recordAudit(ctx, {
      groupId: member.groupId,
      actorId: actor.userId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'member.leave',
      targetTable: 'members',
      targetId: args.memberId,
      payload: { name: member.name },
    })
  },
})

export const remove = mutation({
  args: { memberId: v.id('members') },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const member = await ctx.db.get(args.memberId)
    if (member === null) throw new Error('Member not found')

    const access = await resolveGroupAccess(ctx, member.groupId, actor)
    assertNotArchived(access)
    assertOwner(access, 'remove members')

    if (member.status === 'LEFT') return

    await ctx.db.patch(args.memberId, { status: 'LEFT', leftAt: Date.now() })
    await recordAudit(ctx, {
      groupId: member.groupId,
      actorId: actor.userId,
      actorType: 'OWNER',
      action: 'member.remove',
      targetTable: 'members',
      targetId: args.memberId,
      payload: { name: member.name },
    })
  },
})
