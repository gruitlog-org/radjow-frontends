import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getOrganization } from '@/shared/api'
import { useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { useAsync } from '@/shared/use-async'
import { PageTitle } from '../../components/page-title'
import { REPORT_MESSAGES } from './messages'

// A report's page: back to all of them, and print. On paper only what is in
// `children`, under the brewery's own details.
export function ReportFrame({ title, printable = true, children }: { title: string; printable?: boolean; children: ReactNode }) {
  const m = useMessages(REPORT_MESSAGES)
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start print:hidden">
        <Link to="/reports">
          <ArrowLeft />
          {m.back}
        </Link>
      </Button>
      <PageTitle title={title}>
        {printable && (
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            {m.print}
          </Button>
        )}
      </PageTitle>
      {children}
    </div>
  )
}

export function BreweryHead() {
  const m = useMessages(REPORT_MESSAGES)
  const id = useOrg().currentOrg!.id
  const { data } = useAsync(() => getOrganization(id), [id])
  if (!data) return null
  return (
    <p className="hidden text-sm print:block">
      <strong>{data.name}</strong>
      {data.address && `, ${data.address}`}
      <br />
      {m.declarations.warehousekeeper} {data.warehousekeeperNo ?? '...'} · {m.declarations.warehouse} {data.warehouseNo ?? '...'}
    </p>
  )
}
