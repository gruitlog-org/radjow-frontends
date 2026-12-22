import { Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionButton } from '@/register/action-dialog'
import { PlanBrewForm } from '@/register/forms/brewing'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError } from '@/register/notice'
import { formatMoment, formatVolume } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { Empty } from '../components/empty'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'

export default function BrewsPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { mayRecord } = useRegister()
  const navigate = useNavigate()
  const { data, error } = useLoaded((api) => api.brews())
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.brews} subtitle={m.brewsSubtitle}>
        {mayRecord && (
          <ActionButton label={r.planBrew} icon={<Plus />} onDone={() => {}}>
            {() => <PlanBrewForm onDone={(_, id) => void navigate({ to: '/brews/$id', params: { id } })} />}
          </ActionButton>
        )}
      </PageTitle>
      <LoadError error={error} />
      {data && !data.length && <Empty text={r.noBrews} />}
      {data && data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{r.brew}</TableHead>
              <TableHead>{r.beer}</TableHead>
              <TableHead>{r.mashAt}</TableHead>
              <TableHead>{r.status}</TableHead>
              <TableHead className="text-right">{m.wort}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((b) => (
              <TableRow key={b.id} className={b.status === 'cancelled' ? 'text-muted-foreground' : ''}>
                <TableCell>
                  <Link to="/brews/$id" params={{ id: b.id }} className="font-medium underline underline-offset-4">
                    {b.number}
                  </Link>
                </TableCell>
                <TableCell>{b.beer}</TableCell>
                <TableCell>{formatMoment(b.mashAt, locale)}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{r.statuses[b.status]}</Badge>
                </TableCell>
                <TableCell className="text-right font-mono">{b.wortMl && formatVolume(b.wortMl, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
