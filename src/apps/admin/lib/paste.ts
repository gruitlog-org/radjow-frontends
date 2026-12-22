import { MATERIAL_KINDS, type Material, type MaterialKind, type Partner } from '@/register/api'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LOCALES } from '@/shared/i18n'

// Cells copied in a spreadsheet arrive as tabs between columns; a CSV has
// semicolons. Empty lines don't count.
export const cells = (pasted: string): string[][] =>
  pasted
    .split(/\r?\n/)
    .map((line) => line.split(line.includes('\t') ? '\t' : ';').map((cell) => cell.trim()))
    .filter((row) => row.some(Boolean))

// The kind in any of our languages ("Mout", "malt", "MALT"); null: not one.
export function kindFrom(word: string): MaterialKind | null {
  const wanted = word.toLocaleLowerCase()
  return MATERIAL_KINDS.find((kind) => kind === wanted || LOCALES.some((l) => REGISTER_MESSAGES[l].materialKinds[kind].toLocaleLowerCase() === wanted)) ?? null
}

export interface Pasted<T> {
  rows: Partial<T>[]
  // Lines (from 1) that can't be read.
  wrong: number[]
}
function read<T>(pasted: string, row: (cells: string[]) => Partial<T> | null): Pasted<T> {
  const result: Pasted<T> = { rows: [], wrong: [] }
  cells(pasted).forEach((line, i) => {
    const one = row(line)
    if (one) result.rows.push(one)
    else result.wrong.push(i + 1)
  })
  return result
}

// Name, kind (none: other).
export const pastedMaterials = (pasted: string) =>
  read<Material>(pasted, ([name, word = '']) => {
    const kind = word ? kindFrom(word) : 'other'
    return name && kind ? { name, kind, unit: kind === 'packaging' ? 'piece' : 'g' } : null
  })
// Name, address, contact.
export const pastedPartners = (pasted: string, as: 'isSupplier' | 'isCustomer') => read<Partner>(pasted, ([name, address, contact]) => (name ? { name, address: address || null, contact: contact || null, [as]: true } : null))
