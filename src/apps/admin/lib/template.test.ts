import { describe, expect, it } from 'vitest'
import { TEMPLATE_TEXTS } from './template-texts'
import { makeTemplate, readTemplate, SHEETS, type Present } from './template'
import { readXlsx, writeXlsx, type CellValue, type WriteColumn } from './xlsx'

const NONE: Present = { partners: [], materials: [], formats: [], vessels: [], beers: [], lots: [], beerLots: [] }
const HAVE: Present = {
  partners: [{ id: 'p', name: 'Mouterij "Het Graan" & Zn', isSupplier: true, isCustomer: false, address: null, contact: '0470', exciseNo: null, archived: false }],
  materials: [{ id: 'm', name: 'Pilsmout', kind: 'malt', unit: 'g', archived: false }, { id: 'k', name: 'Kroonkurk', kind: 'packaging', unit: 'piece', archived: false }],
  formats: [{ id: 'f', name: 'Fles 33 cl', unitMl: 330, levy: 'single_use', archived: false }],
  vessels: [{ id: 'v', number: '01', kind: 'fermenter', capacityMl: 1_000_000, room: null, archived: false }],
  beers: [{ id: 'b', name: 'Blond', archived: false, recipe: { id: 'r', version: 1, targetPlatoC: 1450, wortYieldBp: null, lines: [{ materialId: 'm', gPerHl: 22000 }] } }],
  lots: [{ id: 'l', materialId: 'm', material: 'Pilsmout', kind: 'malt', unit: 'g', supplier: 'Mouterij "Het Graan" & Zn', supplierLot: 'L1', bestBefore: null, receivedOn: '2026-12-01', quantity: 0 }],
  beerLots: [{ id: 'x', lotNo: 'B1', beerId: 'b', beer: 'Blond', format: 'Fles 33 cl', unitMl: 330, levy: 'single_use', platoC: 1400, abvC: 600, packagedOn: '2026-01-01', bestBefore: null, suspended: 0, paid: 0 }],
}
// A template someone typed these rows in.
function filled(rows: Partial<Record<(typeof SHEETS)[number], CellValue[][]>>, locale: 'nl' | 'fr' | 'en' = 'nl') {
  const t = TEMPLATE_TEXTS[locale]
  return writeXlsx(SHEETS.map((s) => ({ name: t.sheets[s], columns: Object.values(t.headers[s]).map((header): WriteColumn => ({ header, width: 10, look: 'text' })), rows: rows[s] ?? [] })))
}
const read = async (rows: Parameters<typeof filled>[0], present = NONE, stock = true) => (await readTemplate(filled(rows), present, 'nl', stock))!
const told = async (...a: Parameters<typeof read>) => (await read(...a)).problems.map((p) => `${p.sheet} ${p.row}: ${p.text}`)

describe('the template', () => {
  it('comes back as it went out: everything there already, in every language', async () => {
    for (const locale of ['nl', 'fr', 'en'] as const) {
      const back = await readTemplate(makeTemplate(HAVE, locale, true), HAVE, 'nl', true)
      expect(back!.problems).toEqual([])
      expect(back!.found).toEqual([
        { sheet: 'partners', fresh: 0, there: 1 },
        { sheet: 'materials', fresh: 0, there: 2 },
        { sheet: 'formats', fresh: 0, there: 1 },
        { sheet: 'vessels', fresh: 0, there: 1 },
        { sheet: 'recipes', fresh: 0, there: 1 },
      ])
      const into = await readTemplate(makeTemplate(HAVE, locale, true), NONE, 'nl', true)
      expect(into!.body).toMatchObject({
        partners: [{ name: 'Mouterij "Het Graan" & Zn', isSupplier: true, isCustomer: false, address: null, contact: '0470' }],
        materials: [{ name: 'Pilsmout', kind: 'malt', unit: 'g' }, { name: 'Kroonkurk', kind: 'packaging', unit: 'piece' }],
        formats: [{ name: 'Fles 33 cl', unitMl: 330, levy: 'single_use' }],
        vessels: [{ number: '01', kind: 'fermenter', capacityMl: 1_000_000 }],
        recipes: [{ name: 'Blond', targetPlatoC: 1450, lines: [{ material: 'Pilsmout', gPerHl: 22000 }] }],
      })
    }
  })

  it('an empty one has nothing in it, and a real register gets no stock sheet', async () => {
    expect(await readTemplate(makeTemplate(NONE, 'nl', true), NONE, 'nl', true)).toMatchObject({ problems: [], found: [] })
    expect((await readXlsx(makeTemplate(NONE, 'nl', false))).sheets.map((s) => s.name)).toEqual(['Uitleg', 'Leveranciers en klanten', 'Grondstoffen', 'Verpakkingen', 'Vaten', 'Recepten'])
  })

  it('no template', async () => {
    expect(await readTemplate(new TextEncoder().encode('name;kind'), NONE, 'nl', true)).toBeNull()
    expect(await readTemplate(writeXlsx([{ name: 'Blad1', columns: [], rows: [] }]), NONE, 'nl', true)).toBeNull()
  })
})

