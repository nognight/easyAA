import { Anonymous } from '@convex-dev/auth/providers/Anonymous'
import { Password } from '@convex-dev/auth/providers/Password'
import { convexAuth } from '@convex-dev/auth/server'

import type { DataModel } from './_generated/dataModel'

/**
 * A single provider id keeps the client simple: `signIn('password', …)` with
 * `flow: 'signUp'` creates an account, `flow: 'signIn'` signs an existing one
 * in. Email verification, password reset and OAuth providers can be added
 * later without changing the flows already stored here.
 */
const password = Password<DataModel>({
  id: 'password',
  profile: (params) => {
    const email = String(params.email ?? '')
      .trim()
      .toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error('Enter a valid email address')
    }
    const name = String(params.name ?? '').trim()
    // The `users` table holds `name` / `email`; `email` is what identifies the
    // account and lets Convex Auth link a second provider to the same user.
    return name.length > 0 ? { email, name } : { email }
  },
  validatePasswordRequirements: (value) => {
    if (value.length < 6) {
      throw new Error('Password must be at least 6 characters')
    }
  },
})

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    password,
    /**
     * Keeps joining a group through a QR code account-free: the invite screen
     * signs the visitor in anonymously, so the member row is bound to a real
     * user id and `ctx.auth.getUserIdentity()` works for members too.
     */
    Anonymous,
  ],
})
