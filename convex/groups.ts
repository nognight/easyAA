import { getAuthUserId } from '@convex-dev/auth/server'
import { v } from 'convex/values'
import { mutation, query } from './_generated/server'
import {
  assertOwner,
  getGroupOrThrow,
  requireActor,
  requireGroupRead,
  resolveGroupAccess,
} from './lib/access'
import { recordAudit } from './lib/audit'
import { generateUniqueInviteCode } from './lib/codes'
import { groupStatus } from './lib/validators'

/**
 * Creates a group for the signed-in user, plus a unique invite code and the
 * owner's member row.
 */
export const create = mutation({
  args: {
    name: v.string(),
    ownerName: v.optional(v.string()),
    qrCodeUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireActor(ctx)

    const name = args.name.trim()
    if (name.length < 3) {
      throw new Error('Group name must be at least 3 characters')
    }

    const ownerName = args.ownerName?.trim() || 'Owner'

    const inviteCode = await generateUniqueInviteCode(ctx)
    const now = Date.now()

    const groupId = await ctx.db.insert('groups', {
      name,
      ownerId: userId,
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
      userId,
    })

    await recordAudit(ctx, {
      groupId,
      actorId: userId,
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
    await requireGroupRead(ctx, args.groupId)
    return await ctx.db.get(args.groupId)
  },
})

export const getByInviteCode = query({
  args: { inviteCode: v.string() },
  handler: async (ctx, args) => {
    const group = await ctx.db
      .query('groups')
      .withIndex('by_invite_code', (q) =>
        q.eq('inviteCode', args.inviteCode.trim().toUpperCase()),
      )
      .first()
    return group === null
      ? null
      : { _id: group._id, name: group.name, status: group.status }
  },
})

/** Groups owned by the signed-in user. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    return await ctx.db
      .query('groups')
      .withIndex('by_owner', (q) => q.eq('ownerId', userId))
      .collect()
  },
})

export const update = mutation({
  args: {
    groupId: v.id('groups'),
    name: v.optional(v.string()),
    qrCodeUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const access = await resolveGroupAccess(ctx, args.groupId, actor)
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
      actorId: actor.userId,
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
  args: { groupId: v.id('groups'), status: groupStatus },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const access = await resolveGroupAccess(ctx, args.groupId, actor)
    assertOwner(access, 'archive the group')

    if (access.group.status === args.status) return

    await ctx.db.patch(args.groupId, {
      status: args.status,
      closedAt: args.status === 'ARCHIVED' ? Date.now() : undefined,
    })
    await recordAudit(ctx, {
      groupId: args.groupId,
      actorId: actor.userId,
      actorType: 'OWNER',
      action: args.status === 'ARCHIVED' ? 'group.archive' : 'group.reopen',
      targetTable: 'groups',
      targetId: args.groupId,
    })
  },
})

/** Read-only audit trail; only the owner may see it. */
export const auditLogs = query({
  args: { groupId: v.id('groups'), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const group = await getGroupOrThrow(ctx, args.groupId)
    const userId = await getAuthUserId(ctx)
    if (userId === null || userId !== group.ownerId) {
      throw new Error('Only the group owner can read the audit log')
    }
    return await ctx.db
      .query('auditLogs')
      .withIndex('by_group_and_created_at', (q) =>
        q.eq('groupId', args.groupId),
      )
      .order('desc')
      .take(Math.min(500, Math.max(1, Math.floor(args.limit ?? 100))))
  },
})
