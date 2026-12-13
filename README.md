# EasyAA — Group Expense Sharing

[![push](https://cnb.cool/nognight/easyAA/-/badge/git/latest/ci/status/push)](https://cnb.cool/nognight/easyAA/-/build)
[![pull_request](https://cnb.cool/nognight/easyAA/-/badge/git/latest/ci/status/pull_request)](https://cnb.cool/nognight/easyAA/-/build)
[![pipeline as code](https://cnb.cool/nognight/easyAA/-/badge/git/latest/ci/pipeline-as-code)](https://cnb.cool/nognight/easyAA/-/blob/main/.cnb.yml)

A group expense-sharing web application for travel, dining, team events, and any group
activity where costs need to be split fairly.

Create a group, share a QR code, and let participants start recording expenses right away —
no registration required for members. The app tracks spending in real time, calculates the
equal (AA) share automatically, and produces a minimal-transfer settlement plan.

> **Status:** the UI, the AA math and the Convex backend are done; the routes
> still render mock data while the last wiring lands. See
> [Current Status](#current-status) for what is done, what is next and what is
> worth doing after that.

## Features

- **Instant group setup** — create a group and start tracking expenses immediately
- **QR code invitation** — members join by scanning a QR code
- **Anonymous participants** — no sign-up needed, just a display name
- **Real-time expense tracking and statistics**
- **Automatic AA (equal split) calculation**
- **Optimized settlement recommendations** — fewer, simpler transfers
- **Group archival** — closed groups become read-only for long-term record keeping
- **Three UI languages** — English, Simplified Chinese and Japanese, switchable in the toolbar
- **Light & dark theme** — follows the browser/OS `prefers-color-scheme` setting, with an in-app override
- **Responsive from 320px up** — phone drawer navigation, full-screen sheets, and a desktop 16:9 layout
- **Installable** — a web app manifest and an icon set for Android / iOS home screens

### Scan a receipt

Open **Bills → Scan receipt** and choose a local photo or allow the camera
on HTTPS or localhost. Capture a clear, upright receipt. Review the suggested
merchant, total and date, then select **Use details**. Check the currency and
edit the fields before pressing **Add expense**. Missing fields keep their
existing values. The scanner does not convert currencies.

Tesseract.js runs in the browser and uses the current interface language
(English, Simplified Chinese or Japanese). Photos stay on the device.
The first scan needs a connection to download the worker and language model
from the app. Both `npm run dev` and `npm run build` prepare these assets in
`public/ocr` from the installed npm packages.

## Tech Stack

| Layer | Choice |
| --- | --- |
| Build tool | Vite + React + TypeScript |
| Routing | TanStack Router (file-based, type-safe) |
| Charts | TanStack Charts (`@mui/x-charts`) |
| Forms | TanStack Form |
| UI components | Material-UI (MUI v7) |
| Styling utilities | Tailwind CSS v4 |
| Internationalisation | i18next + react-i18next |
| Lint / format / static analysis | Biome |
| Backend / DB | Convex |
| Authentication | Convex Auth |
| Hosting | Vercel |

### Architecture

```text
┌──────────────────────────── Browser ────────────────────────────┐
│  index.html  ·  inline bootstrap (theme + <html lang> pre-paint) │
│                                                                  │
│  MUI ThemeProvider + ConvexAuthProvider (src/main.tsx)           │
│                          │                                       │
│              TanStack Router (file-based routes)                 │
│        src/routes/*  →  AppShell / PageHeader / StatCard         │
│                          │                                       │
│       ┌──────────────────┴──────────────────┐                    │
│       │                                     │                    │
│   mock data                     Convex client (src/lib/convex.ts)│
│   src/data/mock.ts              useQuery / useMutation           │
│   ← VITE_CONVEX_URL empty       ← VITE_CONVEX_URL set            │
└───────────────────────────────────┬──────────────────────────────┘
                                    │  WebSocket / HTTPS
┌───────────────────────────────────▼──────────────────────────────┐
│                     Convex deployment                            │
│  auth.ts (Convex Auth: password + anonymous)                     │
│  groups · members · bills · settlements · auditLogs              │
│  lib/access.ts  ← every mutation derives the actor from session  │
│  lib/aa.ts      ← AA split + minimal-transfer settlement         │
│  lib/audit.ts   ← append-only trail, TTL-stamped expiresAt       │
│  auditLogs.purgeExpired (internalMutation + cron)                │
└──────────────────────────────────────────────────────────────────┘
                 ● Vercel hosts the built `dist/` (SPA rewrite)
```

One code path, two modes: with `VITE_CONVEX_URL` unset the shell renders
`src/data/mock.ts`, so the UI and the Playwright suite run without a backend;
with it set the providers mount and the routes can read real state.

### How Tailwind and MUI coexist

MUI owns the component library and the design tokens; Tailwind handles layout
and spacing. MUI is configured with `cssVariables`, so its palettes are exposed
as CSS custom properties and Tailwind utilities can reference them
(`bg-[var(--mui-palette-background-default)]`). Tailwind's preflight is not
injected, so it never fights MUI's baseline styles.

### Internationalisation (i18next)

The UI ships three languages — English (`en`), Simplified Chinese (`zh`) and
Japanese (`ja`). The copy lives in `src/i18n/locales/`:

```text
src/i18n/
├── locales/
│   ├── en.ts        # source of truth — every key is defined here first
│   ├── zh.ts        # typed as `TranslationSchema`, so a missing key fails the build
│   └── ja.ts
├── resources.ts     # { en, zh, ja } handed to i18next
├── types.ts         # LANGUAGES / Language / TranslationSchema
├── useTranslation.ts# `t` narrowed to the dot-paths that exist in `en`
└── index.ts         # bootstrap, detection and `<html lang>` sync
```

- `src/i18n/index.ts` runs on import (`import '~/i18n'` in `main.tsx`) and
  configures i18next with `supportedLngs: ['en', 'zh', 'ja']`,
  `fallbackLng: 'en'` and `load: 'languageOnly'`, so a long tag such as
  `zh-Hant-TW` or `en-GB` resolves to a supported language instead of falling
  back to the raw key.
- **Detection order** is `localStorage` (`i18nextLng`) → `navigator`, i.e. a
  saved choice wins over the browser / OS language on first visit.
- **Language switcher** — `src/components/LanguageToggle.tsx` in the toolbar.
  The button shows the active code (`EN` / `中文` / `日本語`) and opens a menu
  with all three labels in their own script.
- **Number and date formatting follow the language**: `src/hooks/useLocale.ts`
  maps `en → en-US/USD`, `zh → zh-CN/CNY`, `ja → ja-JP/JPY`, and
  `formatCurrency(value, locale, currency)` is called with that pair. Demo
  amounts are therefore rendered as `$1,820.00`, `¥1,820.00` and `￥1,820`
  respectively — the underlying figures never change.
- **`<html lang>`** is resolved twice: the inline script in `index.html` sets it
  before the first paint (no flash of English, and screen readers / search
  engines get the right language straight away), and the `languageChanged`
  listener in `src/i18n/index.ts` keeps it in sync for in-app switches.
- **Type safety** — `useTranslation()` in `src/i18n/useTranslation.ts` narrows
  `t` to the keys that actually exist in `en`, so `t('nav.home')` is checked by
  `tsc` and a typo cannot ship. The locale files are typed as
  `TranslationSchema` (a deep-string version of `en`), so a locale that misses a
  key is a build error rather than a silent English fallback.
- **Data is not translated**: group names, member names, invite codes and bill
  titles come from the dataset, while `categories.*` (Transportation, Food &
  Drinks, …) are copy and live in the locale files.

### Theming

`src/theme/index.ts` declares both palettes under `colorSchemes.light` /
`colorSchemes.dark` and scopes the generated custom properties to a
`data-mui-color-scheme` attribute on `<html>`:

- the default mode is `system`, so the browser / OS `prefers-color-scheme`
  setting selects the scheme, and live changes are picked up without a reload;
- the toolbar toggle in `src/components/ThemeModeToggle.tsx` cycles
  system → light → dark; the override is persisted by MUI in `localStorage`
  (`mui-mode`);
- a small inline script in `index.html` resolves the attribute before the
  bundle loads, so the first paint never flashes the wrong theme;
- colours inside components use MUI tokens (`divider`, `background.paper`,
  `text.secondary`, …) rather than hard-coded hex values, so they follow the
  active scheme — `theme.vars.palette.*` is used where a value is needed at
  build time.

#### Brand colours

The brand palette is built from two spec colours, each pinned to its 500 tone:

- **primary** `#4caf50` (green 500);
- **secondary** `#ffea00` (yellow 500).

| Tone | Primary | Secondary |
| --- | --- | --- |
| 50 | `#edf8f0` | — |
| 100 | `#ceedd9` | `#fffbcc` |
| 500 | `#4caf50` | `#ffea00` |
| 600 | `#248f47` | `#ebd700` |
| 700 | `#1b7439` | `#ad9f00` |

The 500 tones are brand colours, not text colours: yellow 500 sits at 1.2:1 on
white, and green 500 only reaches 2.8:1. Surfaces that carry text therefore use
darker tones (`primary.dark` = 700, `secondary.dark` = 700), and the chart
series pick tones that stay visible in both schemes. The dark palette lifts the
brand hue until it clears 4.5:1 on `background.paper`. Tailwind mirrors the
primary ramp as `--color-brand-*` in `src/index.css`, and `public/favicon.svg`
uses the same greens and yellow.

#### App icon

The mark is a **coin split into two equal halves along a perforated tear
line** — an even AA share, drawn with a receipt's tear-off edge. It is built
from the same brand pair as the palette above (green 500 on the rounded-square
portal, yellow 500 on the half that reads as "your share"), and it is designed
to stay legible at 16px in a browser tab.

The artwork exists twice and the two copies must be kept in sync:

- `public/favicon.svg` — the source of truth for browser tabs, where CSS custom
  properties are unavailable, so the colours are literal hex values;
- `src/components/Logo.tsx` — the in-app mark (`<Logo size={32} />`), which
  reads its colours from `theme.vars.palette`, so it re-colours with the active
  light / dark scheme instead of hard-coding the brand hues.

It is rendered in the toolbar next to the wordmark (decorative there — the
wordmark names the link) and in the home page hero. `PageHeader` exposes an
`icon` slot for that.

Raster variants are needed because install prompts and iOS home-screen icons do
not accept SVG. They are generated from the SVGs and committed:

| File | Purpose |
| --- | --- |
| `public/icon-192.png` | Android / Chrome install prompt |
| `public/icon-512.png` | PWA splash and store listing |
| `public/apple-touch-icon.png` | iOS home screen (180×180, opaque) |
| `public/icon-maskable-512.png` | Android adaptive icon, full-bleed source |
| `public/manifest.webmanifest` | Declares the icons, name and theme colour |

`public/icon-maskable.svg` is the full-bleed source for the maskable variant:
the coin is scaled into the central ~80% so any launcher mask keeps it intact.
Re-run the generator after editing either SVG:

```bash
npm run generate:icons   # needs Chromium — see `npm run test:e2e:install`
```

The PNGs are committed, so `npm run build` never needs a browser.

Navigation is shared through two tiny adapters in `src/components/RouterButton.tsx`
(`LinkButton`, `LinkTab`): MUI's polymorphic `component` prop clashes with
TanStack Router's typed `to`/`params`, so they are resolved via the router's
`useLinkProps` hook instead.

## Getting Started

### Requirements

- Node.js >= 22 (see `.nvmrc`)
- npm (a `package-lock.json` is committed)

### Install and run

```bash
npm ci          # install dependencies
npm run dev     # start the dev server on http://localhost:5173
```

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run generate:routes` | Regenerate `src/routeTree.gen.ts` (run automatically before `build`) |
| `npm run generate:icons` | Re-render the PNG app icons from the SVGs in `public/` (needs Chromium) |
| `npm run build` | Generate the route tree, type-check (`tsc -b`), then produce a production bundle in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run the Biome check (lint + format + import order), read-only |
| `npm run lint:fix` | Same check with Biome's safe fixes applied |
| `npm run format` | Format every file with Biome |
| `npm run test:e2e` | Run the Playwright UI test suite (boots the dev server) |
| `npm run test:e2e:ui` | Same suite in Playwright's interactive UI mode |
| `npm run test:e2e:report` | Open the HT ML report of the last run |
| `npm run test:e2e:install` | Install the Chromium browser and its system deps |
| `npm run convex:dev` | Start the Convex dev deployment and regenerate types |
| `npm run convex:deploy` | Deploy Convex functions to production |

### Environment variables

Copy `.env.example` to `.env` and fill in the values. Both front-end variables
are optional: without `VITE_CONVEX_URL` the app renders the mock dataset and the
demo shell keeps working.

```bash
cp .env.example .env
```

| Variable | Where | Description |
| --- | --- | --- |
| `VITE_CONVEX_URL` | front end | Convex deployment URL (backend + auth); empty keeps the app on mock data |
| `VITE_APP_BASE_URL` | front end | Public base URL for the join links and the generated QR codes (declared today, consumed once the QR URL is persisted — see *Current Status*) |
| `AUDIT_LOG_TTL_DAYS` | Convex deployment | Audit-log retention in days; defaults to `14` |

`AUDIT_LOG_TTL_DAYS` lives on the deployment because it is read by the purge
job, not by the browser:

```bash
npx convex env set AUDIT_LOG_TTL_DAYS 30
```

`npx convex dev` writes `.env.local` with `VITE_CONVEX_URL` (and
`VITE_CONVEX_SITE_URL`) for the configured dev deployment; `.env.local` is
git-ignored.

### Project structure

```text
convex/
├── schema.ts        # groups, members, bills, settlements, auditLogs (+ authTables)
├── auth.ts          # Convex Auth providers: password + anonymous
├── groups.ts        # create / get / getByInviteCode / listMine / update / setStatus / auditLogs
├── members.ts       # join / list / get / me / rename / leave / remove
├── bills.ts         # create / update / remove / get / list / summary
├── settlements.ts   # balances / preview / list / plan / markSettled
├── auditLogs.ts     # list / retention / purgeExpired (internalMutation, TTL)
├── http.ts          # Convex Auth HTTP routes
├── lib/             # aa, access, audit, bills, codes, retention, validators
└── _generated/      # generated by `npx convex dev` — commit, do not edit

src/
├── components/      # shared UI: AppShell, Logo, PageHeader, StatCard, RouterButton
├── data/            # mock dataset the routes render today (see Current Status)
├── hooks/           # useMediaQuery, useResizeObserver, useLocale
├── i18n/            # i18next setup, locale files and the typed `useTranslation`
├── lib/             # domain types, AA split / settlement algorithms, Convex client, auth
├── routes/          # file-based TanStack Router routes
├── theme/           # MUI theme
├── index.css        # Tailwind entry + design tokens
├── main.tsx         # app bootstrap (MUI ThemeProvider + ConvexAuthProvider)
└── routeTree.gen.ts # generated by the router plugin — do not edit

public/
├── favicon.svg          # app icon, source of truth (also the mask icon)
├── icon-maskable.svg    # full-bleed source for the Android adaptive icon
├── icon-192.png         # generated — see `npm run generate:icons`
├── icon-512.png         # generated
├── apple-touch-icon.png # generated
├── icon-maskable-512.png# generated
└── manifest.webmanifest # PWA install metadata and icon list

scripts/
├── generate-routes.mjs # writes src/routeTree.gen.ts before `tsc -b`
└── generate-icons.mjs  # renders the PNG app icons from the SVGs
```

Routes are file-based. `src/routeTree.gen.ts` is generated by the router plugin
whenever the dev server or the bundler runs, is intentionally git-ignored, and is
regenerated up front by `npm run generate:routes` (part of `npm run build`). The
route tree has to exist *before* `tsc -b` runs, because the type check resolves the
typed `createFileRoute` paths from it and a clean checkout has no such file.

## Testing the AA math

The equal-split and settlement logic is implemented twice on purpose:

- `convex/lib/aa.ts` — the backend copy used by `settlements.balances` /
  `settlements.preview` / `settlements.plan`;
- `src/lib/settlement.ts` — the client copy used by the mock-data routes.

Both are covered by the demo dataset in `src/data/mock.ts`, and asserted
end-to-end by `e2e/settlement.spec.ts` / `e2e/stats.spec.ts`. A dedicated unit
suite is still on the list — see *Current Status*:

- `computeBalances(bills, members)` — applies the AA rule
  (`net = paid - total / memberCount`).
- `computeSettlement(balances)` — greedily matches the largest debtor with the
  largest creditor, producing the fewest possible transfers in `O(n log n)`.

## Linting, formatting and static analysis (Biome)

[Biome](https://biomejs.dev) is the single tool for formatting, linting and the
static analysis of this repository — it replaces the previous `oxlint` setup and
runs on the app, the Convex functions, the Playwright specs and the build
scripts.

```bash
npm run lint        # biome check — lint + format + import order, fails on drift
npm run lint:fix    # biome check --write — apply the safe fixes
npm run format      # biome format --write — formatting only
```

`biome.json` holds the whole configuration:

- **Formatting** matches the code the repository already shipped: two-space
  indentation, single quotes, no semicolons, trailing commas everywhere and an
  80-column line width.
- **Linter** runs Biome's `recommended` preset. The `correctness` group is what
  makes it useful as static analysis: unused variables and imports, hooks called
  conditionally or with a wrong dependency list, `any` leaks, unreachable code.
- **Import order** is handled by the `organizeImports` assist.
- **Generated code is skipped**: `convex/_generated/**` and
  `src/routeTree.gen.ts` are produced by `npx convex dev` and the router plugin,
  so they are excluded rather than reformatted.
- **Tailwind v4 is understood**: the CSS parser enables `tailwindDirectives`, so
  `src/index.css` (`@theme`, `@import 'tailwindcss'`) is parsed and formatted
  instead of being skipped.

TypeScript still does the type checking (`tsc -b` and `tsc -p
convex/tsconfig.json` in `npm run build`); Biome covers the syntax, style and
React-rule layer that `tsc` does not.

## UI Tests (Playwright)

The end-to-end suite lives in `e2e/` and drives the real app in Chromium. It
covers the flows the product is built around — login, demo data on the
dashboard and charts, QR-code invitation, joining a group, adding/removing
expenses, settlement, members, the archived read-only view, the light/dark theme
and the three UI languages — and it also checks the responsive layout at phone
width.

### Running

```bash
npm run test:e2e:install   # once: download Chromium (+ system deps)
npm run test:e2e           # headless, both projects
npm run test:e2e -- --project=mobile-chromium   # phones only
npm run test:e2e -- e2e/bills.spec.ts           # a single file
npm run test:e2e:ui        # watch mode with a locator picker
npm run test:e2e:report    # open the last HTML report
```

`playwright.config.ts` starts the Vite dev server itself (port `5173`, override
with `E2E_PORT`); `E2E_BASE_URL` points the suite at an already running instance
instead. Tests are independent and safe to run in parallel.

### Reports

Every run writes an HTML report to `playwright-report/` (view it with
`npm run test:e2e:report`) and attaches a screenshot to **every** test, whether
it passed or failed, so the report always shows the final UI state of each spec.
Set `E2E_HEADED=1` (or pass `--headed` / `--ui`) to watch the browser locally.

### Layout

```text
e2e/
├── fixtures.ts   # test/expect, with all non-localhost traffic stubbed out
├── helpers.ts    # demo dataset, route table, navigation and form helpers
├── home.spec.ts
├── login.spec.ts
├── create-group.spec.ts
├── join.spec.ts
├── dashboard.spec.ts
├── bills.spec.ts
├── stats.spec.ts
├── settlement.spec.ts
├── members.spec.ts
├── archive.spec.ts
├── navigation.spec.ts
├── theme.spec.ts
├── i18n.spec.ts
└── mobile/
    └── responsive.spec.ts
```

Two projects keep the breakpoints honest: `desktop-chromium` (1280×900) runs
`e2e/*.spec.ts`, `mobile-chromium` (Pixel 7) runs `e2e/mobile/**`. The mobile
spec asserts every screen fits a 320px viewport without horizontal scrolling and
that the phone-only UI (navigation drawer, settlement dialog, stacked archived
cards) actually appears.

### Conventions

- **Locators follow the user**: roles, labels and visible text
  (`getByRole`, `getByLabel`) instead of CSS classes, so refactors do not break
  the suite. MUI class names are only used where no accessible name exists.
- **No third-party network**: the shared fixture fulfils `api.qrserver.com`
  requests with a stubbed PNG and aborts everything else that is not localhost,
  so the suite is deterministic and works offline.
- **Selectors live in `helpers.ts`**: the expected demo values (`$1,820.00`,
  the balance of each member, the three settlement transfers) are declared once
  and reused, mirroring `src/data/mock.ts`.
- **The suite runs in English**: the shared fixture seeds `i18nextLng = 'en'`
  (without overwriting a value a spec set itself), so the Playwright browser's
  own locale cannot change what the assertions see. `e2e/i18n.spec.ts` switches
  languages explicitly instead.
- **Assert both directions**: validation helpers are checked when they pass and
  when they fail, so a missing error message is caught as well as a
  prematurely displayed one.

### Continuous integration

The badges at the top of this file report the latest build status: `push` and
`pull_request` show the status and duration of the most recent pipeline on each
event (success / failure), and `pipeline as code` links to the `.cnb.yml` that
defines it. They are served by CNB at
`/-/badge/git/latest/ci/status/{push,pull_request}`.

`.cnb.yml` runs `install → lint → build → e2e` on `main` pushes and on pull
requests. The `lint` stage is `biome check`, so a formatting drift, a lint
error or an unsorted import block fails the pipeline before the build starts. The job uses the official Playwright image, whose version tag matches
`@playwright/test` in `package.json` (bump both together), so Chromium and its
system libraries come with the runner and no `apt-get` runs in CI. The suite is
what makes the check meaningful: a broken layout, a lost validation message or a
wrong settlement figure fails the pipeline.

The suite runs against the mock-data shell (`VITE_CONVEX_URL` is unset for the
dev server it boots). Once the routes read from Convex, the specs stay valid as
long as the rendered output keeps matching `src/data/mock.ts`; fixtures that
need real state should seed it through the backend rather than the UI. Keeping
the mock fallback is therefore the cheapest way to keep this suite green while
the wiring lands.

## Deployment

### Vercel

The repository ships a `vercel.json`. Either import the project in the Vercel
dashboard or use the CLI:

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

Build settings are detected from `vercel.json`:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |

Because TanStack Router uses client-side routing, all paths are rewritten to
`/index.html` so deep links such as `/group/grp_1/settlement` resolve on a
hard refresh. Set `VITE_APP_BASE_URL` to the production URL so generated QR
codes point at the deployed app.

The Convex functions are a separate deployment: `vercel.json` still builds only
the front end, so run `npx convex deploy` (in CI or as a release step) whenever
`convex/` changes. Adding it to the build command is on the TODO list above —
until then a backend change has to be deployed by hand.

## User Roles

### Registered User (Group Owner)

Requires an authenticated account. Can create groups, manage members, remove members,
close/archive groups, and view analytics and settlement results.

### Anonymous User (Member)

No registration required. Joins through a QR code and provides a display name
(unique within the group).

Join flow:

```text
Scan QR Code  →  Enter Display Name  →  Join Group
```

Anonymous members can create expenses, edit or delete their **own** expenses, and leave
the group.

## Group Management

A registered user creates a group. Each group automatically gets a unique invite code and a
QR code containing the join URL, e.g. `https://app.com/join/ABC123`.

```ts
Group {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  qrCodeUrl: string;
  status: "ACTIVE" | "ARCHIVED";
  createdAt: Date;
  closedAt?: Date;
}
```

**Status**

- `ACTIVE` — add members, create/edit expenses, manage data
- `ARCHIVED` — view history, reports, and settlement results only; adding members and
  creating/editing/deleting expenses are disabled. The QR code still resolves, but opens the
  group in read-only mode.

## Member Management

```ts
Member {
  id: string;
  groupId: string;
  name: string;
  joinAt: Date;
  leftAt?: Date;
  status: "ACTIVE" | "LEFT";
}
```

Leaving a group is a soft delete (`status = "LEFT"`). Historical expense records,
settlement calculations, and statistics are always preserved.

The owner can view the member list, remove members (soft delete), and edit display names —
but cannot remove historical financial records.

## Expense Management

Built-in categories: Transportation, Accommodation, Food & Drinks, Tickets, Miscellaneous
(`CUSTOM` is reserved for future expansion).

```ts
Bill {
  id: string;
  groupId: string;

  title: string;
  amount: number;

  category: BillCategory;

  payerId: string;

  billDate: Date;

  note?: string;

  creatorId: string;

  createdAt: Date;
  updatedAt: Date;
}
```

## Sharing Model

The MVP supports **equal split (AA)** across all active members.

```text
Accommodation cost: 4,000
Members:            4
Each member pays:   1,000
```

Planned enhancements: selected participants, weighted split, percentage-based split, and
custom allocation rules.

## Analytics and Reporting

- **Overview dashboard** — total expenses, number of bills, average expense per person, daily spending
- **Category analysis** — breakdown by category (pie chart)
- **Time-based analysis** — daily expense trend (line chart)
- **Member contribution analysis** — amount paid per member (bar chart)
- **Date filters** — all time, last 7 days, last 30 days, custom range

## AA Settlement Calculation

```text
Total expense   = sum of all bills
Share per person = total expense / number of members
Net balance     = actual paid - expected share
```

Example: A paid 1000, B paid 500, C paid 0 → total 1500, share 500 each →
`A = +500, B = 0, C = -500`, so `C → A : 500`.

## Optimized Settlement Algorithm

Goal: minimize the number of transfers required to settle all balances.

1. Compute each member's net balance.
2. Split members into creditors (positive) and debtors (negative).
3. Greedily match the largest debtor with the largest creditor:

```text
while debtors and creditors exist:
    payment = min(debtor_balance, creditor_balance)
    create transfer record
    update balances
```

Example — `A = +1000, B = +500, C = -300, D = -1200` settles in 3 transfers:

```text
C → A : 300
D → A : 700
D → B : 500
```

This yields a near-optimal solution while staying simple and efficient — `O(n log n)`.

```ts
Settlement {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}
```

## Permission Model

| Capability | Owner | Member | Non-member |
| --- | --- | --- | --- |
| Create group | ✅ | — | — |
| Archive/close group | ✅ | — | — |
| Remove members | ✅ | — | — |
| Create expenses | ✅ | ✅ | — |
| Edit/delete own expenses | ✅ | ✅ | — |
| View analytics | ✅ | ✅ | — |
| View settlement results | ✅ | ✅ | — |
| Leave group | — | ✅ | — |
| Join group | — | — | ✅ |

## Data Model (Convex)

The data layer lives in `convex/` and is defined by `convex/schema.ts`. Tables:
`groups`, `members`, `bills`, `settlements`, `auditLogs`.

```ts
groups      { _id, name, ownerId, inviteCode, qrCodeUrl?, status, createdAt, closedAt? }
members     { _id, groupId, name, status, joinedAt, leftAt? }
bills       { _id, groupId, title, amount, category, payerId, creatorId, billDate, note?, createdAt, updatedAt }
settlements { _id, groupId, fromMemberId, toMemberId, amount, status?, createdAt }
auditLogs   { _id, groupId, organizationId?, actorId?, actorType, action,
              targetTable?, targetId?, payload?, createdAt, expiresAt }
```

Timestamps are stored as epoch milliseconds and ISO date strings
(`YYYY-MM-DD`) for `billDate`. Indexes cover the query shapes the UI needs:
`groups.by_invite_code`, `members.by_group_and_status`,
`members.by_group_and_name` (unique display name per group),
`members.by_group_and_user` (a group holds one row per user),
`bills.by_group_and_date`, `settlements.by_group_and_status` and
`auditLogs.by_group_and_created_at`. The audit trail adds
`by_expires_at` (purge), `by_organization_and_created_at` /
`by_organization_and_action` (tenant-scoped reads) and `by_target` (all
history for one row).

### Function map

| Module | Functions |
| --- | --- |
| `groups` | `create`, `get`, `getByInviteCode`, `listMine`, `update`, `setStatus`, `auditLogs` |
| `auditLogs` | `list`, `retention`, `purgeExpired` (internal) |
| `members` | `join`, `list`, `get`, `me`, `rename`, `leave`, `remove` |
| `auth` | `auth`, `signIn`, `signOut`, `store`, `isAuthenticated` (Convex Auth) |
| `bills` | `create`, `update`, `remove`, `get`, `list`, `summary` |
| `settlements` | `balances`, `preview`, `list`, `plan`, `markSettled` |

### Access control

The caller is derived from the session, never from the arguments:
`convex/lib/access.ts` reads `getAuthUserId(ctx)` and resolves it against the
group via the `members.by_group_and_user` index. A mutation cannot claim to be
somebody else.

- the owner is matched by `groups.ownerId === users._id`;
- participants are matched by `members.userId`;
- owner-only actions — rename/archive a group, remove members, read the audit log;
- participant actions — create expenses, leave the group;
- ownership of a row — a member may only edit or delete expenses they created;
- archived groups are read-only for every financial mutation.

Every mutation also appends an `auditLogs` row in the same transaction.

### Audit log & retention (TTL)

`auditLogs` is an append-only table: one row per operation that touches a
group, written in the same Convex transaction as the change it describes, so a
rolled-back write never leaves a phantom log entry.

```text
auditLogs {
  _id, groupId, organizationId?, actorId?, actorType,
  action, targetTable?, targetId?, payload?, createdAt, expiresAt
}
```

- `action` is a dotted verb — `group.create`, `group.archive`, `group.update`,
  `member.join`, `member.rejoin`, `member.rename`, `member.leave`,
  `member.remove`, `bill.create`, `bill.update`, `bill.delete`,
  `settlement.plan`, `settlement.settle`.
- `actorType` is `OWNER`, `MEMBER` or `SYSTEM`; `actorId` is the Convex Auth
  user id, resolved from the session and never from arguments.
- `targetTable` / `targetId` point at the row the action touched, so history
  for a single bill or member is one `by_target` lookup.
- `organizationId` scopes the stream for shared deployments; single-product
  installs use the `default` bucket.

**TTL.** Retention is per row. `recordAudit` stamps
`expiresAt = createdAt + AUDIT_LOG_TTL_DAYS × 1 day`, read from the deployment
environment at write time:

| `AUDIT_LOG_TTL_DAYS` | Effective retention |
| --- | --- |
| unset | 14 days |
| any positive integer (e.g. `30`) | that many days |
| `0`, negative, non-numeric | 14 days (fallback) |

Because the deadline is stored on the row, changing the env only affects rows
written afterwards — history keeps the retention it was created under.

**Purging.** `auditLogs.purgeExpired` is an `internalMutation` (not callable
from clients) that deletes rows whose `expiresAt` has passed. It removes at
most `maxBatches × 500` rows per run and returns `{ deleted, batches, done }`
so a large backlog drains over several invocations without blowing a
transaction's write limit. Schedule it, e.g. daily:

```ts
// convex/crons.ts
import { cronJobs } from 'convex/server'
import { internal } from './_generated/api'

const crons = cronJobs()
crons.daily(
  'purge expired audit logs',
  { hourUTC: 3, minuteUTC: 0 },
  internal.auditLogs.purgeExpired,
  {},
)
export default crons
```

**Reading.** `auditLogs.list` returns the newest-first page for a group and is
owner-only; `before` pages backwards, and `action` / `actorType` narrow the
result. `auditLogs.retention` reports the effective `ttlDays` so the UI can
say how long history is kept. The owner-facing query is `groups.auditLogs`.

### Authentication

Convex Auth backs user login. Two providers are configured in `convex/auth.ts`:

- **Password** (email + password) — the registered owner. The provider id is
  `password` and the form picks the flow: `flow: 'signUp'` creates an account,
  `flow: 'signIn'` signs an existing one in. Passwords are hashed with Scrypt by
  the provider's default crypto; `validatePasswordRequirements` keeps the
  six-character minimum the form already enforced, and `profile` lower-cases and
  validates the email before it becomes the account id.
- **Anonymous** — keeps joining a group account-free. The invite screen signs
  the visitor in anonymously, so their member row is bound to a real user id and
  `ctx.auth.getUserIdentity()` works for participants too.

`convex/schema.ts` spreads `authTables` and extends `users` with an optional
`name`. The client wraps the router in `ConvexAuthProvider`
(`src/main.tsx`); `src/lib/auth.ts` exposes `useAuth()` so components can read
the session without branching on whether a deployment exists, and the login
route switches between sign-in and sign-up in place.

Anonymous sign-in and password sign-in both need a deployment:

```bash
npx convex dev                       # configure the deployment
npx @convex-dev/auth                 # generate JWT_PRIVATE_KEY / JWKS
npx convex env set SITE_URL http://localhost:5173
```

| Variable | Where | Purpose |
| --- | --- | --- |
| `SITE_URL` | Convex deployment | origin Convex Auth redirects back to |
| `JWT_PRIVATE_KEY`, `JWKS` | Convex deployment | session signing keys, written by `npx @convex-dev/auth` |

Without `VITE_CONVEX_URL` the app keeps running on mock data: the login page
says it is a demo, the guards stay open and nothing calls the backend.

### Client integration

`src/lib/convex.ts` creates a `ConvexReactClient` from `VITE_CONVEX_URL` and
`src/main.tsx` mounts `ConvexAuthProvider` around the router; the provider is
skipped when the variable is empty, so the mock-data shell still runs. Calling
the functions only needs the generated bindings:

```ts
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'

const group = useQuery(api.groups.get, { groupId: groupId as Id<'groups'> })
```

### Local development

No Convex cloud account is needed for local work:

```bash
npm run convex:dev     # configures a dev deployment, pushes convex/ and regenerates types
```

The generated `convex/_generated/` folder is committed (required for
type-checking), and the deployment URL is written to `.env.local`.

## Page Structure

Every route below is implemented as a file-based route; `$groupId` / `$code`
are dynamic segments.

| Route | Page | Route file |
| --- | --- | --- |
| `/` | Home | `src/routes/index.tsx` |
| `/login` | Login | `src/routes/login.tsx` |
| `/join/$code` | Join Group (anonymous) | `src/routes/join.$code.tsx` |
| `/group/create` | Create Group | `src/routes/group.create.tsx` |
| `/group/$groupId` | Group Dashboard | `src/routes/group.$groupId.index.tsx` |
| `/group/$groupId/bills` | Expense List | `src/routes/group.$groupId.bills.tsx` |
| `/group/$groupId/stats` | Analytics | `src/routes/group.$groupId.stats.tsx` |
| `/group/$groupId/settlement` | Settlement Results | `src/routes/group.$groupId.settlement.tsx` |
| `/group/$groupId/members` | Member Management | `src/routes/group.$groupId.members.tsx` |
| `/group/$groupId/archive` | Archived View | `src/routes/group.$groupId.archive.tsx` |

Where each library is exercised:

- **TanStack Form** — `/login`, `/join/$code`, `/group/create`,
  `/group/$groupId/bills` (new expense), `/group/$groupId/members`
- **TanStack Charts** — `/group/$groupId/stats` (pie, line, bar) and the
  balance table on `/group/$groupId/settlement`
- **TanStack Router** — file-based routing, typed params, tab navigation and
  SPA links throughout

## Current Status

Phase: **UI-complete MVP shell + backend behind it, wiring not landed.**
Every screen, form, chart and both copies of the AA/settlement math exist and
are covered by the Playwright suite, but no route reads from Convex yet —
the UI renders `src/data/mock.ts` and the forms stop at `console.info`.

| Layer | State |
| --- | --- |
| UI shell, routing, responsive layout | done — `src/routes/`, `src/components/` |
| i18n (en / zh / ja) | done — `<html lang>` synced |
| Light / dark theme + brand palette | done |
| Brand app icon + PWA manifest | done — SVG + generated PNGs |
| AA split + settlement algorithms | done — implemented twice, client + backend |
| Playwright e2e suite, desktop + mobile | done — wired into CI |
| Biome lint / format / static analysis | done — wired into CI |
| Convex schema + indexes + validators | done — `convex/schema.ts` |
| Groups / members / bills / settlements fns | done — `convex/*.ts` |
| Access control derived from the session | done — `convex/lib/access.ts` |
| Append-only audit log + TTL purge job | done — but no cron committed yet |
| Convex Auth (password + anonymous) | done — needs deployment secrets |
| Routes reading Convex | TODO — still renders mock data |
| Writes from create / join / add-expense | TODO — `console.info` placeholders |
| QR code URL persisted on group creation | TODO — column + `groups.update` ready |
| Audit-log UI for the owner | TODO — backend query exists |
| `convex deploy` in the Vercel build | TODO — not configured |

### Already done

- **Product shell** — home, login, join, group dashboard, bills, stats,
  settlement, members and the archived read-only view, all as file-based
  TanStack Router routes; responsive from a 320px phone to a desktop 16:9
  screen, with a drawer nav and full-screen sheets on phones.
- **Both AA implementations** — `src/lib/settlement.ts` (client, mock routes)
  and `convex/lib/aa.ts` (backend queries), plus the shared demo dataset that
  keeps them in agreement.
- **Backend** — schema, its indexes, the group / member / bill / settlement
  mutations and queries, the access rules, the audit trail with per-row TTL and
  the Convex Auth providers (`password`, `anonymous`).
- **Quality gates** — Biome (`lint`) and the Playwright suite (`e2e`) run on
  every push and pull request in `.cnb.yml`, so a broken layout, a lost
  validation message or a wrong settlement figure fails the pipeline.

### TODO — finish the wiring (P0)

1. **Point the routes at Convex.** Replace every `src/data/mock.ts` import with
   `useQuery(api.*)` and gate on `hasConvex` so the demo shell keeps working
   without `VITE_CONVEX_URL`. Touch points: dashboard, bills, stats,
   settlement, members, archive, the group header and `AppShell`.
2. **Make the forms write.** `group.create` → `api.groups.create`;
   `join.$code` → sign in anonymously, then `api.members.join`; the bills page
   → `api.bills.create` / `update` / `remove`; members → `api.members.rename` /
   `remove`; settlement → `api.settlements.plan` / `markSettled`.
3. **Persist the QR code URL** when a group is created (or on first render),
   from `VITE_APP_BASE_URL` + `/join/<code>`, via `api.groups.update`.
4. **Route by real ids.** `/group/$groupId` currently hard-codes `grp_1` in the
   nav and after redirects; switch to the created / joined group id and load the
   group through `api.groups.get`, with a not-found state for unknown ids.
5. **Deploy step.** Add `npx convex deploy` (and the `SITE_URL` /
   `JWT_PRIVATE_KEY` / `JWKS` secrets) to the production build so the front end
   and the deployment never drift apart.
6. **Keep the e2e suite honest.** Once routes read Convex, either seed a test
   deployment through the backend or keep the mock fallback for the suite (see
   *UI Tests*' fixtures note).

### Better to have (recommended next, not required)

- **Commit `convex/crons.ts`** — `auditLogs.purgeExpired` is implemented and
  documented, but no schedule calls it, so audit rows currently outlive their
  TTL. The README has the snippet; wiring it takes five lines.
- **An audit-log screen** — the owner-only query (`groups.auditLogs`) and the
  retention query exist with no UI.
- **Real unit tests for the AA math** — the algorithms are exercised through the
  UI today; a Vitest suite would catch rounding and edge cases (zero members,
  zero bills, single payer) far cheaper than Playwright does.
- **Error and empty states** — once the writes are real, surface mutation
  failures (name taken, archived group, not a member) instead of the happy path
  only.
- **Loading skeletons** — Convex queries are async; the mock routes render
  synchronously, so the first real read will flash an empty table.
- **Split the bundle** — `@mui/x-charts` and TanStack Charts load on the first
  paint of any stats screen; a lazy route would trim the initial payload.
- **Currency per group** — `create group` collects a currency that is never
  stored; the schema has no currency column yet.

### Out of scope for the MVP (product backlog)

Selected participants per expense, weighted / percentage splits, multi-currency
with exchange rates, Excel / PDF export, AI
insights, payment-platform integration, expense attachments, comments,
duplicate detection, partial settlement tracking, offline-first PWA support.

## Roadmap

The staged backlog lives in *Current Status* above: **Already done**, **TODO —
finish the wiring (P0)**, **Better to have** and the product backlog. It is kept
there so the plan and the code sit in one document; this section only records
the intent.

- **P0** — make the shipped screens real: routes read Convex, forms write,
  QR codes are persisted, deployment runs from the build.
- **P1** — audit-log UI, committed cron, unit tests for the AA math, error and
  loading states.
- **P2** — the product backlog: flexible splits, multi-currency and exports.

## Core Differentiators

- Anonymous participation without registration
- QR-code-based group onboarding
- Automatic AA settlement calculation
- Minimal-transfer settlement optimization
- Archived read-only groups for long-term record keeping
