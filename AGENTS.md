# Repository Guidelines

## Project Structure

- `src/` contains the React and TypeScript frontend. Define TanStack Router pages in `src/routes/`, reusable UI in `src/components/`, hooks in `src/hooks/`, and translations in `src/i18n/`.
- `convex/` contains the database schema, authentication, and backend functions. Keep currency and expense calculations used by both frontend and backend in `shared/`.
- `public/` holds app icons, the web manifest, and OCR assets. Development and production builds prepare `public/ocr/` automatically.

Leave `src/routeTree.gen.ts` and `convex/_generated/` to their generators.

## Development and Build Commands

Use Node.js 22 (`.nvmrc`) and run `npm ci` from the repository root.

- `npm run dev` starts Vite at `http://localhost:5173`. Leave `VITE_CONVEX_URL` unset to use mock data.
- `npm run convex:dev` starts the Convex development workflow. Run it in a separate terminal for backend work.
- `npm run build` regenerates routes, type-checks the app and backend, and bundles the app into `dist/`.
- `npm run lint` checks formatting, imports, and lint rules. Use `npm run lint:fix` to apply safe fixes.

## Coding Style and Naming

Follow Biome’s two-space indentation, 80-column line width, single quotes, trailing commas, and semicolons only when needed. Use PascalCase for component files (`ReceiptScanner.tsx`) and camelCase with a `use` prefix for hooks (`useLocale.ts`).

## Testing

Run `npm run test:backend` for Vitest tests in `tests/**/*.test.ts`. Cover changes to Convex functions, expense splits, settlement rounding, and receipt parsing with focused cases. CI has no numeric coverage threshold.

Install Chromium with `npm run test:e2e:install`, then run `npm run test:e2e`. Playwright starts Vite with mock data. Place desktop scenarios in `e2e/*.spec.ts` and mobile scenarios in `e2e/mobile/`. To run one workflow, use `npm run test:e2e -- e2e/create-group.spec.ts`.

## Commits and Pull Requests

Use a short imperative subject such as `Fix expense split rounding`. History also includes prefixes like `feat:`, `docs:`, and `ci:`.

Describe the behavior change, link related issues, and list the checks you ran. Include screenshots for visible UI changes. Run lint, Vitest, the production build, and Playwright before requesting review.
