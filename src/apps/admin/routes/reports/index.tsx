import { Link } from '@tanstack/react-router'
import { BookOpen, ChevronRight, ClipboardPen, Euro, Package, Search, Wheat } from 'lucide-react'
import { useMessages } from '@/shared/i18n'
import { PageTitle } from '../../components/page-title'
import { ADMIN_MESSAGES } from '../../messages'
import { REPORT_MESSAGES } from './messages'

const REPORTS = [
  { key: 'returns', to: '/reports/returns', icon: Euro },
  { key: 'declarations', to: '/reports/declarations', icon: ClipboardPen },
  { key: 'materials', to: '/reports/registers/materials', icon: Wheat },
  { key: 'finished', to: '/reports/registers/finished', icon: Package },
  { key: 'baseList', to: '/reports/base-list', icon: BookOpen },
  { key: 'recall', to: '/trace', icon: Search },
] as const

export default function ReportsPage() {
  const m = useMessages(REPORT_MESSAGES)
  const a = useMessages(ADMIN_MESSAGES)
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={a.nav.reports} subtitle={m.subtitle} />
      <nav className="grid gap-3 lg:grid-cols-2">
        {REPORTS.map((r) => (
          <Link key={r.key} to={r.to as '/reports'} className="flex items-center gap-4 rounded-xl border p-4 hover:bg-accent">
            <r.icon className="size-6 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span className="flex-1">
              <span className="block font-medium">{m.cards[r.key].title}</span>
              <span className="text-sm text-muted-foreground">{m.cards[r.key].text}</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <p className="text-sm text-muted-foreground">{m.workRegister}</p>
    </div>
  )
}
