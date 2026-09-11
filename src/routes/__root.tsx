import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { AppShell } from '~/components/AppShell'

export const Route = createRootRoute({
  component: RootLayout,
})

/**
 * Every screen sits inside `AppShell`, which needs the session to decide
 * between the login affordance and the sign-out button. Per-route redirects
 * live in the routes themselves (see `group.create.tsx`) so the demo shell,
 * which has no backend, keeps rendering without a session.
 */
function RootLayout() {
  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      {import.meta.env.DEV ? <TanStackRouterDevtools /> : null}
    </>
  )
}
