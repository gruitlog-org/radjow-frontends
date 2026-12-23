import { useMessages } from '@/shared/i18n'
import { LanguagePicker } from '@/shared/i18n/language-picker'
import { useOrg } from '@/shared/org-context'
import { MailSwitch } from '@/shared/mail-switch'
import { PushSwitch } from '@/shared/push-switch'
import { ThemePicker } from '@/shared/theme-picker'
import { ADMIN_MESSAGES } from '../../messages'

export default function PreferencesPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const org = useOrg().currentOrg!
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
      {org.role !== 'viewer' && <PushSwitch key={org.id} org={org.id} />}
      {org.role !== 'viewer' && !org.demoExpiresAt && !org.copyOf && <MailSwitch key={`mail-${org.id}`} org={org.id} />}
    </div>
  )
}
