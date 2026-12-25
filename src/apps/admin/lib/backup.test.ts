import { afterEach, describe, expect, it, vi } from 'vitest'
import { REGISTER_MESSAGES } from '@/register/messages'
import { BACKUP_MESSAGES } from '../routes/settings/backup-messages'
import { fileName, makeBackup, openBackup, pieces, restoreBackup, type Cell } from './backup'
import { sheet, toCsv } from './sheets'

const TABLES: Record<string, { columns: string[]; rows: Cell[][] }> = {
  partners: { columns: ['id', 'name'], rows: [['p1', 'Café "De Hoek"; bar']] },
  materials: { columns: ['id', 'name', 'unit'], rows: [['m1', '=Pilsmout', 'g']] },
  material_lots: { columns: ['id', 'material_id', 'supplier_lot'], rows: [['l1', 'm1', null]] },
  beers: { columns: ['id', 'name'], rows: [['b1', 'Blond']] },
  recipe_versions: { columns: ['id', 'beer_id', 'version'], rows: [['r1', 'b1', 2]] },
  brews: { columns: ['id', 'recipe_id', 'number', 'status', 'mash_at', 'wort_ml', 'wort_plato_c'], rows: [['w1', 'r1', 7, 'done', '2026-12-01T07:00:00.000Z', 412500, 1450]] },
  formats: { columns: ['id', 'name'], rows: [['f1', 'Fles 33 cl']] },
  finished_lots: { columns: ['id', 'lot_no', 'beer_id', 'format_id', 'unit_ml', 'plato_c', 'abv_c'], rows: [['x1', 'L-9', 'b1', 'f1', 330, 1420, 650]] },
  lot_brews: { columns: ['lot_id', 'brew_id'], rows: [['x1', 'w1']] },
  stock_movements: {
    columns: ['id', 'seq', 'kind', 'material_lot_id', 'finished_lot_id', 'quantity', 'occurred_on', 'recorded_at', 'recorded_by', 'duty', 'partner_id', 'reverses_id', 'reason'],
    rows: [
      ['s1', 1, 'receipt', 'l1', null, 1250500, '2026-12-01', '2026-12-01T08:00:00.000Z', 'An', null, 'p1', null, null],
      ['s2', 2, 'packaging', null, 'x1', 1000, '2026-12-20', '2026-12-20T08:00:00.000Z', 'An', 'suspended', null, null, null],
      ['s3', 3, 'reversal', null, 'x1', -1000, '2026-12-20', '2026-12-20T09:00:00.000Z', 'An', 'suspended', null, 's2', 'fout'],
    ],
  },
}
// A backend that gives one row per page, and keeps what it is sent.
function serve(over: { grows?: boolean } = {}) {
  const sent: { path: string; body: unknown }[] = []
  let asked = 0
  vi.stubGlobal('fetch', async (url: string, init: { method: string; body?: string }) => {
    const { pathname, searchParams } = new URL(url, 'https://x')
    const path = pathname.replace('/api/organizations/o1', '')
    if (init.method === 'POST') sent.push({ path, body: JSON.parse(init.body!) })
    if (path === '/backup') {
      asked++
      return Response.json({ lastBackupAt: null, tables: Object.entries(TABLES).map(([name, t]) => ({ name, columns: t.columns, rows: t.rows.length + (over.grows && asked === 2 && name === 'brews' ? 1 : 0) })) })
    }
    const table = TABLES[path.replace('/backup/', '')]
    if (table && path.startsWith('/backup/')) {
      const after = Number(searchParams.get('after'))
      return Response.json({ rows: table.rows.slice(after, after + 1), next: after + 1 < table.rows.length ? after + 1 : null })
    }
    return Response.json({ name: 'De Proef', locale: 'nl', address: null, warehousekeeperNo: null, warehouseNo: null, paymentMode: 'immediate', ok: true })
  })
  return { sent, asked: () => asked }
}
afterEach(() => vi.unstubAllGlobals())

