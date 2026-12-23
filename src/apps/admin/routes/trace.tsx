import { useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { Printer, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { FoundLot, TracedLot, TracedMaterial } from '@/register/api'
import { Section } from '@/register/brew-view'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError } from '@/register/notice'
import { formatDay, formatQuantity, formatScaled, formatVolume, today } from '@/register/numbers'
import { useLoaded } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { Empty } from '../components/empty'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'

// One box for any lot number: a supplier's on a bag, or ours on a label.
export default function TracePage() {
  const m = useMessages(ADMIN_MESSAGES)
  const { side, id } = useParams({ strict: false })
  const [typed, setTyped] = useState('')
  const [query, setQuery] = useState('')
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.trace} subtitle={m.trace.subtitle}>
        {id && (
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            {m.trace.print}
          </Button>
        )}
      </PageTitle>
      {id ? (
        <>
          <Button asChild variant="ghost" className="self-start print:hidden">
            <Link to="/trace">{m.trace.again}</Link>
          </Button>
          {side === 'material' ? <MaterialTrace id={id} /> : <FinishedTrace id={id} />}
        </>
      ) : (
        <>
          <form
            role="search"
            className="flex max-w-xl gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              setQuery(typed.trim())
            }}
          >
            <Input type="search" aria-label={m.trace.box} placeholder={m.trace.box} value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
            <Button type="submit">
              <Search />
              {m.trace.search}
            </Button>
          </form>
          {query && <Found query={query} />}
        </>
      )}
    </div>
  )
}

function Found({ query }: { query: string }) {
  const m = useMessages(ADMIN_MESSAGES)
  const { data, error } = useLoaded((api) => api.search(query), [query])
  if (!data) return <LoadError error={error} />
  if (!data.materialLots.length && !data.finishedLots.length) return <Empty text={m.trace.nothing(query)} />
  return (
    <>
      <FoundList title={m.nav.materials} side="material" lots={data.materialLots} />
      <FoundList title={m.nav.lots} side="finished" lots={data.finishedLots} />
    </>
  )
}
function FoundList({ title, side, lots }: { title: string; side: string; lots: FoundLot[] }) {
  const { locale } = useLocale()
  if (!lots.length) return null
  return (
    <Section title={title}>
      <ul className="divide-y">
        {lots.map((l) => (
          <li key={l.id} className="py-2">
            <Link to="/trace/$side/$id" params={{ side, id: l.id }} className="font-medium underline underline-offset-4">
              {l.lotNo}
            </Link>{' '}
            · {l.name} · {l.detail} · {formatDay(l.on, locale)}
          </li>
        ))}
      </ul>
    </Section>
  )
}

// On paper: whose list this is, and of when.
function PrintHead() {
  const { currentOrg } = useOrg()
  const { locale } = useLocale()
  return (
    <p className="hidden print:block">
      {currentOrg?.name}, {formatDay(today(), locale)}
    </p>
  )
}

function MaterialLine({ lot, quantity }: { lot: TracedMaterial; quantity?: number }) {
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  return (
    <>
      <strong>{lot.material}</strong> · {r.lotNo.toLowerCase()} <strong>{lot.supplierLot ?? r.unknown}</strong> · {lot.supplier}
      {lot.supplierContact && ` (${lot.supplierContact})`} · {formatDay(lot.receivedOn, locale)}
      {quantity !== undefined && <span className="font-mono"> · {formatQuantity(quantity, lot.unit, locale)}</span>}
    </>
  )
}

function MaterialTrace({ id }: { id: string }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { data, error } = useLoaded((api) => api.traceMaterial(id), [id])
  if (!data) return <LoadError error={error} />
  return (
    <>
      <PrintHead />
      <p className="text-lg">
        <MaterialLine lot={data.lot} />
      </p>
      <p>
        {m.trace.here}: <strong className="font-mono">{formatQuantity(data.lot.here, data.lot.unit, locale)}</strong>
      </p>
      <Section title={m.trace.wentInto}>
        {data.brews.length ? (
          <ul className="divide-y">
            {data.brews.map((b) => (
              <li key={b.id} className="py-2">
                <Link to="/brews/$id" params={{ id: b.id }} className="underline underline-offset-4">
                  {r.brewNo(b.number)}
                </Link>{' '}
                · {b.beer} · {formatDay(b.mashAt.slice(0, 10), locale)} · <span className="font-mono">{formatQuantity(b.quantity, data.lot.unit, locale)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">{m.trace.noBrews}</p>
        )}
      </Section>
      <Section title={m.trace.recall}>
        {data.finishedLots.length ? data.finishedLots.map((l) => <RecallLot key={l.id} lot={l} />) : <p className="text-muted-foreground">{m.trace.noLots}</p>}
      </Section>
    </>
  )
}

function FinishedTrace({ id }: { id: string }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { data, error } = useLoaded((api) => api.traceFinished(id), [id])
  if (!data) return <LoadError error={error} />
  return (
    <>
      <PrintHead />
      <RecallLot lot={data.lot} />
      <Section title={m.trace.cameFrom}>
        <ul className="divide-y">
          {data.brews.map((b) => (
            <li key={b.id} className="py-2">
              <Link to="/brews/$id" params={{ id: b.id }} className="underline underline-offset-4">
                {r.brewNo(b.number)}
              </Link>{' '}
              · {b.beer} · {formatDay(b.mashAt.slice(0, 10), locale)} · {formatVolume(b.volumeMl, locale)}
            </li>
          ))}
          {data.materials.map((l) => (
            <li key={`${l.id}-${l.brewNo}`} className="py-2">
              <MaterialLine lot={l} quantity={l.quantity} /> · {l.brewNo === null ? r.addedAtPackaging.toLowerCase() : r.brewNo(l.brewNo).toLowerCase()}
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}

// One finished lot: what is still here, and who to call for the rest.
function RecallLot({ lot }: { lot: TracedLot }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const count = (n: number) => r.units_(formatScaled(n, 0, locale))
  return (
    <div className="mb-4 rounded-xl border p-4 break-inside-avoid">
      <p className="text-lg">
        <strong>{lot.lotNo}</strong> · {lot.beer} · {lot.format} · {formatDay(lot.packagedOn, locale)}
      </p>
      <p className="mb-2 text-sm text-muted-foreground">
        {r.movements.packaging}: {count(lot.packaged)} · {m.trace.here}: {count(lot.here)}
      </p>
      {lot.customers.length ? (
        <ul className="divide-y">
          {lot.customers.map((c, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-x-4 py-2">
              <span>
                <strong>{c.partner ?? r.counter}</strong>
                {(c.address || c.contact) && <span className="block text-sm">{[c.address, c.contact].filter(Boolean).join(' · ')}</span>}
              </span>
              <span className="text-right">
                {count(c.units)}
                <span className="block text-sm text-muted-foreground">
                  {formatDay(c.on, locale)}
                  {c.documentNo && ` · ${c.documentNo}`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{m.trace.noCustomers}</p>
      )}
    </div>
  )
}
