import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { useLocale, useMessages } from '@/shared/i18n'
import { ActionButton } from './action-dialog'
import { BrewDataForm, ConsumptionForm, ReadingForm } from './forms/brewing'
import { PackagingForm, ReverseForm } from './forms/finished'
import { REGISTER_MESSAGES } from './messages'
import { LoadError, Notice, useNotice } from './notice'
import { formatDay, formatMoment, formatQuantity, formatScaled, formatVolume } from './numbers'
import { useLoaded, useRegister } from './use-register'
import { PURPOSES, VesselsForm } from './vessels'

// One brew, the same on the phone and in the console.
export function BrewView({ brewId, lotLink }: { brewId: string; lotLink?: (id: string, lotNo: string) => ReactNode }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { mayRecord } = useRegister()
  const { data: brew, error, reload } = useLoaded((api) => api.brew(brewId), [brewId])
  const [notice, setNotice] = useNotice()
  const done = (text: string) => {
    setNotice(text)
    reload()
  }
  if (!brew) return <LoadError error={error} />
  const active = mayRecord && brew.status !== 'cancelled'
  const facts: [string, string | null][] = [
    [m.mashAt, formatMoment(brew.mashAt, locale)],
    [m.wortAt, brew.wortAt && formatMoment(brew.wortAt, locale)],
    [m.endAt, brew.endAt && formatMoment(brew.endAt, locale)],
    [m.wortVolume, brew.wortMl === null ? null : formatScaled(brew.wortMl, 3, locale)],
    [m.wortPlato, brew.wortPlatoC === null ? null : formatScaled(brew.wortPlatoC, 2, locale)],
    ...PURPOSES.map(({ key }): [string, string | null] => [`${m.vessels}, ${m.purposes[key].toLowerCase()}`, brew.vessels.filter((v) => v.purpose === key).map((v) => v.number).join(', ') || null]),
    [m.remarks, brew.remarks],
  ]
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {m.brewNo(brew.number)} · {brew.beer}
        </h1>
        <Badge variant={brew.status === 'cancelled' ? 'destructive' : 'secondary'}>{m.statuses[brew.status]}</Badge>
      </div>
      <Notice text={notice} />
      {mayRecord && (
        <div className="flex flex-wrap gap-2">
          {active && (
            <>
              <ActionButton label={m.use} onDone={done}>
                {(close) => <ConsumptionForm brewId={brew.id} onDone={close} />}
              </ActionButton>
              <ActionButton label={m.addReading} variant="outline" onDone={done}>
                {(close) => <ReadingForm brewId={brew.id} onDone={close} />}
              </ActionButton>
              <ActionButton label={m.package} variant="outline" onDone={done}>
                {(close) => <PackagingForm brewId={brew.id} onDone={close} />}
              </ActionButton>
            </>
          )}
          <ActionButton label={m.brewData} variant="outline" onDone={done}>
            {(close) => <BrewDataForm brew={brew} onDone={close} />}
          </ActionButton>
          <ActionButton label={m.vessels} variant="outline" onDone={done}>
            {(close) => <VesselsForm brew={brew} onDone={close} />}
          </ActionButton>
        </div>
      )}

      <Section title={m.brewData}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          {facts
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
      </Section>

      <Section title={`${m.recipe} (v${brew.recipeVersion}, ${formatScaled(brew.targetPlatoC, 2, locale)} °P)`}>
        <ul className="divide-y text-sm">
          {brew.recipe.map((line) => {
            const used = brew.used.filter((u) => u.materialId === line.materialId).reduce((sum, u) => sum + u.quantity, 0)
            return (
              <li key={line.materialId} className="flex items-center gap-3 py-2">
                <span className="flex-1">
                  {line.material}
                  <span className="block text-muted-foreground">
                    {m.perHl(formatQuantity(line.gPerHl, 'g', locale))} · {used ? `${m.used.toLowerCase()}: ${formatQuantity(used, 'g', locale)}` : m.nothingUsed.toLowerCase()}
                  </span>
                </span>
                {active && (
                  <ActionButton label={m.use} variant="outline" onDone={done}>
                    {(close) => <ConsumptionForm brewId={brew.id} materialId={line.materialId} onDone={close} />}
                  </ActionButton>
                )}
              </li>
            )
          })}
        </ul>
      </Section>

      {brew.used.length > 0 && (
        <Section title={m.used}>
          <ul className="divide-y text-sm">
            {brew.used.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-3 py-2">
                <span className="flex-1">
                  {u.material}
                  <span className="block text-muted-foreground">
                    {u.supplier} · {u.supplierLot ?? m.unknown} · {formatDay(u.on, locale)}
                  </span>
                </span>
                <span className="font-mono">{formatQuantity(u.quantity, u.unit, locale)}</span>
                {mayRecord && (
                  <ActionButton label={m.reverse} variant="outline" onDone={done}>
                    {(close) => <ReverseForm movement={{ id: u.id, kind: 'consumption', on: u.on }} onDone={close} />}
                  </ActionButton>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {brew.readings.length > 0 && (
        <Section title={m.reading}>
          <ul className="divide-y text-sm">
            {brew.readings.map((r) => (
              <li key={r.id} className="flex flex-wrap gap-x-3 py-2">
                <span className="text-muted-foreground">{formatMoment(r.takenAt, locale)}</span>
                <span>
                  {m.readings[r.kind]}
                  {r.value !== null && <strong className="ml-2 font-mono">{formatScaled(r.value, r.kind === 'volume' ? 3 : 2, locale)}</strong>}
                </span>
                {r.note && <span className="basis-full">{r.note}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {brew.lots.length > 0 && (
        <Section title={m.packagedLots}>
          <ul className="divide-y text-sm">
            {brew.lots.map((l) => (
              <li key={l.id} className="py-2">
                {lotLink ? lotLink(l.id, l.lotNo) : l.lotNo}
                {l.beer !== brew.beer && ` · ${l.beer}`} · {l.format} · {formatDay(l.packagedOn, locale)} · {formatVolume(l.volumeMl, locale)}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-medium">{title}</h2>
      {children}
    </section>
  )
}
