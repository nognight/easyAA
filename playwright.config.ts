import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright configuration for the EasyAA UI test suite.
 *
 * The app is pure front-end (mock data unless `VITE_CONVEX_URL` is set), so the
 * suite boots the Vite dev server and drives it in a real browser:
 *
 *   npm run test:e2e            # everything, headless
 *   npm run test:e2e -- --ui    # interactive mode
 *   npm run test:e2e -- --project=mobile-chromium
 *
 * Two projects keep the responsive layout covered: `desktop-chromium` runs the
 * shared specs, `mobile-chromium` runs the phone-specific ones (`e2e/mobile`).
 *
 * Runs are headless by default. Set `E2E_HEADED=1` to launch a visible browser
 * locally when debugging.
 *
 * Every run writes an HTML report to `playwright-report/` (open it with
 * `npm run test:e2e:report`) and attaches a screenshot to each test, pass or
 * fail, so the report shows the final UI state of every spec.
 */
const PORT = Number(process.env.E2E_PORT ?? 5173)
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`
const HEADED =
  process.env.E2E_HEADED === '1' ||
  process.argv.includes('--headed') ||
  process.argv.includes('--ui')
const HEADLESS = !HEADED

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL: BASE_URL,
    headless: HEADLESS,
    // A screenshot is attached after every test, pass or fail.
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'off',
  },
  projects: [
    {
      name: 'desktop-chromium',
      testIgnore: '**/mobile/**',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 900 },
      },
    },
    {
      name: 'mobile-chromium',
      testMatch: '**/mobile/**',
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      // Keep the shell on mock data and make join links deterministic.
      VITE_CONVEX_URL: '',
      VITE_APP_BASE_URL: BASE_URL,
    },
  },
})
