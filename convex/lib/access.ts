import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'

export interface Actor {
  ownerId?: string
  memberId?: Id<'members'>
}

export interface GroupAccess {
  group: Doc<'groups'>
  /** Owner credentials that match the group's `ownerId`. */
  isOwner: boolean
  /** The caller's member row, when they act as an anonymous participant. */
  member: Doc<'members'> | null
  /** Every write on expenses requires an owner or an active member. */
  isActiveParticipant: boolean
}

export async function getGroupOrThrow(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<'groups'>,
): Promise<Doc<'groups'>> {
  const group = await ctx.db.get(groupId)
  if (group === null) {
    throw new Error('Group not found')
  }
  return group
}

/**
 * Resolves what the caller is allowed to do inside a group.
 *
 * Anonymous members are matched by `memberId`, so a mutation can reject edits
 * to someone else's expense without trusting a client-supplied display name.
 * Once Convex Auth lands, `Actor` is derived from `ctx.auth.getUserIdentity()`.
 */
export async function resolveGroupAccess(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<'groups'>,
  actor: Actor,
): Promise<GroupAccess> {
  const group = await getGroupOrThrow(ctx, groupId)
  const isOwner = actor.ownerId !== undefined && actor.ownerId === group.ownerId

  let member: Doc<'members'> | null = null
  if (!isOwner && actor.memberId !== undefined) {
    const candidate = await ctx.db.get(actor.memberId)
    if (candidate !== null && candidate.groupId === groupId) {
      member = candidate
    }
  }

  return {
    group,
    isOwner,
    member,
    isActiveParticipant:
      isOwner || (member !== null && member.status === 'ACTIVE'),
  }
}

export function assertOwner(access: GroupAccess, action: string): void {
  if (!access.isOwner) {
    throw new Error(`Only the group owner can ${action}`)
  }
}

export function assertActive(access: GroupAccess, action: string): void {
  if (!access.isActiveParticipant) {
    throw new Error(`Only an active member of the group can ${action}`)
  }
}

/** Archived groups are read-only for every financial mutation. */
export function assertNotArchived(access: GroupAccess): void {
  if (access.group.status === 'ARCHIVED') {
    throw new Error('This group is archived and is read-only')
  }
}
