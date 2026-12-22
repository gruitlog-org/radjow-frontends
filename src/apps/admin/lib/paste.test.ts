import { describe, expect, it } from 'vitest'
import { pastedMaterials, pastedPartners } from './paste'

describe('pasted from a spreadsheet', () => {
  it('materials: a name and a kind, in any language', () => {
    expect(pastedMaterials('Pilsmout\tMout\r\nSaaz\thop\r\n\r\nKroonkurk\tVerpakking\nIets\n')).toEqual({
      rows: [
        { name: 'Pilsmout', kind: 'malt', unit: 'g' },
        { name: 'Saaz', kind: 'hop', unit: 'g' },
        { name: 'Kroonkurk', kind: 'packaging', unit: 'piece' },
        { name: 'Iets', kind: 'other', unit: 'g' },
      ],
      wrong: [],
    })
  })
  it('says which lines it can’t read', () => {
    expect(pastedMaterials('Saaz;Houblon\nX;Goud\n;Mout').wrong).toEqual([2, 3])
  })
  it('partners: name, address, contact', () => {
    expect(pastedPartners('De Hoek\tMarkt 1\t0470', 'isCustomer').rows).toEqual([{ name: 'De Hoek', address: 'Markt 1', contact: '0470', isCustomer: true }])
  })
})
