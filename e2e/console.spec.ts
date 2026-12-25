import { brewery, expect, installation, serve, test } from './fake-backend'

test('a fresh installation asks for its brewery, then shows the empty console', async ({ page }) => {
  await serve(page, installation({ org: null, canCreate: true }))
  await page.goto('/console')
  await expect(page.getByRole('button', { name: 'Brouwerij aanmaken' })).toBeDisabled()
  await page.getByLabel('Naam van de brouwerij').fill('Brouwerij Nieuw')
  await page.getByRole('button', { name: 'Brouwerij aanmaken' }).click()
  await expect(page.getByRole('heading', { name: 'Overzicht' })).toBeVisible()
  await expect(page.getByTestId('getting-started')).toBeVisible()
  await expect(page.getByText('gruitlog 0.1.0')).toBeVisible()
})

test('signed in without a brewery: told so, with a way out', async ({ page }) => {
  await serve(page, installation({ org: null }))
  await page.goto('/console')
  await expect(page.getByTestId('no-membership')).toContainText('an@brouwerij.test')
  await expect(page.getByRole('link', { name: 'Gebruikers' })).toHaveCount(0)
})

test('the backend away: an error and a retry, not an empty installation', async ({ page }) => {
  await serve(page, installation())
  let down = true
  await page.route('**/api/organizations/memberships', (route) => (down ? route.fulfill({ status: 502, json: { error: 'Bad gateway' } }) : route.fallback()))
  await page.goto('/console')
  await expect(page.getByRole('alert')).toContainText('De gegevens konden niet geladen worden')
  down = false
  await page.getByRole('button', { name: 'Opnieuw proberen' }).click()
  await expect(page.getByRole('heading', { name: 'Overzicht' })).toBeVisible()
})

test('the brewery’s details are kept, and the reminder goes', async ({ page }) => {
  await serve(page, installation())
  await page.goto('/console')
  await page.getByRole('link', { name: 'Gegevens van de brouwerij aanvullen' }).click()
  await expect(page).toHaveURL(/\/console\/settings\/brewery$/)
  await page.getByLabel('Adres', { exact: true }).fill('Dorpsstraat 1, 9000 Gent')
  await page.getByLabel('Nummer erkend entrepothouder').fill('BE1A000000001')
  await page.getByLabel('Nummer belastingentrepot').fill('BE1B000000001')
  await page.getByRole('button', { name: 'Bewaren' }).click()
  await expect(page.getByRole('status')).toHaveText('Bewaard')
  await page.reload()
  await expect(page.getByLabel('Adres', { exact: true })).toHaveValue('Dorpsstraat 1, 9000 Gent')
  await page.getByRole('link', { name: 'Overzicht' }).click()
  await expect(page.getByTestId('getting-started')).toBeVisible()
  await expect(page.getByTestId('tasks')).toHaveCount(0)
})

