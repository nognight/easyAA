import { v } from 'convex/values'
import { mutation, query } from './_generated/server'
import { recordAudit } from './lib/audit'
import {
  assertActive,
  assertNotArchived,
  assertOwner,
  resolveGroupAccess,
} from './lib/access'
import { actor, memberStatus } from './lib/validators'

/** Anonymous join: a display name that is unique inside the group. */
export const join = mutation({
  args: { inviteCode: v.string(), name: v.string() },
  handler: async (ctx, args) => {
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
      .withIndex('by_group_and_name', (q) =>
        q.eq('groupId', group._id).eq('name', name),
      )
      .first()

    if (existing !== null) {
      // Re-joining after leaving is a soft-delete reversal, not a new member.
      if (existing.status === 'LEFT') {
        await ctx.db.patch(existing._id, { status: 'ACTIVE', leftAt: undefined })
        await recordAudit(ctx, {
          groupId: group._id,
          actorId: existing._id,
          actorType: 'MEMBER',
          action: 'member.rejoin',
          targetTable: 'members',
          targetId: existing._id,
        })
        return { groupId: group._id, memberId: existing._id }
      }
      throw new Error('That display name is already taken in this group')
    }

    const memberId = await ctx.db.insert('members', {
      groupId: group._id,
      name,
      status: 'ACTIVE',
      joinedAt: Date.now(),
    })

    await recordAudit(ctx, {
      groupId: group._id,
      actorId: memberId,
      actorType: 'MEMBER',
      action: 'member.join',
      targetTable: 'members',
      targetId: memberId,
      payload: { name },
    })

    return { groupId: group._id, memberId }
  },
})

export const list = query({
  args: {
    groupId: v.id('groups'),
    status: v.optional(memberStatus),
    activeOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    if (args.status !== undefined) {
      return await ctx.db
        .query('members')
        .withIndex('by_group_and_status', (q) =>
          q.eq('groupId', args.groupId).eq('status', args.status!),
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
    return await ctx.db.get(args.memberId)
  },
})

/** Owners rename members; anonymous members rename only themselves. */
export const rename = mutation({
  args: { memberId: v.id('members'), name: v.string(), actor },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId)
    if (member === null) throw new Error('Member not found')

    const access = await resolveGroupAccess(ctx, member.groupId, args.actor)
    const isSelf = access.member?._id === member._id
    if (!access.isOwner && !isSelf) {
      throw new Error('You can only rename yourself')
    }
    assertNotArchived(access)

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

    await ctx.db.patch(args.memberId, { name })
    await recordAudit(ctx, {
      groupId: member.groupId,
      actorId: args.actor.ownerId ?? args.actor.memberId,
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
  args: { memberId: v.id('members'), actor },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId)
    if (member === null) throw new Error('Member not found')

    const access = await resolveGroupAccess(ctx, member.groupId, args.actor)
    const isSelf = access.member?._id === member._id
    if (!access.isOwner && !isSelf) {
      throw new Error('You can only leave the group yourself')
    }
    assertActive(access, 'leave the group')

    if (member.status === 'LEFT') return

    await ctx.db.patch(args.memberId, { status: 'LEFT', leftAt: Date.now() })
    await recordAudit(ctx, {
      groupId: member.groupId,
      actorId: args.actor.ownerId ?? args.actor.memberId,
      actorType: access.isOwner ? 'OWNER' : 'MEMBER',
      action: 'member.leave',
      targetTable: 'members',
      targetId: args.memberId,
      payload: { name: member.name },
    })
  },
})

export const remove = mutation({
  args: { memberId: v.id('members'), actor },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId)
    if (member === null) throw new Error('Member not found')

    const access = await resolveGroupAccess(ctx, member.groupId, args.actor)
    assertNotArchived(access)
    assertOwner(access, 'remove members')

    if (member.status === 'LEFT') return

    await ctx.db.patch(args.memberId, { status: 'LEFT', leftAt: Date.now() })
    await recordAudit(ctx, {
      groupId: member.groupId,
      actorId: args.actor.ownerId,
      actorType: 'OWNER',
      action: 'member.remove',
      targetTable: 'members',
      targetId: args.memberId,
      payload: { name: member.name },
    })
  },
})
