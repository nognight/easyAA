# Deploy EasyAA

## Current production deployment

- Frontend: https://easyaa.vercel.app
- Vercel project: https://vercel.com/nognights-projects/easyaa
- Convex project: https://dashboard.convex.dev/t/night-nog/easyaa
- Production backend: https://loyal-falcon-370.convex.cloud
- Development backend: https://adjoining-blackbird-906.ap-southeast-2.convex.cloud

Production Auth keys and SITE_URL are configured on Convex. The production
CONVEX_DEPLOY_KEY is stored as a sensitive Vercel environment variable. Local
credentials live in ignored `.env*.local` files and must stay out of Git.

Deploy subsequent changes with `vercel --prod --yes` from this linked folder.
The CNB Git remote is unsupported by Vercel's Git integration, so deployment
currently uses the CLI rather than automatic Git pushes.

The frontend currently renders demo data and its expense forms are placeholders.
Deployment does not complete the remaining frontend-to-backend integration.

## Accounts and production backend

1. Sign in using `vercel login` and `npx convex login`.
2. Run `npx convex dev --once` and select your cloud project (or create EasyAA).
3. Set up Convex Auth with `npx @convex-dev/auth`, targeting the production deployment.
   Production requires `JWT_PRIVATE_KEY`, `JWKS`, and `SITE_URL`. Keep the private
   key in Convex only. Never add it to Vercel's public VITE variables.
4. Create a production deploy key in the Convex project dashboard.

## Vercel

1. Link this folder with `vercel link` (Vite, Node.js 22).
2. Set `CONVEX_DEPLOY_KEY` in Vercel's Production environment to the production key.
3. Set `VITE_APP_BASE_URL` to the production site's origin.
4. Run `vercel --prod`. The committed build command deploys Convex and builds Vite
   with the correct `VITE_CONVEX_URL` supplied automatically.
5. Set the matching Convex production origin:
   `npx convex env set --prod SITE_URL https://YOUR-SITE.vercel.app`.

Use a separate Convex preview deploy key for Vercel Preview builds. Do not point
preview builds at production. Without a deploy key the Vercel build fails instead
of silently publishing a backend-free demo.

## Verify

Run `npm run test:backend`, `npm run lint`, and `npm run build` locally.
After deployment verify SPA deep links, registration/sign-in, and the Convex logs.
Backend regression tests use an isolated Convex test database; they do not validate
cloud credentials or production auth secrets.

Backend financial balances preserve all joined members, including departed members,
and divide remainder cents deterministically in membership order. Settled transfers
are deducted from subsequent plans. Only the recipient or owner confirms payment.
