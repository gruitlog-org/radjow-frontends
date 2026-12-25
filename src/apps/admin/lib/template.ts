// The Excel template: a brewery's lists, recipes and stock in one file, to
// fill in and import (gruitlog-backend src/register/import.ts). It comes with
// what is there already, so one file starts a brewery and adds to it later.
import { LEVIES, MATERIAL_KINDS, VESSEL_KINDS, type Beer, type FinishedLot, type Format, type Material, type MaterialLot, type Partner, type Vessel } from '@/register/api'
import { REGISTER_MESSAGES } from '@/register/messages'
import { parseScaled, today, type Unit } from '@/register/numbers'
import { LOCALES, type Locale } from '@/shared/i18n'
import { TEMPLATE_TEXTS, type TemplateTexts } from './template-texts'
import { readXlsx, writeXlsx, type CellValue, type WriteColumn, type WriteSheet } from './xlsx'

export interface Present {
  partners: Partner[]
  materials: Material[]
  formats: Format[]
  vessels: Vessel[]
  beers: Beer[]
  lots: MaterialLot[]
  beerLots: FinishedLot[]
}
export const SHEETS = ['partners', 'materials', 'formats', 'vessels', 'recipes', 'stock', 'beerStock'] as const
export type SheetId = (typeof SHEETS)[number]
const STOCK: SheetId[] = ['stock', 'beerStock']
const UNITS = ['kg', 'g', 'piece'] as const
type StockUnit = (typeof UNITS)[number]

interface Column {
  key: string
  type: 'text' | 'yes' | 'choice' | 'number' | 'date'
  width: number
  required?: true
  decimals?: number
  // Of what is stored, decimals and all.
  range?: [number, number]
  options?: readonly string[]
  words?: (locale: Locale) => Record<string, string>
  from?: SheetId
}
const MAX_QUANTITY = 100_000_000
const kinds = (options: readonly string[], of: 'materialKinds' | 'vesselKinds' | 'levies') => ({ type: 'choice' as const, options, words: (l: Locale) => REGISTER_MESSAGES[l][of] as Record<string, string> })
const COLUMNS: Record<SheetId, Column[]> = {
  partners: [
    { key: 'name', type: 'text', width: 32, required: true },
    { key: 'isSupplier', type: 'yes', width: 13 },
    { key: 'isCustomer', type: 'yes', width: 13 },
    { key: 'address', type: 'text', width: 40 },
    { key: 'contact', type: 'text', width: 30 },
    { key: 'exciseNo', type: 'text', width: 20 },
  ],
  materials: [
    { key: 'name', type: 'text', width: 32, required: true },
    { key: 'kind', width: 20, required: true, ...kinds(MATERIAL_KINDS, 'materialKinds') },
  ],
  formats: [
    { key: 'name', type: 'text', width: 32, required: true },
    { key: 'unitMl', type: 'number', width: 18, required: true, decimals: 3, range: [1, MAX_QUANTITY] },
    { key: 'levy', width: 30, required: true, ...kinds(LEVIES, 'levies') },
  ],
  vessels: [
    { key: 'number', type: 'text', width: 22, required: true },
    { key: 'kind', width: 20, required: true, ...kinds(VESSEL_KINDS, 'vesselKinds') },
    { key: 'capacityMl', type: 'number', width: 18, required: true, decimals: 3, range: [1, MAX_QUANTITY] },
    { key: 'room', type: 'text', width: 24 },
  ],
  recipes: [
    { key: 'name', type: 'text', width: 28, required: true },
    { key: 'targetPlatoC', type: 'number', width: 15, required: true, decimals: 2, range: [100, 4000] },
    { key: 'material', type: 'text', width: 32, required: true, from: 'materials' },
    { key: 'gPerHl', type: 'number', width: 24, required: true, decimals: 0, range: [1, MAX_QUANTITY] },
  ],
  stock: [
    { key: 'material', type: 'text', width: 32, required: true, from: 'materials' },
    { key: 'supplier', type: 'text', width: 32, required: true, from: 'partners' },
    { key: 'supplierLot', type: 'text', width: 22, required: true },
    { key: 'quantity', type: 'number', width: 14, required: true, decimals: 3 },
    { key: 'unit', type: 'choice', width: 11, required: true, options: UNITS, words: (l) => TEMPLATE_TEXTS[l].units },
    { key: 'bestBefore', type: 'date', width: 15 },
  ],
  beerStock: [
    { key: 'beer', type: 'text', width: 28, required: true, from: 'recipes' },
    { key: 'format', type: 'text', width: 24, required: true, from: 'formats' },
    { key: 'lotNo', type: 'text', width: 20, required: true },
    { key: 'suspended', type: 'number', width: 26, decimals: 0, range: [0, MAX_QUANTITY] },
    { key: 'paid', type: 'number', width: 26, decimals: 0, range: [0, MAX_QUANTITY] },
    { key: 'platoC', type: 'number', width: 15, required: true, decimals: 2, range: [1, 4000] },
    { key: 'abvC', type: 'number', width: 17, required: true, decimals: 2, range: [0, 3000] },
    { key: 'packagedOn', type: 'date', width: 15, required: true },
    { key: 'bestBefore', type: 'date', width: 15 },
  ],
}
const headersOf = (t: TemplateTexts, sheet: SheetId) => t.headers[sheet] as Record<string, string>

