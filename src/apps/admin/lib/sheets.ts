// The register as lists a person reads in Excel, made from a backup's tables.
import type { REGISTER_MESSAGES } from '@/register/messages'
import type { Backup, Cell } from './backup'
import type { BackupTexts } from '../routes/settings/backup-messages'

type Row = Record<string, Cell>
export type SheetName = 'journal' | 'brews' | 'lots'
type Register = (typeof REGISTER_MESSAGES)['nl']

const rowsOf = (b: Backup, name: string): Row[] => {
  const t = b.tables[name]
  return t ? t.rows.map((row) => Object.fromEntries(t.columns.map((c, i) => [c, row[i]]))) : []
}
const byId = (rows: Row[]) => new Map(rows.map((r) => [r.id, r]))

// Belgian Excel: semicolons between cells, a comma in a number. A text that
// Excel would run as a formula gets an apostrophe before it.
const cell = (value: Cell | undefined) => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return String(value).replace('.', ',')
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
export const toCsv = (rows: (Cell | undefined)[][]) => `\ufeff${rows.map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`

const scaled = (value: Cell, by: number) => (typeof value === 'number' ? value / by : null)
const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels', dateStyle: 'short', timeStyle: 'short' })
const moment = (at: Cell) => (at ? local.format(new Date(String(at))) : null)

export function sheet(b: Backup, name: SheetName, t: BackupTexts, r: Register): string {
  const beers = byId(rowsOf(b, 'beers'))
  const recipes = byId(rowsOf(b, 'recipe_versions'))
  const brews = byId(rowsOf(b, 'brews'))
  const lots = byId(rowsOf(b, 'finished_lots'))
  const formats = byId(rowsOf(b, 'formats'))
  const beerOf = (lot?: Row) => beers.get(lot?.beer_id ?? null)?.name
  const h = t.columns

  if (name === 'brews')
    return toCsv([
      [h.brewNo, h.beer, h.recipeVersion, h.status, h.mashAt, h.wortAt, h.endAt, h.wortLitres, h.wortPlato, h.remarks],
      ...[...brews.values()]
        .sort((x, y) => Number(x.number) - Number(y.number))
        .map((x) => {
          const recipe = recipes.get(x.recipe_id)
          return [x.number, beers.get(recipe?.beer_id ?? null)?.name, recipe?.version, r.statuses[x.status as keyof Register['statuses']], moment(x.mash_at), moment(x.wort_at), moment(x.end_at), scaled(x.wort_ml, 1000), scaled(x.wort_plato_c, 100), x.remarks]
        }),
    ])

  if (name === 'lots') {
    const from = new Map<Cell, Cell[]>()
    for (const x of rowsOf(b, 'lot_brews')) from.set(x.lot_id, [...(from.get(x.lot_id) ?? []), brews.get(x.brew_id)?.number ?? null])
    const packaged = new Map<Cell, number>()
    for (const x of rowsOf(b, 'stock_movements')) if (x.kind === 'packaging') packaged.set(x.finished_lot_id, (packaged.get(x.finished_lot_id) ?? 0) + Number(x.quantity))
    return toCsv([
      [h.lotNo, h.beer, h.format, h.unitLitres, h.packagedOn, h.bestBefore, h.plato, h.abv, h.units, h.fromBrews],
      ...[...lots.values()].map((x) => [x.lot_no, beerOf(x), formats.get(x.format_id)?.name, scaled(x.unit_ml, 1000), x.packaged_on, x.best_before, scaled(x.plato_c, 100), scaled(x.abv_c, 100), packaged.get(x.id) ?? 0, (from.get(x.id) ?? []).join(' + ')]),
    ])
  }

  const materials = byId(rowsOf(b, 'materials'))
  const materialLots = byId(rowsOf(b, 'material_lots'))
  const partners = byId(rowsOf(b, 'partners'))
  const documents = byId(rowsOf(b, 'documents'))
  const movements = rowsOf(b, 'stock_movements')
  const numbers = new Map(movements.map((x) => [x.id, x.seq]))
  return toCsv([
    [h.no, h.day, h.kind, h.product, h.lotNo, h.quantity, h.unit, h.duty, h.brewNo, h.intoLot, h.partner, h.document, h.reason, h.takesBack, h.by, h.recordedAt],
    ...movements.map((x) => {
      const bag = materialLots.get(x.material_lot_id)
      const material = materials.get(bag?.material_id ?? null)
      const lot = lots.get(x.finished_lot_id)
      const weighed = material?.unit === 'g'
      return [
        x.seq,
        x.occurred_on,
        r.movements[x.kind as keyof Register['movements']],
        material?.name ?? [beerOf(lot), formats.get(lot?.format_id ?? null)?.name].filter(Boolean).join(', '),
        bag ? (bag.supplier_lot ?? t.unknownLot) : lot?.lot_no,
        weighed ? scaled(x.quantity, 1000) : x.quantity,
        weighed ? 'kg' : t.pieces,
        x.duty && t.duty[x.duty as 'suspended' | 'paid'],
        brews.get(x.brew_id)?.number,
        lots.get(x.into_lot_id)?.lot_no,
        partners.get(x.partner_id)?.name,
        documents.get(x.document_id)?.number,
        x.reason,
        x.reverses_id && numbers.get(x.reverses_id),
        x.recorded_by,
        moment(x.recorded_at),
      ]
    }),
  ])
}
