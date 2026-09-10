import { v } from 'convex/values'

export const groupStatus = v.union(v.literal('ACTIVE'), v.literal('ARCHIVED'))

export const memberStatus = v.union(v.literal('ACTIVE'), v.literal('LEFT'))

export const billCategory = v.union(
  v.literal('TRANSPORTATION'),
  v.literal('ACCOMMODATION'),
  v.literal('FOOD'),
  v.literal('TICKETS'),
  v.literal('MISC'),
)

export const actorType = v.union(
  v.literal('OWNER'),
  v.literal('MEMBER'),
  v.literal('SYSTEM'),
)

export const settlementStatus = v.union(
  v.literal('PENDING'),
  v.literal('SETTLED'),
)

/**
 * The caller performing a mutation.
 *
 * Convex Auth is not wired up yet, so callers identify themselves explicitly:
 * a registered owner passes `ownerId`, an anonymous member passes `memberId`.
 * Once auth lands, this object is derived from `ctx.auth.getUserIdentity()`.
 */
export const actor = v.object({
  ownerId: v.optional(v.string()),
  memberId: v.optional(v.id('members')),
})
