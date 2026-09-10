import { v } from 'convex/values'
import { mutation, query } from './_generated/server'
import { recordAudit } from './lib/audit'
import { assertOwner, resolveGroupAccess } from './lib/access'
import { generateUniqueInviteCode } from './lib/codes'
import { actor, groupStatus } from './lib/validators'

/** Creates a group, a unique invite code and the owner's member row. */
export const create = mutation({
  args: {
    name: v.string(),
    ownerId: v.string(),
    ownerName: v.optional(v.string()),
    qrCodeUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const name = args.name.trim()
    if (name.length < 3) {
      throw new Error('Group name must be at least 3 characters')
    }

    const ownerName = args.ownerName?.trim() || 'Owner'

    const inviteCode = await generateUniqueInviteCode(ctx)
    const now = Date.now()

    const groupId = await ctx.db.insert('groups', {
      name,
      ownerId: args.ownerId,
      inviteCode,
      qrCodeUrl: args.qrCodeUrl,
      status: 'ACTIVE',
      createdAt: now,
    })

    // The owner starts out as a regular member so the AA math has a payer row.
    const memberId = await ctx.db.insert('members', {
      groupId,
      name: ownerName,
      status: 'ACTIVE',
      joinedAt: now,
    })

    await recordAudit(ctx, {
      groupId,
      actorId: args.ownerId,
      actorType: 'OWNER',
      action: 'group.create',
      targetTable: 'groups',
      targetId: groupId,
      payload: { name, inviteCode, memberId, ownerName },
    })

    return { groupId, memberId, inviteCode }
  },
})

export const get = query({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.groupId)
  },
})

export const getByInviteCode = query({
  args: { inviteCode: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('groups')
      .withIndex('by_invite_code', (q) =>
        q.eq('inviteCode', args.inviteCode.trim().toUpperCase()),
      )
      .first()
  },
})

export const listByOwner = query({
  args: { ownerId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('groups')
      .withIndex('by_owner', (q) => q.eq('ownerId', args.ownerId))
      .collect()
  },
})

export const update = mutation({
  args: {
    groupId: v.id('groups'),
    name: v.optional(v.string()),
    qrCodeUrl: v.optional(v.string()),
    actor,
  },
  handler: async (ctx, args) => {
    const access = await resolveGroupAccess(ctx, args.groupId, args.actor)
    assertOwner(access, 'rename the group')

    const patch: { name?: string; qrCodeUrl?: string } = {}
    if (args.name !== undefined) {
      const name = args.name.trim()
      if (name.length < 3) {
        throw new Error('Group name must be at least 3 characters')
      }
      patch.name = name
    }
    if (args.qrCodeUrl !== undefined) patch.qrCodeUrl = args.qrCodeUrl

    await ctx.db.patch(args.groupId, patch)
    await recordAudit(ctx, {
      groupId: args.groupId,
      actorId: args.actor.ownerId,
      actorType: 'OWNER',
      action: 'group.update',
      targetTable: 'groups',
      targetId: args.groupId,
      payload: patch,
    })
  },
})

/** Closes a group; archived groups stay readable but reject financial writes. */
export const setStatus = mutation({
  args: { groupId: v.id('groups'), status: groupStatus, actor },
  handler: async (ctx, args) => {
    const access = await resolveGroupAccess(ctx, args.groupId, args.actor)
    assertOwner(access, 'archive the group')

    if (access.group.status === args.status) return

    await ctx.db.patch(args.groupId, {
      status: args.status,
      closedAt: args.status === 'ARCHIVED' ? Date.now() : undefined,
    })
    await recordAudit(ctx, {
      groupId: args.groupId,
      actorId: args.actor.ownerId,
      actorType: 'OWNER',
      action: args.status === 'ARCHIVED' ? 'group.archive' : 'group.reopen',
      targetTable: 'groups',
      targetId: args.groupId,
    })
  },
})

export const auditLogs = query({
  args: { groupId: v.id('groups'), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('auditLogs')
      .withIndex('by_group_and_created_at', (q) =>
        q.eq('groupId', args.groupId),
      )
      .order('desc')
      .take(args.limit ?? 100)
  },
})
