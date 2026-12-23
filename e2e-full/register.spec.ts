// A brewer's round, from a sack of malt to the café and back, through the
// real thing: a phone in the brewhouse and the console in the office.
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test'
import { guardCsp } from '../e2e/csp-guard'

const run = Date.now().toString(36)
const names = { supplier: `Mouterij ${run}`, malt: `Pilsmout ${run}`, sugar: `Kandij ${run}`, beer: `Blond ${run}`, format: `Fles 33 cl ${run}`, cafe: `Café ${run}`, bag: `M-${run}` }
const shots = process.env.SHOTS

async function signIn(browser: Browser, path: string, phone = false): Promise<Page> {
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 900 } })
  const violations = guardCsp(context)
  const page = await context.newPage()
  page.on('pageerror', (err) => expect.soft(err.message).toBe(''))
  page.on('close', () => expect.soft(violations()).toEqual([]))
  await page.goto(path)
  await page.getByRole('link', { name: 'Aanmelden' }).click()
  await page.getByLabel('Name').fill('An Tester')
  await page.getByLabel('E-mail').fill('an@brouwerij.test')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL((url) => url.port === '8887')
  return page
}
const shot = (page: Page, name: string) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : undefined)
const said = (page: Page, text: string | RegExp) => expect(page.getByRole('status').filter({ hasText: text })).toBeVisible()
// The option with this in it.
const pick = async (select: Locator, text: string) => select.selectOption((await select.locator('option').filter({ hasText: text }).first().getAttribute('value'))!)
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

