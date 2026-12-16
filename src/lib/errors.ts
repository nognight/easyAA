/**
 * Turns a Convex or network error into a concise message suitable for an
 * inline alert. Strips Convex's `[CONVEX ...]` request prefix and server stack
 * tail when present.
 */
export function readableError(cause: unknown, fallback: string): string {
  if (cause instanceof Error) {
    const cleaned = cause.message
      .replace(/^\[.*?\]\s*/, '')
      .replace(/^Server Error\s+Uncaught Error:\s*/i, '')
      .split('\n')[0]
      .replace(/\s+at\s+\S+\s+\(.*\)$/, '')
      .trim()
    if (cleaned.length > 0) return cleaned
  }
  return fallback
}
