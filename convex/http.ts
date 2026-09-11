import { httpRouter } from 'convex/server'

import { auth } from './auth'

/**
 * Convex Auth serves its OAuth / magic-link callbacks over HTTP actions, so the
 * router has to expose them. Nothing else in the app uses HTTP actions yet.
 */
const http = httpRouter()

auth.addHttpRoutes(http)

export default http
