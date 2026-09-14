import type { Infer } from 'convex/values'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import { auditLogExpiresAt } from './retention'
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
  /**
   * Scoping key that lets the same audit stream serve multiple products
   * without one tenant reading another's rows. Defaults to the deployment
   * ("default") when the caller has no finer-grained tenant.
   */
  organizationId?: string
  /**
   * Optional per-row retention override, in days. Only useful for privileged
   * callers (e.g. security-critical actions that must outlive the default
   * window); ordinary writes inherit `AUDIT_LOG_TTL_DAYS`.
   */
  retentionDays?: number
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Appends an audit entry. Called inside the same mutation as the write it
 * describes, so Convex's transaction keeps the log and the data in sync.
 *
 * Every row is stamped with `expiresAt` — the TTL deadline used by the purge
 * job — so retention is decided at write time and survives later env changes.
 */
export async function recordAudit(
  ctx: MutationCtx,
  entry: AuditEntry,
): Promise<void> {
  const createdAt = Date.now()
  await ctx.db.insert('auditLogs', {
    groupId: entry.groupId,
    organizationId: entry.organizationId ?? 'default',
    actorId: entry.actorId,
    actorType: entry.actorType,
    action: entry.action,
    targetTable: entry.targetTable,
    targetId: entry.targetId,
    payload: entry.payload,
    createdAt,
    expiresAt:
      entry.retentionDays === undefined
        ? auditLogExpiresAt(createdAt)
        : createdAt + entry.retentionDays * MS_PER_DAY,
  })
}
