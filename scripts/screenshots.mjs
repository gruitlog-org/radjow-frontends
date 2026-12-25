// The pictures of the public site and its manual (gruitlog-bootstrapper,
// public/screenshots), in three languages. Never made by hand:
//
//   node dev.mjs demo         in the gruitlog repo, on a running installation
//   node scripts/screenshots.mjs [../gruitlog-bootstrapper/public/screenshots]
//
// Signs in at the pretend provider. CHROMIUM_PATH: another browser than Playwright's.
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const BASE = 'http://localhost:8887'
const out = process.argv[2] ?? '../gruitlog-bootstrapper/public/screenshots'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server'] })
const context = await browser.newContext({ locale: 'nl-BE', timezoneId: 'Europe/Brussels', viewport: { width: 1024, height: 640 }, deviceScaleFactor: 2, colorScheme: 'light' })
const page = await context.newPage()
// The example practises (that is how it was filled); the pictures are of a brewery at work.
await context.route('**/api/organizations/memberships', async (route) => {
  const response = await route.fetch()
  const body = await response.json()
  await route.fulfill({ response, json: { ...body, memberships: body.memberships.map((m) => ({ ...m, practising: false })) } })
})
await page.goto(`${BASE}/console`)
await page.locator('a[href*="/login"]').first().click()
await page.getByLabel('Name').fill('An Brouwer')
await page.getByLabel('E-mail').fill(process.env.DEMO_EMAIL ?? 'bert@brouwerij.test')
await page.getByRole('button', { name: 'Sign in' }).click()
await page.waitForURL(`${BASE}/console`)
const org = (await (await page.request.get(`${BASE}/api/organizations/memberships`)).json()).memberships[0].id
const get = async (path) => (await page.request.get(`${BASE}/api/organizations/${org}/${path}`)).json()
const lots = await get('lots?all=1')
const lot = lots.find((l) => l.lotNo.endsWith('-001'))
const fermenting = (await get('brews')).find((b) => b.status === 'fermenting' && b.beer.includes('Tripel'))

const settle = async (p) => {
  await p.waitForLoadState('networkidle')
  await p.waitForTimeout(300)
}
for (const lang of ['nl', 'fr', 'en']) {
  await page.evaluate((l) => localStorage.setItem('gruitlog-locale', l), lang)
  const shot = async (name, path, prepare) => {
    await page.goto(`${BASE}${path}`)
    await settle(page)
    await prepare?.()
    await page.screenshot({ path: `${out}/${name}-${lang}.png` })
  }
  await shot('tasks', '/console')
  await shot('materials', '/console/materials')
  await shot('brew', `/console/brews/${fermenting.id}`)
  await shot('lot', `/console/lots/${lot.id}`)
  await shot('trace', '/console/trace', async () => {
    await page.locator('main input').first().fill(lot.lotNo)
    await page.keyboard.press('Enter')
    await settle(page)
    // Two formats with this number: the bottles.
    await page.locator('main a', { hasText: lot.lotNo }).last().click()
    await settle(page)
  })
  await shot('returns', '/console/reports/returns')
  await shot('declaration', '/console/reports/declarations')
  await shot('recipes', '/console/recipes')
  await shot('lists', '/console/lists/partners')

  // The phone screens, three next to each other.
  const phone = await context.newPage()
  await phone.setViewportSize({ width: 390, height: 780 })
  const three = []
  for (const hash of ['', '#/delivery', `#/reading/${fermenting.id}`]) {
    await phone.goto('about:blank')
    await phone.goto(`${BASE}/${hash}`)
    await settle(phone)
    three.push((await phone.screenshot()).toString('base64'))
  }
  await phone.setViewportSize({ width: 1024, height: 640 })
  await phone.setContent(`<style>body{margin:0;height:640px;display:flex;gap:28px;align-items:center;justify-content:center;background:#f5f1ea}img{height:584px;border-radius:26px;border:7px solid #1c1917}</style>${three.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`)
  await phone.screenshot({ path: `${out}/phone-${lang}.png` })
  await phone.close()
}
await browser.close()
