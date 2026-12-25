import { defineConfig } from '@playwright/test'

// All of gruitlog for real: these screens, the bff, the backend and its
// database, with the pretend sign-in. Start it first: `node dev.mjs` in the
// gruitlog repo (not after `node dev.mjs login`). Every run records new things
// in that local database.
export default defineConfig({
  testDir: './e2e-full',
  workers: 1,
  reporter: 'list',
  timeout: 60_000,
  use: {
    actionTimeout: 10_000,
    baseURL: 'http://localhost:8887',
    locale: 'nl-BE',
    timezoneId: 'Europe/Brussels',
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-proxy-server'] } : {},
  },
})