test('from a sack of malt to the café, and back', async ({ browser }) => {
  test.setTimeout(180_000)
  const office = await signIn(browser, '/console')
  const first = office.getByLabel('Naam van de brouwerij')
  await expect(first.or(office.getByRole('link', { name: 'Grondstoffen' }).first())).toBeVisible()
  if (await first.isVisible()) {
    await first.fill('Brouwerij De Proef')
    await office.getByRole('button', { name: 'Brouwerij aanmaken' }).click()
  }
  const nav = (name: string) => office.locator('[data-sidebar="menu"]').getByRole('link', { name, exact: true }).click()
  const dialog = office.getByRole('dialog')

  await test.step('the lists: pasted from Excel, and one format', async () => {
    await nav('Lijsten')
    await office.getByRole('main').getByRole('link', { name: 'Grondstoffen', exact: true }).click()
    await office.getByRole('button', { name: 'Plakken uit Excel' }).click()
    await dialog.getByLabel('Geplakte cellen').fill(`${names.malt}\tMout\n${names.sugar}\tGoud`)
    await expect(dialog.getByText('Deze lijnen kloppen niet: 2')).toBeVisible()
    await dialog.getByLabel('Geplakte cellen').fill(`${names.malt}\tMout\n${names.sugar}\tSuiker`)
    await dialog.getByRole('button', { name: '2 toevoegen' }).click()
    await said(office, '2 toegevoegd')
    await office.getByRole('main').getByRole('link', { name: 'Verpakkingen' }).click()
    await office.getByRole('button', { name: 'Toevoegen' }).click()
    await dialog.getByLabel('Naam').fill(names.format)
    await dialog.getByLabel('Inhoud (liter)').fill('0,33')
    await dialog.getByRole('button', { name: 'Toevoegen' }).click()
    await expect(office.getByRole('row', { name: names.format })).toContainText('0,33 l')
    await shot(office, 'lists')
  })

  await test.step('a recipe', async () => {
    await nav('Recepten')
    await office.getByRole('button', { name: 'Nieuw bier' }).click()
    await dialog.getByLabel('Naam').fill(names.beer)
    await dialog.getByLabel('Graden Plato').fill('14,5')
    await dialog.getByLabel('Grondstof', { exact: true }).selectOption({ label: names.malt })
    await dialog.getByLabel('Hoeveelheid', { exact: true }).fill('24')
    await dialog.getByRole('button', { name: 'Bewaren' }).click()
    await expect(office.getByText(names.beer)).toBeVisible()
    await shot(office, 'recipes')
  })

  const phone = await signIn(browser, '/', true)
  const task = (name: string) => phone.getByRole('navigation').getByRole('link', { name }).click()

  await test.step('on the phone: a delivery of two materials, from a new supplier', async () => {
    await shot(phone, 'phone-home')
    await task('Levering')
    await phone.getByRole('button', { name: 'Nieuwe leverancier' }).click()
    await phone.getByLabel('Nieuwe leverancier').last().fill(names.supplier)
    await phone.getByRole('button', { name: 'Toevoegen', exact: true }).click()
    await expect(phone.getByLabel('Leverancier', { exact: true }).locator('option:checked')).toHaveText(names.supplier)
    const line = (n: number) => phone.getByRole('group', { name: `Grondstof ${n}` })
    await line(1).getByLabel('Grondstof', { exact: true }).selectOption({ label: names.malt })
    await line(1).getByLabel('Hoeveelheid', { exact: true }).fill('1.250')
    await line(1).getByLabel('Lotnummer', { exact: true }).fill(names.bag)
    await phone.getByRole('button', { name: 'Nog een grondstof' }).click()
    await line(2).getByLabel('Grondstof', { exact: true }).selectOption({ label: names.sugar })
    await line(2).getByLabel('Hoeveelheid', { exact: true }).fill('25')
    await line(2).getByLabel('Lotnummer onbekend').check()
    await phone.getByRole('button', { name: 'Levering boeken' }).click()
    // 1250 or 1,25? It asks.
    await expect(phone.getByRole('alert')).toContainText('Hoeveelheid')
    await line(1).getByLabel('Hoeveelheid', { exact: true }).fill('500')
    await fits(phone)
    await shot(phone, 'phone-delivery')
    await phone.getByRole('button', { name: 'Levering boeken' }).click()
    await said(phone, 'Geboekt')
  })

  await test.step('it is in stock', async () => {
    await nav('Grondstoffen')
    await expect(office.getByRole('row', { name: names.bag })).toContainText('500 kg')
    await expect(office.getByRole('row', { name: names.supplier }).filter({ hasText: 'onbekend' }).first()).toContainText('25 kg')
    await shot(office, 'materials')
  })

  await test.step('brew day', async () => {
    await task('Brouwdag')
    await phone.getByRole('link', { name: 'Nieuw brouwsel' }).click()
    await phone.getByLabel('Bier').selectOption({ label: `${names.beer} (v1)` })
    await phone.getByRole('button', { name: 'Nieuw brouwsel' }).click()
    await expect(phone.getByRole('heading', { level: 1 })).toContainText(names.beer)
    await phone.getByRole('listitem').filter({ hasText: names.malt }).getByRole('button', { name: 'Grondstof boeken' }).click()
    const form = phone.getByRole('dialog')
    // The recipe's material, its lot already chosen. More than there is: refused, nothing lost.
    await expect(form.getByLabel('Grondstof, lotnummer').locator('option:checked')).toContainText(names.bag)
    await form.getByLabel('Hoeveelheid', { exact: true }).fill('501')
    await form.getByRole('button', { name: 'Grondstof boeken' }).click()
    await expect(form.getByRole('alert')).toHaveText('Er is niet genoeg voorraad voor deze boeking')
    await form.getByLabel('Hoeveelheid', { exact: true }).fill('240,5')
    await form.getByRole('button', { name: 'Grondstof boeken' }).click()
    await said(phone, 'Geboekt')
    await phone.getByRole('button', { name: 'Meting toevoegen' }).click()
    await form.getByLabel('Waarde').fill('14,6')
    await form.getByRole('button', { name: 'Meting toevoegen' }).click()
    await expect(phone.getByText('14,6', { exact: true })).toBeVisible()
    await fits(phone)
    await shot(phone, 'phone-brew')
  })

  let lotNo = ''
  await test.step('packaging, with sugar', async () => {
    await phone.getByRole('button', { name: 'Afvullen' }).click()
    const form = phone.getByRole('dialog')
    lotNo = await form.getByLabel('Lotnummer', { exact: true }).inputValue()
    expect(lotNo).toMatch(/^\d{4}-\d{3}$/)
    await form.getByLabel('Verpakking').selectOption({ label: names.format })
    await form.getByLabel('Aantal stuks').fill('2900')
    await form.getByLabel('Graden Plato van het bier').fill('14,2')
    await form.getByLabel('Alcohol (% vol)').fill('6,5')
    await form.getByRole('button', { name: 'Grondstof boeken' }).click()
    await pick(form.getByLabel('Grondstof, lotnummer'), names.sugar)
    await form.getByLabel('Hoeveelheid', { exact: true }).fill('6')
    await fits(phone)
    await shot(phone, 'phone-packaging')
    await form.getByRole('button', { name: 'Afvullen' }).click()
    await expect(phone.getByText(lotNo)).toBeVisible()
  })

  await test.step('to the café, on a phone that lost its connection', async () => {
    await phone.getByRole('button', { name: 'Terug', exact: true }).click()
    await task('Uitslag')
    await pick(phone.getByLabel('Lotnummer', { exact: true }), names.beer)
    await phone.getByRole('button', { name: 'Nieuwe klant' }).click()
    await phone.getByLabel('Nieuwe klant').last().fill(names.cafe)
    await phone.getByRole('button', { name: 'Toevoegen', exact: true }).click()
    await phone.getByLabel('Aantal stuks').fill('240')
    // It arrives, but the answer gets lost.
    await phone.route('**/outgoing', async (route) => {
      await route.fetch()
      await route.abort()
    })
    await phone.getByRole('button', { name: 'Bewaren' }).click()
    await expect(phone.getByRole('alert')).toContainText('Geen verbinding')
    await phone.unroute('**/outgoing')
    await shot(phone, 'phone-outgoing')
    await phone.getByRole('button', { name: 'Bewaren' }).click()
    await said(phone, 'de vorige keer al geboekt')
  })

  await test.step('the office sees it once, and takes it back', async () => {
    await nav('Partijen')
    await expect(office.getByRole('row', { name: names.beer })).toContainText('2.660')
    await shot(office, 'lots')
    await office.getByRole('row', { name: names.beer }).getByRole('link').click()
    await expect(office.getByRole('row', { name: 'Verkoop' })).toContainText(names.cafe)
    await shot(office, 'lot')
  })

  await test.step('from the sack to the café', async () => {
    await nav('Traceren')
    await office.getByRole('searchbox').fill(names.bag.toLowerCase())
    await office.getByRole('button', { name: 'Zoeken' }).click()
    await office.getByRole('link', { name: names.bag }).click()
    await expect(office.getByText(names.cafe)).toBeVisible()
    await expect(office.getByText('240 stuks', { exact: false })).toBeVisible()
    await shot(office, 'trace')
    if (shots) {
      await office.emulateMedia({ media: 'print' })
      await shot(office, 'trace-print')
      await office.emulateMedia({ media: 'screen' })
    }
    // And from the bottle back to the sack.
    await office.getByRole('link', { name: 'Ander lotnummer' }).click()
    await office.getByRole('searchbox').fill(lotNo)
    await office.getByRole('button', { name: 'Zoeken' }).click()
    await office.getByRole('link', { name: lotNo, exact: true }).click()
    await expect(office.getByText(names.bag)).toBeVisible()
    await expect(office.getByText('toegevoegd bij het afvullen')).toBeVisible()
  })

  await test.step('the reports know it too', async () => {
    await nav('Rapporten')
    await office.getByRole('link', { name: /Accijnsaangifte/ }).click()
    // This year's rate, unless an earlier run confirmed it: small, up to 12.500 hl.
    const year = new Date().getFullYear()
    const confirm = office.getByRole('button', { name: `Tarief ${year} bevestigen` })
    await expect(office.getByText('Tarief', { exact: true })).toBeVisible()
    if (await confirm.isVisible()) {
      await expect(office.getByRole('row', { name: names.beer })).toContainText('13,32')
      await confirm.click()
      await dialog.getByLabel('Jaarproductie').selectOption('12500')
      await dialog.getByRole('button', { name: `Tarief ${year} bevestigen` }).click()
      await expect(dialog.getByRole('alert')).toContainText('voorwaarden')
      await dialog.getByLabel(/zelfstandig/).check()
      await dialog.getByRole('button', { name: `Tarief ${year} bevestigen` }).click()
      await expect(office.getByText('€ 1,7428 per hl°Plato')).toBeVisible()
    }
    // 240 bottles of 33 cl: 79 whole litres, category 14, 11 hl degrees.
    await expect(office.getByRole('row', { name: names.beer })).toContainText(/240\s*79\s*14\s*11\s*€\s*4,36\s*€\s*14,81\s*€\s*7,79/)
    await nav('Rapporten')
    await office.getByRole('link', { name: /Voorraadfiche afgewerkte/ }).click()
    await expect(office.getByRole('region', { name: names.beer })).toContainText('2.660')
    await nav('Rapporten')
    await office.getByRole('link', { name: /Brouwaangifte/ }).click()
    await office.getByRole('checkbox', { name: names.beer }).check()
    await office.getByRole('button', { name: 'Brouwaangifte maken' }).click()
    await expect(office.getByRole('article')).toContainText(names.beer)
  })

  await test.step('taken back: both the sale and the release', async () => {
    await nav('Partijen')
    await office.getByRole('row', { name: names.beer }).getByRole('link').click()
    await office.getByRole('row', { name: 'Verkoop' }).getByRole('button', { name: 'Terugdraaien' }).click()
    await dialog.getByLabel('Reden').fill('Verkeerde klant')
    await dialog.getByRole('button', { name: 'Terugdraaien' }).click()
    await expect(office.getByText('2.900', { exact: true })).toBeVisible()
    await nav('Overzicht')
    await expect(office.getByText('Bezig en gepland')).toBeVisible()
    await shot(office, 'overview')
  })
  // Once per database: there is no way back to practising after it.
  await test.step('practising: wiped, and then for real after a filed declaration', async () => {
    if (!(await office.getByTestId('practice-banner').isVisible())) return
    await office.getByRole('link', { name: 'Opnieuw beginnen of echt starten' }).click()
    await office.getByRole('button', { name: 'Boekingen wissen' }).click()
    await dialog.getByRole('button', { name: 'Boekingen wissen' }).click()
    await said(office, 'Gewist')
    await nav('Brouwsels')
    await expect(office.getByRole('row', { name: names.beer })).toHaveCount(0)
    await office.getByRole('button', { name: 'Nieuw brouwsel' }).first().click()
    await pick(dialog.getByLabel('Bier'), names.beer)
    await dialog.getByRole('button', { name: 'Nieuw brouwsel' }).click()
    await expect(office.getByRole('heading', { name: names.beer })).toBeVisible()
    await nav('Rapporten')
    await office.getByRole('link', { name: /Brouwaangifte/ }).click()
    await office.getByRole('checkbox', { name: names.beer }).check()
    await office.getByRole('button', { name: 'Brouwaangifte maken' }).click()
    await office.getByRole('row', { name: names.beer }).getByRole('button', { name: /ingediend/i }).click()
    await dialog.getByLabel('Ja, echt ingediend').check()
    await dialog.getByRole('button', { name: /ingediend/i }).click()
    await expect(office.getByTestId('practice-banner')).toHaveCount(0)
    await expect(office.getByText(/^Ingediend op/)).toBeVisible()
    await office.goto('/console/settings/practice')
    await expect(office.getByText('Je register telt echt sinds')).toBeVisible()
    await expect(office.getByRole('button', { name: 'Alles wissen' })).toHaveCount(0)
  })
  await phone.close()
  await office.close()
})
