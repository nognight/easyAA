import { useAuthActions, useConvexAuth } from '@convex-dev/auth/react'
import type { Value } from 'convex/values'
import { hasConvex } from '~/lib/convex'

/** Signed-in state, kept in one shape whether Convex is configured or not. */
export interface AuthState {
  /** True once the session has been resolved (false while it is loading). */
  ready: boolean
  /** A user is signed in (registered or anonymous). */
  authenticated: boolean
  /** Convex Auth is available in this build. */
  enabled: boolean
  signIn: (provider: string, params: Record<string, Value>) => Promise<void>
  signOut: () => Promise<void>
}

const CONVEX_AUTH_MISSING = 'Convex Auth is not configured in this build'

/** Auth state without a Convex deployment: everything stays demo-mode. */
function useDemoAuth(): AuthState {
  return {
    ready: true,
    authenticated: false,
    enabled: false,
    signIn: async () => {
      throw new Error(CONVEX_AUTH_MISSING)
    },
    signOut: async () => {},
  }
}

/**
 * Signed-in state for the whole app.
 *
 * `useConvexAuth` / `useAuthActions` require a `ConvexAuthProvider` ancestor,
 * so this hook reads the deployment URL — a build constant, identical on every
 * render — and only then calls them. Hook order therefore never changes: the
 * same functions are called in the same order for a given build. Without a
 * `VITE_CONVEX_URL` there is no provider, so the mock-data shell gets the demo
 * state instead — `ready: true`, `enabled: false`.
 */
export function useAuth(): AuthState {
  // biome-ignore lint/correctness/useHookAtTopLevel: convexAuthEnabled is a build constant, so the branch is fixed for a given bundle
  if (!convexAuthEnabled) return useDemoAuth()

  // biome-ignore lint/correctness/useHookAtTopLevel: convexAuthEnabled is a build constant, so hooks run in a fixed order for a given bundle
  const { isLoading, isAuthenticated } = useConvexAuth()
  // biome-ignore lint/correctness/useHookAtTopLevel: convexAuthEnabled is a build constant, so hooks run in a fixed order for a given bundle
  const { signIn, signOut } = useAuthActions()
  return {
    ready: !isLoading,
    authenticated: isAuthenticated,
    enabled: true,
    signIn: async (provider, params) => {
      await signIn(provider, params)
    },
    signOut: async () => {
      await signOut()
    },
  }
}

/** True when the build has a Convex deployment to talk to. */
export const convexAuthEnabled = hasConvex
