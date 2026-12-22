import { INTL_LOCALES, type Locale } from '@/shared/i18n'

// Numbers as people type them, to the whole numbers that are stored (grams,
// millilitres, hundredths of a degree), without ever passing through a float.
// Null: not a number, or one that can be read two ways ("1.250" is 1250 to a
// Belgian and 1,25 to a calculator).
export function parseScaled(typed: string, decimals: number): number | null {
  const text = typed.replace(/[\s\u00a0\u202f]/g, '')
  if (/^\d{1,3}(\.\d{3})+$/.test(text) && decimals > 0) return null
  const parts = text.match(/^(\d{1,9})(?:[.,](\d*))?$/)
  if (!parts) return null
  const fraction = (parts[2] ?? '').replace(/0+$/, '')
  if (fraction.length > decimals) return null
  return Number(parts[1] + fraction.padEnd(decimals, '0'))
}

export function formatScaled(value: number, decimals: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALES[locale], { maximumFractionDigits: decimals }).format(value / 10 ** decimals)
}
// As typed into a field: a comma, no thousands.
export const toField = (value: number | null, decimals: number) => (value === null ? '' : String(value / 10 ** decimals).replace('.', ','))

export type Unit = 'g' | 'piece'
export function formatQuantity(value: number, unit: Unit, locale: Locale): string {
  if (unit === 'piece') return formatScaled(value, 0, locale)
  return Math.abs(value) < 1000 ? `${formatScaled(value, 0, locale)} g` : `${formatScaled(value, 3, locale)} kg`
}
// Litres, or hectolitres once there are many.
export function formatVolume(ml: number, locale: Locale): string {
  return ml < 100_000 ? `${formatScaled(ml, 3, locale)} l` : `${formatScaled(Math.round(ml / 1000), 2, locale)} hl`
}

// The brewery's calendar, whatever the browser's time zone.
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' }).format(new Date())
export const formatDay = (day: string, locale: Locale) => new Intl.DateTimeFormat(INTL_LOCALES[locale], { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
export const formatMoment = (at: string, locale: Locale) => new Intl.DateTimeFormat(INTL_LOCALES[locale], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Brussels' }).format(new Date(at))
export const daysUntil = (day: string) => Math.round((Date.parse(day) - Date.parse(today())) / 86_400_000)

// <input type="datetime-local"> and back.
export function toLocalInput(at: string | null): string {
  if (!at) return ''
  const d = new Date(at)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null)
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
export const formatMoney = (cents: number, locale: Locale) => new Intl.NumberFormat(INTL_LOCALES[locale], { style: 'currency', currency: 'EUR' }).format(cents / 100)
// "today", "in 3 days", "2 days ago", in the browser's own words for it.
export const formatRelative = (day: string, locale: Locale) => new Intl.RelativeTimeFormat(INTL_LOCALES[locale], { numeric: 'auto' }).format(daysUntil(day), 'day')