describe('filled in by hand', () => {
  it('numbers, dates and words however they are typed', async () => {
    const f = await read(
      {
        partners: [['Dingemans', 'X', null], ['Café', 'nee', 'Ja']],
        formats: [['Fust', 20, 'herbruikbaar (erkend)'], ['Fles', 0.33000000000000002, 'Usage unique'], ['Fles 75', '0,75', 'EENMALIG']],
        recipes: [['Tripel', '17,5', 'pilsmout', 30000], [null, null, 'Saaz', 150], ['Blond', 12.5, 'Pilsmout', 20000]],
        materials: [['Pilsmout', 'mout'], ['Saaz', 'Houblon'], ['Doos', 'Verpakking']],
        stock: [['Pilsmout', 'Dingemans', 20261, 1.25, 'kg', '31/10/2027'], ['Saaz', 'dingemans', 'Onbekend', 500, 'g', 46691], ['Doos', 'Dingemans', 'D1', 40, 'stuks', '2028-2-1']],
      }
    )
    expect(f.problems).toEqual([])
    expect(f.body).toMatchObject({
      partners: [{ isSupplier: true, isCustomer: false }, { isSupplier: false, isCustomer: true }],
      formats: [{ unitMl: 20000, levy: 'reusable' }, { unitMl: 330, levy: 'single_use' }, { unitMl: 750, levy: 'single_use' }],
      recipes: [{ name: 'Tripel', targetPlatoC: 1750, lines: [{ gPerHl: 30000 }, { material: 'Saaz', gPerHl: 150 }] }, { name: 'Blond', targetPlatoC: 1250 }],
      stock: [
        { supplierLot: '20261', quantity: 1250, bestBefore: '2027-10-31' },
        { supplierLot: null, lotUnknown: true, quantity: 500, bestBefore: '2027-10-31' },
        { supplierLot: 'D1', quantity: 40, bestBefore: '2028-02-01' },
      ],
      note: 'Beginvoorraad',
    })
  })

  it('says what is wrong, and on which row', async () => {
    expect(await told({ materials: [['Mout', 'Goud'], [null, 'Hop'], ['Hop', 'Hop'], ['hop', 'Hop']] })).toEqual(['materials 2: Soort: kies Mout, Hop, Gist, Suiker, Toevoeging, Hulpstof, Verpakking, Andere', 'materials 3: Naam ontbreekt', 'materials 5: hop staat er twee keer in'])
    expect(await told({ formats: [['A', '1.250', 'Eenmalig'], ['B', 0, 'Eenmalig'], ['C', 'veel', null]] })).toHaveLength(4)
    expect(await told({ recipes: [[null, null, 'Pilsmout', 1], ['X', null, 'Goud', 1], [null, 12, 'Kroonkurk', 1], [null, null, 'Pilsmout', 1.5]] }, HAVE)).toEqual([
      'recipes 2: Bier ontbreekt',
      'recipes 3: Goud staat niet bij de grondstoffen',
      'recipes 3: Graden Plato ontbreekt',
      'recipes 4: Kroonkurk telt in stuks en kan niet in een recept',
      'recipes 5: Gram per hl bier is geen geldig getal',
    ])
    expect(
      await told({ stock: [['Pilsmout', 'Niemand', null, 1, 'kg'], ['Pilsmout', 'Niemand', 'L', 1, 'stuks'], ['Kroonkurk', 'Niemand', 'L', 1.5, 'stuks', '31/2/2027']] }, HAVE)
    ).toEqual([
      'stock 2: Lotnummer ontbreekt. Ken je het niet, vul dan "onbekend" in',
      'stock 3: Niemand staat niet bij de leveranciers en klanten',
      'stock 3: Pilsmout telt in kg of g',
      'stock 4: Houdbaar tot is geen datum, bijvoorbeeld 31/10/2027',
    ])
  })

  it('stock that is there already is not added again; a real register gets none', async () => {
    const stock = [['Pilsmout', 'Mouterij "Het Graan" & Zn', 'L1', 5, 'kg'], ['Pilsmout', 'Mouterij "Het Graan" & Zn', 'L2', 5, 'kg']]
    expect((await read({ stock }, HAVE)).found).toEqual([{ sheet: 'stock', fresh: 1, there: 1 }])
    expect((await read({ stock }, HAVE, false)).body.stock).toEqual([])
  })

  it('beer that is there, also without a recipe', async () => {
    const f = await read(
      {
        recipes: [['Oud Bruin'], ['Tripel', 17, 'Pilsmout', 30000]],
        beerStock: [['oud bruin', 'Fles 33 cl', 'OB1', 480, null, 13, '6,5', '5/1/2026'], ['Blond', 'Fles 33 cl', 'B1', null, 24, 14, 6, '1/1/2026', '1/1/2028']],
      },
      HAVE
    )
    expect(f.problems).toEqual([])
    expect(f.found).toEqual([{ sheet: 'recipes', fresh: 2, there: 0 }, { sheet: 'beerStock', fresh: 1, there: 1 }])
    expect(f.body.recipes).toEqual([{ name: 'Oud Bruin' }, { name: 'Tripel', targetPlatoC: 1700, lines: [{ material: 'Pilsmout', gPerHl: 30000 }] }])
    expect((f.body.beerStock as unknown[])[0]).toEqual({ beer: 'oud bruin', format: 'Fles 33 cl', lotNo: 'OB1', suspended: 480, paid: 0, platoC: 1300, abvC: 650, packagedOn: '2026-01-05', bestBefore: null })
    expect(await told({ beerStock: [['Niets', 'Kan', 'X', null, 0, 14, 6, '1/1/2099']] }, HAVE)).toEqual([
      'beerStock 2: Niets staat niet bij de recepten. Heeft het geen recept, zet daar dan enkel de naam',
      'beerStock 2: Kan staat niet bij de verpakkingen',
      'beerStock 2: Vul een aantal in, onder schorsing of accijns betaald',
      'beerStock 2: Afgevuld op ligt in de toekomst',
    ])
  })

  it('more than fits', async () => {
    expect(await told({ partners: Array.from({ length: 501 }, (_, i) => [`P${i}`]) })).toEqual(['partners null: Er staan meer dan 500 rijen in'])
  })
})
