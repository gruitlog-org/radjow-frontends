import { useMessages } from '@/shared/i18n'
import { LanguagePicker } from '@/shared/i18n/language-picker'
import { ThemePicker } from '@/shared/theme-picker'
import { ADMIN_MESSAGES } from '../../messages'

export default function PreferencesPage() {
  const m = useMessages(ADMIN_MESSAGES)
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted-foreground">{m.preferences.subtitle}</p>
      <div className="grid gap-2">
        <p className="text-sm font-medium">{m.preferences.language}</p>
        <LanguagePicker />
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">{m.preferences.theme}</p>
        <ThemePicker withLabels />
      </div>
    </div>
  )
}
