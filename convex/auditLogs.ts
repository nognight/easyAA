import { v } from 'convex/values'
import type { MutationCtx } from './_generated/server'
import { internalMutation, query } from './_generated/server'
import { getGroupOrThrow, requireActor } from './lib/access'
import { auditLogTtlDays } from './lib/retention'

/** Maximum rows deleted per purge batch; the caller loops until it hits 0. */
export const PURGE_BATCH_SIZE = 500

/**
 * Requests a page of audit rows for one group, newest first.
 *
 * Read-only and owner-scoped: the caller never supplies an identity, it is
 * resolved from the session, so a member of another group cannot read this
 * trail. `before` pages backwards through history.
 */
export const list = query({
  args: {
    groupId: v.id('groups'),
    limit: v.optional(v.number()),
    before: v.optional(v.number()),
    action: v.optional(v.string()),
    actorType: v.optional(
      v.union(v.literal('OWNER'), v.literal('MEMBER'), v.literal('SYSTEM')),
    ),
  },
  handler: async (ctx, args) => {
    const group = await getGroupOrThrow(ctx, args.groupId)
    const { userId } = await requireActor(ctx)
    if (userId !== group.ownerId) {
      throw new Error('Only the group owner can read the audit log')
    }

    const limit = Math.min(Math.max(args.limit ?? 100, 1), 500)

    // The index only supports the group + time ordering, so action /
    // actorType filters are applied after the scan. That keeps the common
    // "latest N" query a pure index range read.
    const rows = await ctx.db
      .query('auditLogs')
      .withIndex('by_group_and_created_at', (q) =>
        args.before === undefined
          ? q.eq('groupId', args.groupId)
          : q.eq('groupId', args.groupId).lt('createdAt', args.before),
      )
      .order('desc')
      .filter((q) => {
        const clauses = []
        if (args.action !== undefined) {
          clauses.push(q.eq(q.field('action'), args.action))
        }
        if (args.actorType !== undefined) {
          clauses.push(q.eq(q.field('actorType'), args.actorType))
        }
        return clauses.length === 0 ? true : q.and(...clauses)
      })
      .take(limit)

    // Cursor for the next page: the oldest row returned.
    const nextBefore =
      rows.length === limit ? rows[rows.length - 1]?.createdAt : undefined

    return { rows, nextBefore }
  },
})

/**
 * Retention settings for the UI ("logs are kept for N days").
 *
 * `ttlDays` is the effective value after env parsing, so it reflects the
 * 14-day fallback when `AUDIT_LOG_TTL_DAYS` is missing or malformed.
 */
export const retention = query({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const group = await getGroupOrThrow(ctx, args.groupId)
    const { userId } = await requireActor(ctx)
    if (userId !== group.ownerId) {
      throw new Error('Only the group owner can read the audit log settings')
    }
    return { ttlDays: auditLogTtlDays() }
  },
})

/**
 * Deletes up to one batch of expired rows and returns how many went away.
 *
 * A single batch is capped so the delete stays well inside Convex's per-
 * transaction write limits even when a large backlog has piled up.
 */
async function purgeBatch(ctx: MutationCtx): Promise<number> {
  const now = Date.now()
  const expired = await ctx.db
    .query('auditLogs')
    .withIndex('by_expires_at', (q) => q.lte('expiresAt', now))
    .take(PURGE_BATCH_SIZE)

  for (const row of expired) {
    await ctx.db.delete(row._id)
  }
  return expired.length
}

/**
 * Purges audit rows whose TTL has elapsed.
 *
 * Intended to run on a schedule (Convex cron / external scheduler). It is an
 * internal mutation, so it is not callable from clients. Each invocation
 * deletes at most `maxBatches` × `PURGE_BATCH_SIZE` rows and reports whether
 * more remain, so a big backlog is drained over several runs.
 */
export const purgeExpired = internalMutation({
  args: { maxBatches: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const maxBatches = Math.max(args.maxBatches ?? 10, 1)
    let deleted = 0
    let batches = 0
    let done = false

    while (batches < maxBatches) {
      const removed = await purgeBatch(ctx)
      deleted += removed
      batches += 1
      if (removed < PURGE_BATCH_SIZE) {
        done = true
        break
      }
    }

    return { deleted, batches, done, ttlDays: auditLogTtlDays() }
  },
})
