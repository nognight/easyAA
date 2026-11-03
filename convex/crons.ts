import { cronJobs } from 'convex/server'
import { internal } from './_generated/api'

const crons = cronJobs()
crons.interval(
  'purge expired audit logs',
  { hours: 1 },
  internal.auditLogs.purgeExpired,
  { maxBatches: 1 },
)
export default crons
