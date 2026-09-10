import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { ConvexProvider } from 'convex/react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { theme } from '~/theme'
import { convex } from '~/lib/convex'
import { routeTree } from './routeTree.gen'
import './index.css'

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!

// `convex` is null until VITE_CONVEX_URL is configured, so the mock-data shell
// keeps working without a deployment.
const app = <RouterProvider router={router} />

createRoot(rootElement).render(
  <StrictMode>
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      {convex === null ? app : <ConvexProvider client={convex}>{app}</ConvexProvider>}
    </ThemeProvider>
  </StrictMode>,
)
