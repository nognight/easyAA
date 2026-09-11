/**
 * Tells the Convex runtime how to validate the JWTs Convex Auth issues.
 *
 * `CONVEX_SITE_URL` is set by the deployment; `applicationID` must match the
 * `aud` claim, which Convex Auth fixes to `convex`.
 */
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL,
      applicationID: 'convex',
    },
  ],
}
