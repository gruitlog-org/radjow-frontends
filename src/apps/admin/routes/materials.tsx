import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Truck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionButton } from '@/register/action-dialog'
import type { MaterialLot } from '@/register/api'
import { CheckField } from '@/register/fields'
import { DeliveryForm } from '@/register/forms/delivery'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { daysUntil, formatDay, formatQuantity } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { Empty } from '../components/empty'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'

// Raw materials in stock: per material the total, and its lots, oldest first.
export default function MaterialsPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { mayRecord } = useRegister()
  const [all, setAll] = useState(false)
  const { data, error, reload } = useLoaded((api) => api.materialLots(all), [all])
  const [notice, setNotice] = useNotice()
  const lotsOf = new Map<string, MaterialLot[]>()
  for (const lot of data ?? []) lotsOf.set(lot.materialId, [...(lotsOf.get(lot.materialId) ?? []), lot])
  const groups = [...lotsOf.values()].sort((a, b) => a[0].material.localeCompare(b[0].material, locale))
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.materials} subtitle={m.materialsSubtitle}>
        {mayRecord && (
          <ActionButton
            label={r.delivery}
            icon={<Truck />}
            onDone={(text) => {
              setNotice(text)
              reload()
            }}
          >
            {(done) => <DeliveryForm onDone={done} />}
          </ActionButton>
        )}
      </PageTitle>
      <Notice text={notice} />
      <LoadError error={error} />
      <CheckField label={r.showEmpty} checked={all} onChange={setAll} />
      {data && !data.length && <Empty text={m.materialsEmpty} />}
      {groups.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{r.lotNo}</TableHead>
              <TableHead>{r.supplier}</TableHead>
              <TableHead>{r.received}</TableHead>
              <TableHead>{r.bestBefore}</TableHead>
              <TableHead className="text-right">{r.inStock}</TableHead>
            </TableRow>
          </TableHeader>
          {groups.map((lots) => (
            <TableBody key={lots[0].materialId} className="border-t">
              <TableRow className="bg-muted/50 font-medium">
                <TableCell colSpan={4}>
                  {lots[0].material} <span className="font-normal text-muted-foreground">({r.materialKinds[lots[0].kind].toLowerCase()})</span>
                </TableCell>
                <TableCell className="text-right font-mono">{formatQuantity(lots.reduce((sum, l) => sum + l.quantity, 0), lots[0].unit, locale)}</TableCell>
              </TableRow>
              {lots.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>
                    <Link to="/materials/$id" params={{ id: l.id }} className="underline underline-offset-4">
                      {l.supplierLot ?? r.unknown}
                    </Link>
                  </TableCell>
                  <TableCell>{l.supplier}</TableCell>
                  <TableCell>{formatDay(l.receivedOn, locale)}</TableCell>
                  <TableCell>
                    <BestBefore day={l.bestBefore} />
                  </TableCell>
                  <TableCell className="text-right font-mono">{formatQuantity(l.quantity, l.unit, locale)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          ))}
        </Table>
      )}
    </div>
  )
}

export function BestBefore({ day }: { day: string | null }) {
  const m = useMessages(ADMIN_MESSAGES)
  const { locale } = useLocale()
  if (!day) return null
  const left = daysUntil(day)
  return (
    <>
      {formatDay(day, locale)} {left < 0 ? <Badge variant="destructive">{m.expired}</Badge> : left <= 60 && <Badge variant="secondary">{m.daysLeft(left)}</Badge>}
    </>
  )
}
