import { expect, installation, serve, test } from './fake-backend'

test.use({ viewport: { width: 390, height: 844 } })

test('the brewhouse on a phone', async ({ page }) => {
  await serve(page, installation())
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Brouwzaal' })).toBeVisible()
  await expect(page.getByText('Brouwerij De Proef')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('the sign-in page comes back to where it was', async ({ page }) => {
  await page.goto('/login-prompt.html?x=1')
  await expect(page.getByRole('link', { name: 'Aanmelden' })).toHaveAttribute('href', '/login?returnTo=%2Flogin-prompt.html%3Fx%3D1')
})
