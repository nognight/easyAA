import { ConvexReactClient } from 'convex/react'

const convexUrl = import.meta.env.VITE_CONVEX_URL

/**
 * The backend stays optional while the UI reads from `src/data/mock.ts`: the
 * shell renders fine without a deployment URL. Once `VITE_CONVEX_URL` is set
 * (see `.env.example`) the app talks to the Convex deployment for real.
 */
export const convex: ConvexReactClient | null = convexUrl
  ? new ConvexReactClient(convexUrl)
  : null

export const hasConvex = convex !== null
