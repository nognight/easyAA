import { authTables } from '@convex-dev/auth/server'
import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'
import {
  billCategory,
  billOptions,
  groupStatus,
  memberStatus,
} from './lib/validators'

export default defineSchema({
  // users / authSessions / authAccounts / authRefreshTokens /
  // authVerificationCodes / authRateLimits / authVerifiers — owned by
  // Convex Auth. The `users` table is extended with an optional `name`, which
  // the password provider stores on sign-up.
  ...authTables,

  groups: defineTable({
    name: v.string(),
    /**
     * Convex Auth user id (`users._id`) of the registered owner.
     *
     * Stored as a plain string so rows created before auth was wired up stay
     * readable; always compare it against the signed-in user id.
     */
    ownerId: v.string(),
    inviteCode: v.string(),
    qrCodeUrl: v.optional(v.string()),
    currency: v.optional(v.string()),
    status: groupStatus,
    createdAt: v.number(),
    closedAt: v.optional(v.number()),
  })
    .index('by_invite_code', ['inviteCode'])
    .index('by_owner', ['ownerId']),

  members: defineTable({
    groupId: v.id('groups'),
    name: v.string(),
    status: memberStatus,
    joinedAt: v.number(),
    leftAt: v.optional(v.number()),
    /**
     * The user this row belongs to: the owner's user id, or the anonymous
     * user created when someone joins with a QR code. Older rows have none
     * and are only reachable through the owner.
     */
    userId: v.optional(v.string()),
  })
    .index('by_group', ['groupId'])
    .index('by_group_and_status', ['groupId', 'status'])
    .index('by_group_and_name', ['groupId', 'name'])
    .index('by_group_and_user', ['groupId', 'userId'])
    .index('by_user', ['userId']),

  bills: defineTable({
    ...billOptions,
    groupId: v.id('groups'),
    title: v.string(),
    amount: v.number(),
    category: billCategory,
    payerId: v.id('members'),
    billDate: v.string(),
    note: v.optional(v.string()),
    creatorId: v.id('members'),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_group', ['groupId'])
    .index('by_group_and_date', ['groupId', 'billDate'])
    .index('by_group_and_payer', ['groupId', 'payerId'])
    .index('by_creator', ['creatorId']),

  settlements: defineTable({
    groupId: v.id('groups'),
    fromMemberId: v.id('members'),
    toMemberId: v.id('members'),
    amount: v.number(),
    status: v.optional(v.union(v.literal('PENDING'), v.literal('SETTLED'))),
    createdAt: v.number(),
  })
    .index('by_group', ['groupId'])
    .index('by_group_and_status', ['groupId', 'status']),

  /**
   * Append-only audit trail. One row per write that touches a group, written
   * in the same transaction as the change it describes (see `lib/audit.ts`).
   *
   * Retention is per-row: `expiresAt = createdAt + AUDIT_LOG_TTL_DAYS`
   * (default 14 days), stamped at write time so an env change never rewrites
   * the past. `auditLogs.purgeExpired` deletes rows whose deadline has passed.
   */
  auditLogs: defineTable({
    groupId: v.id('groups'),
    /**
     * Tenant scope for shared deployments. Single-product installs keep the
     * default bucket, so the column costs nothing and can be filtered on later.
     */
    organizationId: v.optional(v.string()),
    actorId: v.optional(v.string()),
    actorType: v.union(
      v.literal('OWNER'),
      v.literal('MEMBER'),
      v.literal('SYSTEM'),
    ),
    action: v.string(),
    targetTable: v.optional(v.string()),
    targetId: v.optional(v.string()),
    payload: v.optional(v.any()),
    createdAt: v.number(),
    /** TTL deadline; purge deletes rows with `expiresAt <= now`. */
    expiresAt: v.number(),
  })
    .index('by_group', ['groupId'])
    .index('by_group_and_created_at', ['groupId', 'createdAt'])
    .index('by_organization_and_created_at', ['organizationId', 'createdAt'])
    .index('by_organization_and_action', ['organizationId', 'action'])
    .index('by_target', ['targetTable', 'targetId'])
    .index('by_expires_at', ['expiresAt']),
})
