import { getAuthUserId } from '@convex-dev/auth/server'
import { v } from 'convex/values'
import { DEFAULT_GROUP_CURRENCY, normalizeCurrency } from '../shared/currency'
import type { Doc } from './_generated/dataModel'
import { mutation, query } from './_generated/server'
import {
  assertNotArchived,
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
    currency: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireActor(ctx)

    const name = args.name.trim()
    if (name.length < 3) {
      throw new Error('Group name must be at least 3 characters')
    }

    const user = await ctx.db.get(userId)
    const profileName =
      typeof user?.name === 'string' ? user.name.trim() : undefined
    const ownerName = args.ownerName?.trim() || profileName || 'Owner'
    const currency = normalizeCurrency(args.currency ?? DEFAULT_GROUP_CURRENCY)

    const inviteCode = await generateUniqueInviteCode(ctx)
    const now = Date.now()

    const groupId = await ctx.db.insert('groups', {
      name,
      ownerId: userId,
      inviteCode,
      qrCodeUrl: args.qrCodeUrl,
      currency,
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
      payload: { name, inviteCode, memberId, ownerName, currency },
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

/**
 * Safe group lookup for the UI shell: validates the id string and returns a
 * tagged status instead of throwing on bad ids, missing groups, or guests.
 */
export const viewer = query({
  args: { groupId: v.string() },
  handler: async (ctx, args) => {
    const normalizedId = ctx.db.normalizeId('groups', args.groupId)
    if (normalizedId === null) {
      return { status: 'not_found' as const }
    }

    const userId = await getAuthUserId(ctx)
    if (userId === null) {
      return { status: 'unauthenticated' as const }
    }

    const group = await ctx.db.get(normalizedId)
    if (group === null) {
      return { status: 'not_found' as const }
    }

    const access = await resolveGroupAccess(ctx, normalizedId, { userId })
    if (!access.isActiveParticipant) {
      return { status: 'forbidden' as const }
    }

    return {
      status: 'ok' as const,
      group,
      isOwner: access.isOwner,
      member: access.member,
    }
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

/** Groups owned by or joined by the signed-in user, newest first. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []

    const owned = await ctx.db
      .query('groups')
      .withIndex('by_owner', (q) => q.eq('ownerId', userId))
      .collect()

    const memberships = await ctx.db
      .query('members')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .collect()

    const byId = new Map<string, Doc<'groups'>>()
    for (const group of owned) {
      byId.set(group._id, group)
    }

    for (const membership of memberships) {
      if (membership.status !== 'ACTIVE' || byId.has(membership.groupId)) {
        continue
      }
      const group = await ctx.db.get(membership.groupId)
      if (group !== null) {
        byId.set(group._id, group)
      }
    }

    return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt)
  },
})

export const update = mutation({
  args: {
    groupId: v.id('groups'),
    name: v.optional(v.string()),
    qrCodeUrl: v.optional(v.string()),
    currency: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actor = await requireActor(ctx)
    const access = await resolveGroupAccess(ctx, args.groupId, actor)
    assertOwner(access, 'rename the group')

    const patch: { name?: string; qrCodeUrl?: string; currency?: string } = {}
    if (args.name !== undefined) {
      const name = args.name.trim()
      if (name.length < 3) {
        throw new Error('Group name must be at least 3 characters')
      }
      patch.name = name
    }
    if (args.qrCodeUrl !== undefined) patch.qrCodeUrl = args.qrCodeUrl
    if (args.currency !== undefined) {
      const currency = normalizeCurrency(args.currency)
      if (currency !== access.group.currency) {
        assertNotArchived(access)
        // Legacy groups may record their original currency once.
        if (access.group.currency !== undefined) {
          const [bill, settlement] = await Promise.all([
            ctx.db
              .query('bills')
              .withIndex('by_group', (q) => q.eq('groupId', args.groupId))
              .first(),
            ctx.db
              .query('settlements')
              .withIndex('by_group', (q) => q.eq('groupId', args.groupId))
              .first(),
          ])
          if (bill || settlement) {
            throw new Error(
              'Cannot change currency while bills or settlements exist',
            )
          }
        }
        patch.currency = currency
      }
    }

    if (Object.keys(patch).length === 0) return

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
