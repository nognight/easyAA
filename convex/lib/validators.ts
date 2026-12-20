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

export const billOptions = {
  split: v.optional(
    v.union(
      v.null(),
      v.object({
        mode: v.union(
          v.literal('selected'),
          v.literal('weights'),
          v.literal('percent'),
        ),
        entries: v.array(
          v.object({ memberId: v.id('members'), weight: v.number() }),
        ),
      }),
    ),
  ),
  exchange: v.optional(
    v.union(
      v.null(),
      v.object({
        currency: v.string(),
        original: v.number(),
        rate: v.number(),
      }),
    ),
  ),
}
