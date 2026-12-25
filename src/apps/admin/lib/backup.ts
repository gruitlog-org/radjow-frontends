// The brewery's whole register as one file on someone's own computer, and
// such a file back into an empty brewery. Fetched and sent in pieces
// (gruitlog-backend src/backup): the file itself is made here.
import { getOrganization, orgRequest, type Organization } from '@/shared/api'

export type Cell = string | number | null
export interface Table {
  columns: string[]
  rows: Cell[][]
}
export type Brewery = Pick<Organization, 'name' | 'locale' | 'address' | 'warehousekeeperNo' | 'warehouseNo' | 'paymentMode'> & Partial<Pick<Organization, 'practising' | 'startedOn'>> & { firstBrewNo?: number }
export interface Backup {
  // radjow-backup: a file from before 0.9.0, the same inside.
  format: 'gruitlog-backup' | 'radjow-backup'
  version: 1
  madeAt: string
  brewery: Brewery
  tables: Record<string, Table>
  // Of brewery and tables: a file cut off or changed on the way is noticed.
  sha256: string
}
export interface Contents {
  lastBackupAt: string | null
  firstBrewNo: number
  tables: { name: string; columns: string[]; rows: number }[]
}
type Progress = (done: number, total: number) => void

export const getContents = (org: string) => orgRequest<Contents>(org, 'backup')
export const markMade = (org: string) => orgRequest(org, 'backup/made', 'POST', {})

const total = (c: Contents) => c.tables.reduce((n, t) => n + t.rows, 0)

async function sealed(brewery: Brewery, tables: Record<string, Table>): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([brewery, tables])))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function readOnce(org: string, contents: Contents, progress: Progress): Promise<Record<string, Table>> {
  const tables: Record<string, Table> = {}
  let done = 0
  for (const { name, columns, rows: expected } of contents.tables) {
    const rows: Cell[][] = []
    let after: number | null = expected ? 0 : null
    while (after !== null) {
      const page: { rows: Cell[][]; next: number | null } = await orgRequest(org, `backup/${name}?after=${after}`)
      rows.push(...page.rows)
      after = page.next
      progress(Math.min(done + rows.length, total(contents)), total(contents))
    }
    done += expected
    tables[name] = { columns, rows }
  }
  return tables
}

// Someone may record something meanwhile: then the pieces do not belong
// together, and it starts again.
export async function makeBackup(org: string, progress: Progress = () => {}): Promise<Backup> {
  for (;;) {
    const contents = await getContents(org)
    const { name, locale, address, warehousekeeperNo, warehouseNo, paymentMode, practising, startedOn } = await getOrganization(org)
    const brewery = { name, locale, address, warehousekeeperNo, warehouseNo, paymentMode, practising, startedOn, firstBrewNo: contents.firstBrewNo }
    const tables = await readOnce(org, contents, progress)
    const now = await getContents(org)
    if (now.tables.every((t) => t.rows === tables[t.name]?.rows.length)) return { format: 'gruitlog-backup', version: 1, madeAt: new Date().toISOString(), brewery, tables, sha256: await sealed(brewery, tables) }
  }
}

export const rowsIn = (backup: Backup, table: string) => backup.tables[table]?.rows.length ?? 0

// Null: not a backup, or not all of it.
export async function openBackup(text: string): Promise<Backup | null> {
  try {
    const b = JSON.parse(text) as Backup
    if (!['gruitlog-backup', 'radjow-backup'].includes(b.format) || b.version !== 1 || b.sha256 !== (await sealed(b.brewery, b.tables))) return null
    return b
  } catch {
    return null
  }
}

const PIECE_ROWS = 400
const PIECE_TEXT = 150_000

// In pieces that a small Worker can take.
export function pieces(rows: Cell[][]): Cell[][][] {
  const out: Cell[][][] = []
  let size = Infinity
  for (const row of rows) {
    const length = JSON.stringify(row).length
    if (size + length > PIECE_TEXT || out[out.length - 1].length >= PIECE_ROWS) {
      out.push([])
      size = 0
    }
    out[out.length - 1].push(row)
    size += length
  }
  return out
}

export async function restoreBackup(org: string, backup: Backup, progress: Progress = () => {}): Promise<void> {
  const contents = await getContents(org)
  await orgRequest(org, 'restore', 'POST', {})
  const counts: Record<string, number> = {}
  const all = Object.keys(backup.tables).reduce((n, name) => n + rowsIn(backup, name), 0)
  let position = 0
  let done = 0
  for (const [table, { columns, rows }] of Object.entries(backup.tables)) {
    // A backup of an older version may have its columns in another order, or
    // miss the newest: those stay empty.
    const wanted = contents.tables.find((t) => t.name === table)?.columns ?? columns
    const from = wanted.map((c) => columns.indexOf(c))
    counts[table] = rows.length
    for (const piece of pieces(rows)) {
      await orgRequest(org, 'restore/rows', 'POST', { position: position++, table, rows: piece.map((row) => from.map((i) => (i < 0 ? null : row[i]))) })
      progress((done += piece.length), all)
    }
  }
  await orgRequest(org, 'restore/finish', 'POST', { brewery: backup.brewery, counts })
  await markMade(org)
}

export function download(name: string, type: string, content: string | Uint8Array<ArrayBuffer>) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// "brouwerij-de-proef-2026-12-23.json"
export const fileName = (brewery: string, day: string, rest: string) =>
  `${brewery.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gruitlog'}-${day}${rest}`
