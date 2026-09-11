/**
 * Regenerates the TanStack Router route tree.
 *
 * `src/routeTree.gen.ts` is git-ignored: it is produced by the `tanstackRouter`
 * Vite plugin while the dev server / bundler runs, but `tsc -b` type-checks the
 * project *before* Vite ever starts, so a fresh checkout has no route tree and
 * the type check fails. Generating it up front keeps `npm run build` (and the
 * CI pipeline) working from a clean checkout while the file stays ignored.
 *
 * The options must stay in sync with the `tanstackRouter()` plugin in
 * `vite.config.ts`.
 */
import { Generator, getConfig } from '@tanstack/router-generator'

const root = process.cwd()

const config = getConfig(
  {
    target: 'react',
    autoCodeSplitting: true,
    routesDirectory: './src/routes',
    generatedRouteTree: './src/routeTree.gen.ts',
  },
  root,
)

await new Generator({ config, root }).run()

console.log(`route tree generated at ${config.generatedRouteTree}`)
