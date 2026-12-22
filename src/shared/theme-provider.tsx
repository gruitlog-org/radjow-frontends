import { useLayoutEffect, useState, type ReactNode } from 'react'
import { applyTheme, storedTheme, storeTheme, ThemeContext, type Theme } from './theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => storedTheme())

  // Before the first paint, so a dark screen never flashes light.
  useLayoutEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    // Follow the OS preference live while "system" is selected.
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const listener = () => applyTheme('system')
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [theme])

  function setTheme(next: Theme) {
    storeTheme(next)
    setThemeState(next)
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}
