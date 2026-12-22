import type { Amount } from './fields'
import type { MaterialKind } from './api'
import { parseScaled, type Unit } from './numbers'

// What a form field holds, as the number to send; `field` names it in the error.
export class NotANumber extends Error {
  readonly field: string
  constructor(field: string) {
    super(field)
    this.field = field
  }
}
export function readNumber(field: string, text: string, decimals: number): number {
  const value = parseScaled(text, decimals)
  if (value === null) throw new NotANumber(field)
  return value
}
export const readOptional = (field: string, text: string, decimals: number) => (text.trim() ? readNumber(field, text, decimals) : null)
export const readAmount = (field: string, amount: Amount, unit: Unit) => readNumber(field, amount.text, unit === 'g' && amount.scale === 'kg' ? 3 : 0)

// Malt and sugar come in kilos; the rest is weighed in grams.
export const emptyAmount = (kind?: MaterialKind): Amount => ({ text: '', scale: kind && ['hop', 'yeast', 'additive'].includes(kind) ? 'g' : 'kg' })