describe('the backup file', () => {
  it('holds every page of every table, and opens again', async () => {
    serve()
    const backup = await makeBackup('o1')
    for (const [name, t] of Object.entries(TABLES)) expect(backup.tables[name]).toEqual(t)
    expect(await openBackup(JSON.stringify(backup))).toEqual(backup)
  })

  it('opens a file from before the new name too, and no other', async () => {
    serve()
    const backup = await makeBackup('o1')
    expect(backup.format).toBe('gruitlog-backup')
    expect((await openBackup(JSON.stringify({ ...backup, format: 'radjow-backup' })))?.tables).toEqual(backup.tables)
    expect(await openBackup(JSON.stringify({ ...backup, format: 'other-backup' }))).toBeNull()
  })

  it('starts again when something was recorded meanwhile', async () => {
    const backend = serve({ grows: true })
    await makeBackup('o1')
    expect(backend.asked()).toBe(4)
  })

  it('a changed, cut-off or other file does not open', async () => {
    serve()
    const text = JSON.stringify(await makeBackup('o1'))
    for (const bad of ['', '{}', '[1]', 'null', text.slice(0, -40), text.replace('412500', '412501'), text.replace('"De Proef"', '"Iets"')]) expect(await openBackup(bad), bad.slice(0, 20)).toBeNull()
  })

  it('goes back complete, table by table, with columns where this version has them', async () => {
    const backend = serve()
    const backup = await makeBackup('o1')
    backup.tables.partners = { columns: ['name', 'id'], rows: [['Café', 'p1']] }
    await restoreBackup('o1', backup)
    const paths = backend.sent.map((s) => s.path)
    expect([paths[0], paths.at(-2), paths.at(-1)]).toEqual(['/restore', '/restore/finish', '/backup/made'])
    expect(backend.sent[1].body).toEqual({ position: 0, table: 'partners', rows: [['p1', 'Café']] })
    expect(backend.sent.at(-2)!.body).toMatchObject({ brewery: { name: 'De Proef' }, counts: { partners: 1, stock_movements: 3 } })
  })

  it('pieces are small enough, and nothing gets lost', () => {
    const rows: Cell[][] = Array.from({ length: 1000 }, (_, i) => [i, 'x'.repeat(i % 100 === 0 ? 100_000 : 10)])
    const parts = pieces(rows)
    expect(parts.flat()).toEqual(rows)
    for (const p of parts) expect(p.length <= 400 && JSON.stringify(p).length < 160_000).toBe(true)
    expect(pieces([])).toEqual([])
    expect(fileName('Brouwerij ’t Één & Co.', '2026-12-23', '.json')).toBe('brouwerij-t-een-co-2026-12-23.json')
  })
})

describe('the lists for Excel', () => {
  it('Belgian Excel reads them, and runs nothing in them', () => {
    expect(toCsv([['a;b', 'zei "ja"', 1.5, null, '=1+1', '-x', -2]])).toBe('\ufeff"a;b";"zei ""ja""";1,5;;\'=1+1;\'-x;-2\r\n')
  })

  it('say it in words, not in ids', async () => {
    serve()
    const backup = await makeBackup('o1')
    const lines = (name: 'journal' | 'brews' | 'lots') => sheet(backup, name, BACKUP_MESSAGES.nl, REGISTER_MESSAGES.nl).slice(1).split('\r\n')
    expect(lines('journal')[1]).toBe('1;2026-12-01;Levering;\'=Pilsmout;onbekend;1250,5;kg;;;;"Café ""De Hoek""; bar";;;;An;2026-12-01 09:00')
    expect(lines('journal')[2]).toContain('Blond, Fles 33 cl;L-9;1000;stuks;onder schorsing')
    expect(lines('journal')[3]).toContain(';fout;2;An;')
    expect(lines('brews')[1]).toBe('7;Blond;2;Klaar;2026-12-01 08:00;;;412,5;14,5;')
    expect(lines('lots')[1]).toBe('L-9;Blond;Fles 33 cl;0,33;;;14,2;6,5;1000;7')
  })
})