// --- The file to fill in ---

export function makeTemplate(present: Present, locale: Locale, withStock: boolean): Uint8Array<ArrayBuffer> {
  const t = TEMPLATE_TEXTS[locale]
  const kept = <T extends { archived: boolean }>(rows: T[]) => rows.filter((r) => !r.archived)
  const word = (sheet: SheetId, key: string, value: string) => COLUMNS[sheet].find((c) => c.key === key)!.words!(locale)[value]
  const nameOf = new Map(present.materials.map((m) => [m.id, m.name]))
  const rows: Record<SheetId, CellValue[][]> = {
    partners: kept(present.partners).map((p) => [p.name, p.isSupplier ? t.yes : null, p.isCustomer ? t.yes : null, p.address, p.contact, p.exciseNo]),
    materials: kept(present.materials).map((m) => [m.name, word('materials', 'kind', m.kind)]),
    formats: kept(present.formats).map((f) => [f.name, f.unitMl / 1000, word('formats', 'levy', f.levy)]),
    vessels: kept(present.vessels).map((v) => [v.number, word('vessels', 'kind', v.kind), v.capacityMl / 1000, v.room]),
    recipes: kept(present.beers).flatMap((b): CellValue[][] => b.recipe?.lines.map((l, i) => [i ? null : b.name, i ? null : b.recipe!.targetPlatoC / 100, nameOf.get(l.materialId) ?? null, l.gPerHl]) ?? [[b.name, null, null, null]]),
    stock: [],
    beerStock: [],
  }
  const sheets = SHEETS.filter((s) => withStock || !STOCK.includes(s)).map((sheet): WriteSheet => {
    const columns = COLUMNS[sheet].map((c): WriteColumn => ({
      header: headersOf(t, sheet)[c.key],
      width: c.width,
      look: c.type === 'number' || c.type === 'date' ? c.type : 'text',
      required: c.required,
      choices: c.type === 'yes' ? [t.yes, t.no] : c.options?.map((o) => c.words!(locale)[o]),
      from: c.from && { sheet: t.sheets[c.from], column: 0 },
    }))
    return { name: t.sheets[sheet], columns, rows: rows[sheet] }
  })
  const about = withStock ? t.helpLines : [...t.helpLines.slice(0, t.helpLines.indexOf(`#${t.sheets.stock}`)), t.helpNoStock]
  return writeXlsx([{ name: t.help, lines: about.map((l) => (l.startsWith('#') ? { text: l.slice(1), title: true } : { text: l })) }, ...sheets])
}

// --- And filled in ---

export interface Problem {
  sheet: SheetId
  // As Excel numbers them; null: the sheet as a whole.
  row: number | null
  text: string
}
export interface Filled {
  problems: Problem[]
  found: { sheet: SheetId; fresh: number; there: number }[]
  // What to send.
  body: Record<string, unknown>
}

