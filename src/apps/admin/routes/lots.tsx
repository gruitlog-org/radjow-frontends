import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Package } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionButton } from '@/register/action-dialog'
import { CheckField } from '@/register/fields'
import { OutgoingForm, PackagingForm } from '@/register/forms/finished'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { formatDay, formatScaled } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { Empty } from '../components/empty'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'
import { BestBefore } from './materials'

export default function LotsPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { mayRecord } = useRegister()
  const [all, setAll] = useState(false)
  const { data, error, reload } = useLoaded((api) => api.lots(all), [all])
  const [notice, setNotice] = useNotice()
  const done = (text: string) => {
    setNotice(text)
    reload()
  }
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.lots} subtitle={m.lotsSubtitle}>
        {mayRecord && (
          <>
            <ActionButton label={r.package} icon={<Package />} variant="outline" onDone={done}>
              {(close) => <PackagingForm onDone={close} />}
            </ActionButton>
            <ActionButton label={r.outgoing} onDone={done}>
              {(close) => <OutgoingForm onDone={close} />}
            </ActionButton>
          </>
        )}
      </PageTitle>
      <Notice text={notice} />
      <LoadError error={error} />
      <CheckField label={r.showEmpty} checked={all} onChange={setAll} />
      {data && !data.length && <Empty text={m.lotsEmpty} />}
      {data && data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{r.lotNo}</TableHead>
              <TableHead>{r.beer}</TableHead>
              <TableHead>{r.format}</TableHead>
              <TableHead>{r.movements.packaging}</TableHead>
              <TableHead>{r.bestBefore}</TableHead>
              <TableHead className="text-right">{r.duties.suspended}</TableHead>
              <TableHead className="text-right">{r.duties.paid}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  <Link to="/lots/$id" params={{ id: l.id }} className="font-medium underline underline-offset-4">
                    {l.lotNo}
                  </Link>
                </TableCell>
                <TableCell>{l.beer}</TableCell>
                <TableCell>{l.format}</TableCell>
                <TableCell>{formatDay(l.packagedOn, locale)}</TableCell>
                <TableCell>
                  <BestBefore day={l.bestBefore} />
                </TableCell>
                <TableCell className="text-right font-mono">{formatScaled(l.suspended, 0, locale)}</TableCell>
                <TableCell className="text-right font-mono">{formatScaled(l.paid, 0, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
