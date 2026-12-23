import { describe, expect, it } from 'vitest'
import type { Vessel } from './api'
import { offered } from './vessels'

const v = (id: string, kind: Vessel['kind'], archived = false): Vessel => ({ id, number: id, kind, capacityMl: 1, room: null, archived })

describe('the vessels to choose from', () => {
  it('those that usually do it, the odd one, and what was ticked before, archived or not', () => {
    const all = [v('G1', 'fermenter'), v('G2', 'fermenter', true), v('G3', 'fermenter', true), v('K', 'kettle'), v('X', 'other')]
    expect(offered(all, ['fermenter'], ['G3']).map((x) => x.id)).toEqual(['G1', 'G3', 'X'])
  })
})
