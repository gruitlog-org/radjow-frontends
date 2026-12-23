import { defineConfig } from '@playwright/test'

const PORT = 4274

// The built screens under their real policy, with a fake backend inside the
// browser (e2e/fake-backend.ts): no Worker, database or sign-in needed.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // On GitHub: what failed, at the top of the run, and the whole report to download.
  reporter: process.env.CI ? [['line'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'nl-BE',
    // Not the machine's: GitHub's are on UTC.
    timezoneId: 'Europe/Brussels',
    trace: 'retain-on-failure',
    // A browser that is already there, instead of Playwright's own.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // Safari's engine: `npx playwright install webkit` once.
    ...(process.env.CHROMIUM_PATH ? [] : [{ name: 'webkit', use: { browserName: 'webkit' as const } }]),
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/brew.html`,
    // Always a fresh build: a server still running could have an old one.
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
