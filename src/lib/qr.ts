/**
 * Builds the public join URL for a group's invite code.
 *
 * Uses `VITE_APP_BASE_URL` when configured, falling back to the current
 * browser origin (or a relative `/join/<code>` path during SSR/tests).
 */
export function buildJoinUrl(inviteCode: string): string {
  const code = inviteCode.trim().toUpperCase()
  const configured = import.meta.env.VITE_APP_BASE_URL?.trim()
  const base =
    configured || (typeof window !== 'undefined' ? window.location.origin : '')
  const trimmedBase = base.replace(/\/+$/, '')
  return trimmedBase ? `${trimmedBase}/join/${code}` : `/join/${code}`
}

/** Public QR image URL encoding the join link for `inviteCode`. */
export function buildQrImageUrl(joinUrlOrCode: string, size = 96): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
    joinUrlOrCode,
  )}`
}
