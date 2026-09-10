import type { MutationCtx, QueryCtx } from '../_generated/server'

// Invite codes avoid ambiguous glyphs (0/O, 1/I/L) so they survive being read
// off a phone screen or re-typed from a printed QR sheet.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6

export function generateInviteCode(): string {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return code
}

/** Generates an invite code that is not taken yet (inviteCode is indexed). */
export async function generateUniqueInviteCode(
  ctx: QueryCtx | MutationCtx,
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = generateInviteCode()
    const existing = await ctx.db
      .query('groups')
      .withIndex('by_invite_code', (q) => q.eq('inviteCode', code))
      .first()
    if (existing === null) return code
  }
  throw new Error('Could not generate a unique invite code, please retry')
}
