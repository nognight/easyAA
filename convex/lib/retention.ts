/**
 * Retention window for the audit trail, in days.
 *
 * Read from the deployment environment (`AUDIT_LOG_TTL_DAYS`), so operators can
 * shorten or lengthen retention without a code change. Convex env vars are
 * strings, so the value is parsed defensively: anything that is not a positive
 * integer falls back to the built-in default.
 */
export const DEFAULT_AUDIT_LOG_TTL_DAYS = 14

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Parses a raw env value, returning `null` when it is not a usable day count. */
export function parseTtlDays(raw: string | undefined | null): number | null {
  if (raw === undefined || raw === null) return null
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const days = Number(trimmed)
  if (!Number.isFinite(days) || !Number.isInteger(days) || days <= 0) {
    return null
  }
  return days
}

/** Effective TTL in days: `AUDIT_LOG_TTL_DAYS` when valid, else 14. */
export function auditLogTtlDays(): number {
  const env = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env
  return parseTtlDays(env?.AUDIT_LOG_TTL_DAYS) ?? DEFAULT_AUDIT_LOG_TTL_DAYS
}

/** Effective TTL in milliseconds. */
export function auditLogTtlMs(): number {
  return auditLogTtlDays() * MS_PER_DAY
}

/**
 * Expiry timestamp stamped on every audit row: `createdAt + TTL`.
 *
 * Storing the deadline on the row (rather than computing "older than 14 days"
 * at purge time) means a later `.env` change only affects rows written after
 * it — history keeps the retention it was created under.
 */
export function auditLogExpiresAt(createdAt: number): number {
  return createdAt + auditLogTtlMs()
}
