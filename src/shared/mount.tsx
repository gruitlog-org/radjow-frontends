import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './globals.css'
import { LocaleProvider } from './i18n/locale-provider'
import { ThemeProvider } from './theme-provider'

// Every screen starts the same way: in this browser's language and theme.
export function mount(screen: ReactNode) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        <LocaleProvider>{screen}</LocaleProvider>
      </ThemeProvider>
    </StrictMode>
  )
}
