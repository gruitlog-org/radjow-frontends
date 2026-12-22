import { cn } from 'cn'
import { LANGUAGE_NAMES, LOCALES, useLocale, type Messages } from '.'

const GROUP_LABEL: Messages<string> = { nl: 'Taal', fr: 'Langue', en: 'Language' }

// NL · FR · EN
export function LanguagePicker({ className }: { className?: string }) {
  const { locale, setLocale } = useLocale()
  return (
    <div role="group" aria-label={GROUP_LABEL[locale]} className={cn('flex gap-1', className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-label={LANGUAGE_NAMES[l]}
          title={LANGUAGE_NAMES[l]}
          aria-pressed={l === locale}
          onClick={() => setLocale(l)}
          className={cn(
            'rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground uppercase transition-opacity',
            l === locale ? 'opacity-100' : 'opacity-50 hover:opacity-100'
          )}
        >
          {l}
        </button>
      ))}
    </div>
  )
}
