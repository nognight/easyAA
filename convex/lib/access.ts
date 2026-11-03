import { getAuthUserId } from '@convex-dev/auth/server'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'

/**
 * Who is calling a Convex function.
 *
 * Derived from the session (`ctx.auth.getUserIdentity()`), never from
 * client-supplied arguments, so a mutation cannot claim to be somebody else.
 * The Convex Auth user id doubles as the group owner id.
 */
export interface Actor {
  /** Convex Auth user id of the signed-in user, null when signed out. */
  userId: Id<'users'> | null
}

export interface GroupAccess {
  actor: Actor
  group: Doc<'groups'>
  /** The signed-in user owns this group. */
  isOwner: boolean
  /** The caller's member row, when they act as a participant. */
  member: Doc<'members'> | null
  /** Every write on expenses requires an owner or an active member. */
  isActiveParticipant: boolean
}

/** Reads the signed-in user from the session; `null` when signed out. */
export async function getActor(ctx: QueryCtx | MutationCtx): Promise<Actor> {
  return { userId: await getAuthUserId(ctx) }
}

/** Resolves the caller; throws when nobody is signed in. */
export async function requireActor(
  ctx: QueryCtx | MutationCtx,
): Promise<Actor & { userId: Id<'users'> }> {
  const { userId } = await getActor(ctx)
  if (userId === null) {
    throw new Error('You must be signed in to do that')
  }
  return { userId }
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
 * There are two ways in: the owner is matched by user id, participants by the
 * `userId` stored on their member row. Joining through a QR code signs the
 * visitor in anonymously, so every member row has a real user id and a
 * mutation can reject edits to somebody else's expense.
 */
export async function resolveGroupAccess(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<'groups'>,
  actor: Actor,
): Promise<GroupAccess> {
  const group = await getGroupOrThrow(ctx, groupId)
  const isOwner = actor.userId !== null && actor.userId === group.ownerId

  let member: Doc<'members'> | null = null
  const { userId } = actor
  if (userId !== null) {
    member = await ctx.db
      .query('members')
      .withIndex('by_group_and_user', (q) =>
        q.eq('groupId', groupId).eq('userId', userId),
      )
      .first()
  }

  return {
    actor,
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

/** Private group data is available to its owner and current participants. */
export async function requireGroupRead(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<'groups'>,
) {
  const actor = await requireActor(ctx)
  const access = await resolveGroupAccess(ctx, groupId, actor)
  assertActive(access, 'read group data')
  return access
}
