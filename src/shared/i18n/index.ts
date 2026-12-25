import { createContext, useContext } from 'react'

// Interface translations: Dutch (the source of truth), French, English.
//
// No i18n library and no string keys: a screen's messages are plain typed
// objects, one per locale (src/apps/<name>/messages.ts), fr and en
// typed as the nl one: a missing or misspelled
// message is a type error, not a raw key on screen. Interpolation and
// plurals are just functions, so each language words them its own way.
// Only the screen that imports a message set ships it.
export const LOCALES = ['nl', 'fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]
// Each language named in itself, whatever the current one.
export const LANGUAGE_NAMES: Record<Locale, string> = { nl: 'Nederlands', fr: 'Français', en: 'English' }
export const DEFAULT_LOCALE: Locale = 'nl'

export type Messages<T> = Record<Locale, T>

// For Intl date/number formatting — Belgian conventions in each language.
export const INTL_LOCALES: Record<Locale, string> = { nl: 'nl-BE', fr: 'fr-BE', en: 'en-BE' }

export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value)
}

// This browser's language, as last picked. A private window or blocked
// storage just means "not picked".
const STORAGE_KEY = 'gruitlog-locale'

export function storedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return isLocale(value) ? value : null
  } catch {
    return null
  }
}

export function storeLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // Not remembered — the screen still switches.
  }
}

// The browser's first preferred language we speak ("fr-BE" → fr), if any.
export function browserLocale(): Locale | null {
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const base = tag?.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return null
}

// A screen starts in the picked language, else the browser's, else Dutch.
export function preferredLocale(): Locale {
  return storedLocale() ?? browserLocale() ?? DEFAULT_LOCALE
}

// The language the screen is showing right now (LocaleProvider keeps
// <html lang> in sync) — for code outside React, e.g. an API client
// wording an error. Dutch before a provider has run.
export function currentLocale(): Locale {
  const lang = typeof document === 'undefined' ? null : document.documentElement.lang
  return isLocale(lang) ? lang : DEFAULT_LOCALE
}

// Provided by LocaleProvider (./locale-provider.tsx) at a screen's root.
export const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void }>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
})

export function useLocale() {
  return useContext(LocaleContext)
}

export function useMessages<T>(messages: Messages<T>): T {
  return messages[useLocale().locale]
}
