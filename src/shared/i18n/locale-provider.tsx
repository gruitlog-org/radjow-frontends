import { useEffect, useState, type ReactNode } from 'react'
import { LocaleContext, preferredLocale, storeLocale, type Locale } from '.'

// Starts in this browser's language and remembers what is picked.
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(preferredLocale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  function setLocale(next: Locale) {
    storeLocale(next)
    setLocaleState(next)
  }

  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>
}
