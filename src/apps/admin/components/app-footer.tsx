import { useMessages } from '@/shared/i18n'
import { useVersionInfo, versionLabel } from '@/shared/version-info'
import { ADMIN_MESSAGES } from '../messages'

export function AppFooter() {
  const m = useMessages(ADMIN_MESSAGES)
  const info = useVersionInfo()
  return (
    <footer className="flex print:hidden items-center justify-center gap-2 border-t px-6 py-3 text-xs text-muted-foreground">
      <span>{versionLabel(info)}</span>
      <span aria-hidden="true">·</span>
      <a href={info.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
        {m.source}
      </a>
    </footer>
  )
}
