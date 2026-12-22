import { describe, expect, it } from 'vitest'
import { formatQuantity, formatVolume, fromLocalInput, parseScaled, toField, toLocalInput } from './numbers'

describe('numbers as typed', () => {
  it.each([
    ['12,5', 3, 12500],
    ['12.5', 3, 12500],
    ['0,33', 3, 330],
    ['25', 3, 25000],
    ['1 250', 3, 1250000],
    ['14,50', 2, 1450],
    ['8,', 2, 800],
    ['0', 0, 0],
  ])('%s with %i decimals', (typed, decimals, expected) => expect(parseScaled(typed, decimals)).toBe(expected))

  it('says no rather than guess', () => {
    for (const typed of ['', 'x', '-5', '1.250', '1,2345', '12,5,1', '1e5', '1234567890']) expect(parseScaled(typed, 3), typed).toBeNull()
  })

  it('what is shown in a field reads back the same', () => {
    for (const value of [0, 1, 330, 12500, 1234567]) expect(parseScaled(toField(value, 3), 3)).toBe(value)
  })
})

describe('numbers as shown', () => {
  it('grams, kilos, pieces, volumes', () => {
    expect(formatQuantity(250, 'g', 'nl')).toBe('250 g')
    expect(formatQuantity(12500, 'g', 'nl')).toBe('12,5 kg')
    expect(formatQuantity(1500, 'piece', 'nl')).toBe('1.500')
    expect(formatVolume(330, 'nl')).toBe('0,33 l')
    expect(formatVolume(1_250_000, 'nl')).toBe('12,5 hl')
  })
  it('a time goes to its field and back', () => {
    const at = '2026-12-22T08:30:00.000Z'
    expect(fromLocalInput(toLocalInput(at))).toBe(at)
  })
})