const MAX_ROWS = 500
const MAX_TEXT = 200
const lower = (s: string) => s.trim().toLocaleLowerCase()
// As the database compares names: only a to z.
export const nameKey = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase())
const YES = new Set(['x', '✓', 'v', '1', 'true', 'waar', 'vrai', ...LOCALES.map((l) => TEMPLATE_TEXTS[l].yes)])
const NO = new Set(['0', 'false', 'onwaar', 'faux', '-', ...LOCALES.map((l) => TEMPLATE_TEXTS[l].no)])
const UNKNOWN = new Set(['?', ...LOCALES.map((l) => TEMPLATE_TEXTS[l].unknown), 'inconnue'])

const WRONG = Symbol('wrong')
function scaled(cell: CellValue, decimals: number): number | null {
  if (typeof cell === 'string') return parseScaled(cell, decimals)
  const value = (cell as number) * 10 ** decimals
  const whole = Math.round(value)
  // Excel keeps 0.33 as 0.33000000000000002.
  return whole >= 0 && Math.abs(value - whole) < 1e-6 * Math.max(1, value) ? whole : null
}
function dayIn(cell: CellValue, fromSerial: (serial: number) => string): string | null {
  // 1 January 2000 to 2100: 2027 in a cell is a year, not a day in 1905.
  if (typeof cell === 'number') return cell >= 36_526 && cell < 73_051 ? fromSerial(cell) : null
  const text = (cell as string).trim()
  const parts = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/)?.slice(1) ?? text.match(/^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$/)?.slice(1).reverse()
  if (!parts) return null
  const day = parts.map((p, i) => p.padStart(i ? 2 : 4, '0')).join('-')
  const date = new Date(`${day}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day ? day : null
}

// Null: not one of our templates.
export async function readTemplate(file: Uint8Array, present: Present, locale: Locale, withStock: boolean): Promise<Filled | null> {
  const book = await readXlsx(file).catch(() => null)
  if (!book) return null
  const t = TEMPLATE_TEXTS[locale]
  const problems: Problem[] = []
  type Row = { at: number; blank: Set<string>; values: Record<string, unknown> }
  const say = (sheet: SheetId, row: number | null, text: string) => problems.push({ sheet, row, text })

  const page = (sheet: SheetId) => book.sheets.find((s) => LOCALES.some((l) => lower(TEMPLATE_TEXTS[l].sheets[sheet]) === lower(s.name)))
  if (!SHEETS.some(page)) return null

  // The cells of a sheet, each read as its column says.
  function rowsOf(sheet: SheetId): Row[] {
    const [heads, ...lines] = page(sheet)?.rows ?? []
    if (!lines.some((l) => l.some((c) => c !== null && String(c).trim()))) return []
    const at = COLUMNS[sheet].map((c) => (heads ?? []).findIndex((h) => typeof h === 'string' && LOCALES.some((l) => lower(headersOf(TEMPLATE_TEXTS[l], sheet)[c.key]) === lower(h.replace(/\*\s*$/, '')))))
    const missing = COLUMNS[sheet].filter((c, i) => c.required && at[i] < 0)
    for (const c of missing) say(sheet, null, t.problems.column(headersOf(t, sheet)[c.key]))
    if (missing.length) return []
    const rows = lines.flatMap((line, i): Row[] => {
      const cells = at.map((n) => (n < 0 ? null : typeof line[n] === 'string' ? (line[n] as string).trim() || null : (line[n] ?? null)))
      if (cells.every((c) => c === null)) return []
      const row: Row = { at: i + 2, blank: new Set(), values: {} }
      COLUMNS[sheet].forEach((c, n) => {
        const label = headersOf(t, sheet)[c.key]
        const value = read(c, cells[n], label, (text) => say(sheet, row.at, text))
        if (cells[n] === null) row.blank.add(c.key)
        row.values[c.key] = value
      })
      return [row]
    })
    if (rows.length > MAX_ROWS) say(sheet, null, t.problems.rows)
    return rows
  }
  function read(c: Column, cell: CellValue, label: string, wrong: (text: string) => void): unknown {
    const no = (text: string) => {
      wrong(text)
      return WRONG
    }
    if (cell === null) return c.type === 'yes' ? false : null
    if (c.type === 'number') {
      const value = scaled(cell, c.decimals!)
      return value === null || (c.range && (value < c.range[0] || value > c.range[1])) ? no(t.problems.number(label)) : value
    }
    if (c.type === 'date') return dayIn(cell, book!.day) ?? no(t.problems.date(label))
    const text = String(cell)
    if (c.type === 'text') return text.length > MAX_TEXT ? no(t.problems.long(label)) : text
    if (c.type === 'yes') return YES.has(lower(text)) ? true : NO.has(lower(text)) ? false : no(t.problems.choice(label, `${t.yes} / ${t.no}`))
    const option = c.options!.find((o) => o === lower(text) || LOCALES.some((l) => lower(c.words!(l)[o]) === lower(text)))
    return option ?? no(t.problems.choice(label, c.options!.map((o) => c.words!(locale)[o]).join(', ')))
  }
  // Every required cell there? A wrong one was told already.
  const complete = (sheet: SheetId, row: Row, except: string[] = []) => {
    const missing = COLUMNS[sheet].filter((c) => c.required && !except.includes(c.key) && row.blank.has(c.key))
    for (const c of missing) say(sheet, row.at, t.problems.required(headersOf(t, sheet)[c.key]))
    return !missing.length && !Object.values(row.values).includes(WRONG)
  }

  const found: Filled['found'] = []
  const count = (sheet: SheetId, total: number, there: number) => total && found.push({ sheet, fresh: total - there, there })

  // --- The four lists.
  const body: Record<string, Record<string, unknown>[]> = {}
  const names = {
    partners: new Set(present.partners.map((p) => nameKey(p.name))),
    materials: new Map<string, Unit>(present.materials.map((m) => [nameKey(m.name), m.unit])),
    formats: new Set(present.formats.map((f) => nameKey(f.name))),
    vessels: new Set(present.vessels.map((v) => nameKey(v.number))),
  }
  for (const sheet of ['partners', 'materials', 'formats', 'vessels'] as const) {
    const first = COLUMNS[sheet][0].key
    const seen = new Set<string>()
    let there = 0
    const rows = rowsOf(sheet).flatMap((row) => {
      const fine = complete(sheet, row)
      const name = row.values[first]
      if (typeof name !== 'string') return []
      if (seen.has(nameKey(name))) say(sheet, row.at, t.problems.twice(name))
      seen.add(nameKey(name))
      const known = names[sheet].has(nameKey(name))
      if (known) there++
      // Named wrongly here, it is not also unknown on the next sheet.
      const values: Record<string, unknown> = sheet === 'materials' ? { ...row.values, unit: row.values.kind === 'packaging' ? 'piece' : 'g' } : row.values
      if (!known && sheet === 'materials') names.materials.set(nameKey(name), values.unit as Unit)
      else if (!known) (names[sheet] as Set<string>).add(nameKey(name))
      return fine ? [values] : []
    })
    body[sheet] = rows
    count(sheet, seen.size, there)
  }

  // --- Recipes: a row per material, the beer on its first one.
  interface Recipe {
    name: string
    // Of its first row, to say there that a recipe needs it.
    at: number | null
    targetPlatoC: unknown
    lines: { material: string; gPerHl: number }[]
  }
  const recipes = new Map<string, Recipe>()
  let current: Recipe | null = null
  for (const row of rowsOf('recipes')) {
    const { name, targetPlatoC, material, gPerHl } = row.values as Record<string, unknown>
    if (typeof name === 'string') {
      current = recipes.get(nameKey(name)) ?? null
      if (!current) {
        current = { name, at: row.blank.has('targetPlatoC') ? row.at : null, targetPlatoC, lines: [] }
        recipes.set(nameKey(name), current)
      }
    } else if (!current) say('recipes', row.at, t.problems.required(t.headers.recipes.name))
    if (current && typeof targetPlatoC === 'number' && typeof current.targetPlatoC === 'number' && targetPlatoC !== current.targetPlatoC) say('recipes', row.at, t.problems.plato)
    // Only a name: a beer without a recipe of its own.
    if (typeof name === 'string' && row.blank.size === 3) continue
    if (!complete('recipes', row, ['name', 'targetPlatoC']) || !current) continue
    const unit = names.materials.get(nameKey(material as string))
    if (!unit) say('recipes', row.at, t.problems.unknownMaterial(material as string))
    else if (unit !== 'g') say('recipes', row.at, t.problems.recipePieces(material as string))
    current.lines.push({ material: material as string, gPerHl: gPerHl as number })
  }
  const beers = new Set(present.beers.map((b) => nameKey(b.name)))
  for (const r of recipes.values()) if (r.at !== null && r.lines.length) say('recipes', r.at, t.problems.required(t.headers.recipes.targetPlatoC))
  body.recipes = [...recipes.values()].map(({ name, targetPlatoC, lines }) => (lines.length ? { name, targetPlatoC, lines } : { name }))
  count('recipes', recipes.size, [...recipes.keys()].filter((k) => beers.has(k)).length)

  // --- What is there now.
  body.stock = []
  body.beerStock = []
  if (withStock) {
    const lotKey = (material: string, supplier: string, lot: string | null) => JSON.stringify([nameKey(material), nameKey(supplier), lot])
    const have = new Set(present.lots.map((l) => lotKey(l.material, l.supplier, l.supplierLot)))
    const seen = new Set<string>()
    let there = 0
    for (const row of rowsOf('stock')) {
      if (row.blank.has('supplierLot')) say('stock', row.at, t.problems.lot)
      if (!complete('stock', row, ['supplierLot']) || row.blank.has('supplierLot')) continue
      const { material, supplier, supplierLot, quantity, unit: typed, bestBefore } = row.values as { material: string; supplier: string; supplierLot: string; quantity: number; unit: StockUnit; bestBefore: string | null }
      const lot = UNKNOWN.has(lower(supplierLot)) ? null : supplierLot
      const unit = names.materials.get(nameKey(material))
      if (!unit) say('stock', row.at, t.problems.unknownMaterial(material))
      if (!names.partners.has(nameKey(supplier))) say('stock', row.at, t.problems.unknownPartner(supplier))
      if (unit && (unit === 'piece') !== (typed === 'piece')) say('stock', row.at, unit === 'piece' ? t.problems.pieces(material) : t.problems.weight(material))
      // Thousandths, as read: of a kilo that is grams.
      const amount = typed === 'kg' ? quantity : quantity / 1000
      if (!Number.isInteger(amount) || amount < 1 || amount > MAX_QUANTITY) say('stock', row.at, t.problems.number(t.headers.stock.quantity))
      const key = lotKey(material, supplier, lot)
      if (lot && seen.has(key)) say('stock', row.at, t.problems.twice(`${material} ${lot}`))
      seen.add(key)
      if (have.has(key)) there++
      body.stock.push({ material, supplier, supplierLot: lot, lotUnknown: lot === null, quantity: amount, bestBefore })
    }
    count('stock', body.stock.length, there)

    const bottled = new Set(present.beerLots.map((l) => JSON.stringify([l.lotNo, nameKey(l.format)])))
    const twice = new Set<string>()
    there = 0
    for (const row of rowsOf('beerStock')) {
      if (!complete('beerStock', row)) continue
      const { beer, format, lotNo, suspended, paid, packagedOn } = row.values as { beer: string; format: string; lotNo: string; suspended: number | null; paid: number | null; packagedOn: string }
      if (!beers.has(nameKey(beer)) && !recipes.has(nameKey(beer))) say('beerStock', row.at, t.problems.unknownBeer(beer))
      if (!names.formats.has(nameKey(format))) say('beerStock', row.at, t.problems.unknownFormat(format))
      if (!suspended && !paid) say('beerStock', row.at, t.problems.noUnits)
      if (lotNo.length > 60) say('beerStock', row.at, t.problems.long(t.headers.beerStock.lotNo))
      if (packagedOn > today()) say('beerStock', row.at, t.problems.future(t.headers.beerStock.packagedOn))
      const key = JSON.stringify([lotNo, nameKey(format)])
      if (twice.has(key)) say('beerStock', row.at, t.problems.twice(`${lotNo}, ${format}`))
      twice.add(key)
      if (bottled.has(key)) there++
      body.beerStock.push({ ...row.values, suspended: suspended ?? 0, paid: paid ?? 0 })
    }
    count('beerStock', body.beerStock.length, there)
  }
  // As someone goes through the file.
  problems.sort((a, b) => SHEETS.indexOf(a.sheet) - SHEETS.indexOf(b.sheet) || (a.row ?? 0) - (b.row ?? 0))
  return { problems, found, body: { ...body, note: t.openingStock } }
}