test('invite, change a role, remove', async ({ page }) => {
  await serve(page, installation())
  await page.goto('/console/users')
  const invite = async (email: string) => {
    await page.getByRole('button', { name: 'Iemand uitnodigen' }).click()
    await page.getByLabel('E-mailadres').fill(email)
    await page.getByRole('dialog').getByRole('button', { name: 'Iemand uitnodigen' }).click()
  }
  await invite('bram@brouwerij.test')
  await expect(page.getByRole('textbox', { name: 'Stuur dit door' })).toHaveValue(/De Proef op gruitlog, als brouwer[\s\S]*bram@brouwerij\.test[\s\S]*https:\/\/gruitlog\.example\/console/)
  await page.getByRole('button', { name: 'Sluiten' }).first().click()

  await invite('bram@brouwerij.test')
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('Dit e-mailadres is al uitgenodigd of al lid')
  await page.keyboard.press('Escape')

  const row = page.getByRole('row', { name: /bram@/ })
  await row.getByRole('button').click()
  await page.getByRole('menuitem', { name: 'Rol: Lezer' }).click()
  await expect(row).toContainText('Lezer')
  await row.getByRole('button').click()
  await page.getByRole('menuitem', { name: 'Verwijderen' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Verwijderen' }).click()
  await expect(row).toHaveCount(0)
})

test('a reader changes nothing', async ({ page }) => {
  await serve(page, installation({ role: 'viewer', org: { ...brewery } }))
  await page.goto('/console/users')
  await expect(page.getByText('Jijzelf')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Iemand uitnodigen' })).toHaveCount(0)
  await page.goto('/console/settings/brewery')
  await expect(page.getByLabel('Naam van de brouwerij')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Bewaren' })).toHaveCount(0)
})

test('the picked language stays', async ({ page }) => {
  await serve(page, installation())
  await page.goto('/console/settings/preferences')
  await page.getByRole('button', { name: 'Français' }).click()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Utilisateurs' })).toBeVisible()
})

test('the installer is offered to the installation’s own admins only', async ({ page }) => {
  await serve(page, installation({ installer: true }))
  await page.goto('/console')
  await expect(page.getByRole('link', { name: 'Installatie' })).toHaveAttribute('href', '/installer/')
})

test('without an installer behind it, there is no link', async ({ page }) => {
  await serve(page, installation())
  await page.goto('/console')
  await expect(page.getByRole('link', { name: 'Overzicht' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Installatie' })).toHaveCount(0)
})

test('a task list that does not load says so, instead of looking like nothing to do', async ({ page }) => {
  await serve(page, installation())
  await page.route('**/api/organizations/org-1/tasks', (route) => route.fulfill({ status: 500, json: { error: 'Unexpected error' } }))
  await page.goto('/console')
  await expect(page.getByRole('alert')).toBeVisible()
})

test('the public demo says so, until when, and where to get your own', async ({ page }) => {
  await serve(page, installation({ demoExpiresAt: '2027-01-05T14:30:00.000Z' }))
  await page.goto('/console')
  await expect(page.getByTestId('demo-banner')).toContainText('15:30')
  await expect(page.getByRole('link', { name: 'Installeer je eigen gruitlog' })).toHaveAttribute('href', 'https://gruitlog.example/install')
})

test('a practising brewery says so on every screen and every page of paper, and starts for real only knowingly', async ({ page }) => {
  const state = installation({ org: { ...brewery, practising: true } })
  await serve(page, state)
  await page.goto('/console')
  await expect(page.getByTestId('practice-banner')).toBeVisible()
  await expect(page.getByTestId('practice-stamp')).toBeHidden()
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByTestId('practice-stamp')).toBeVisible()
  await expect(page.getByTestId('practice-stamp')).toHaveText('OEFENING')
  await page.emulateMedia({ media: 'screen' })

  await page.getByRole('link', { name: 'Opnieuw beginnen of echt starten' }).click()
  await page.getByRole('button', { name: 'Echt starten' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nummer van je volgende brouwsel').fill('88')
  await dialog.getByRole('button', { name: 'Echt starten' }).click()
  // Not without the box ticked.
  expect(state.started).toBeUndefined()
  await dialog.getByLabel('Ik begrijp dat ik hierna niets meer kan wissen.').check()
  await dialog.getByRole('button', { name: 'Echt starten' }).click()
  await expect(page.getByRole('status')).toContainText('telt vanaf nu echt')
  await expect(page.getByTestId('practice-banner')).toHaveCount(0)
  expect(state.started).toEqual({ keep: 'lists', brewNumber: 88 })
})

test('the Excel template is handed out, and read back in this browser', async ({ page }) => {
  const state = installation({ org: { ...brewery, practising: true } })
  await serve(page, state)
  await page.goto('/console/settings/import')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Bestand downloaden' }).click()])
  expect(file.suggestedFilename()).toMatch(/^gruitlog-gegevens-.*\.xlsx$/)
  const chooser = page.getByLabel('Ingevuld bestand')
  await chooser.setInputFiles((await file.path())!)
  await expect(page.getByText('Er staat nog niets in dit bestand.')).toBeVisible()
  await chooser.setInputFiles({ name: 'x.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('iets anders') })
  await expect(page.getByRole('alert')).toContainText('geen Excel-bestand')
})
