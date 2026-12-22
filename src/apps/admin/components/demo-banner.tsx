import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { ADMIN_MESSAGES } from '../messages'

// In the public demo: that it is one, until when, and where to go from here.
export function DemoBanner() {
  const m = useMessages(ADMIN_MESSAGES)
  const { locale } = useLocale()
  const { currentOrg, installUrl } = useOrg()
  if (!currentOrg?.demoExpiresAt) return null
  const until = new Intl.DateTimeFormat(`${locale}-BE`, { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(currentOrg.demoExpiresAt))
  return (
    <p role="status" data-testid="demo-banner" className="mb-4 rounded-lg border border-amber-600/40 bg-amber-500/10 px-3 py-2 text-sm print:hidden">
      {m.demo(until)}{' '}
      {installUrl && (
        <a href={`${installUrl}/install`} className="font-medium underline underline-offset-4">
          {m.demoInstall}
        </a>
      )}
    </p>
  )
}
