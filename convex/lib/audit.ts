import type { Infer } from 'convex/values'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import type { actorType } from './validators'

export type ActorType = Infer<typeof actorType>

export interface AuditEntry {
  groupId: Id<'groups'>
  actorId?: string
  actorType: ActorType
  action: string
  targetTable?: string
  targetId?: string
  payload?: unknown
}

/**
 * Appends an audit entry. Called inside the same mutation as the write it
 * describes, so Convex's transaction keeps the log and the data in sync.
 */
export async function recordAudit(
  ctx: MutationCtx,
  entry: AuditEntry,
): Promise<void> {
  await ctx.db.insert('auditLogs', {
    groupId: entry.groupId,
    actorId: entry.actorId,
    actorType: entry.actorType,
    action: entry.action,
    targetTable: entry.targetTable,
    targetId: entry.targetId,
    payload: entry.payload,
    createdAt: Date.now(),
  })
}
