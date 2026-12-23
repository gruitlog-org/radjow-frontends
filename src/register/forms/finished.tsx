import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLocale, useMessages } from '@/shared/i18n'
import type { Beer, Brew, Duty, FinishedLot, Format, MaterialLot, Movement } from '../api'
import { AmountField, NumberField, RecordForm, SelectField, TextField, type Amount } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { formatDay, formatScaled, today, type Unit } from '../numbers'
import { emptyAmount, readAmount, readNumber } from '../read'
import { useLoaded, useRegister } from '../use-register'
import { PartnerField } from './partner-field'
import { QuickAdd } from './quick-add'
import { readUsedLines, UsedLines, type UsedLine } from './used-lines'

type Done = (notice: string) => void

export function PackagingForm({ brewId, onDone }: { brewId?: string; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { data } = useLoaded(async (a) => {
    const [brews, formats, lots, packaged, beers] = await Promise.all([a.brews(), a.list('formats'), a.materialLots(), a.lots(true), a.beers()])
    return { brews: brews.filter((b) => b.status !== 'cancelled'), formats: formats.filter((f) => !f.archived), lots, packaged, beers }
  })
  if (!data) return null
  if (!data.brews.length) return <p>{m.noBrews}</p>
  if (!data.formats.length) return <p>{m.noFormats}</p>
  return <PackagingFields {...data} brewId={brewId} onDone={onDone} />
}

// "2026-041", and A, B, … for the next ones of the same brew.
export function proposeLotNo(brew: Brew | undefined, taken: string[]): string {
  if (!brew) return ''
  const base = `${brew.mashAt.slice(0, 4)}-${String(brew.number).padStart(3, '0')}`
  return [base, ...[...'BCDEFGHIJKLMNOPQRSTUVWXYZ'].map((x) => `${base}-${x}`)].find((no) => !taken.includes(no)) ?? base
}

function PackagingFields({ brews, formats, lots, packaged, beers, brewId, onDone }: { brews: Brew[]; formats: Format[]; lots: MaterialLot[]; packaged: FinishedLot[]; beers: Beer[]; brewId?: string; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const taken = packaged.map((l) => l.lotNo)
  const [from, setFrom] = useState<{ brewId: string; volume: string }[]>([{ brewId: brewId ?? '', volume: '' }])
  const [lotNo, setLotNo] = useState(() => proposeLotNo(brews.find((b) => b.id === brewId), taken))
  const [form, setForm] = useState({ on: today(), formatId: formats.length === 1 ? formats[0].id : '', units: '', plato: '', abv: '', bestBefore: '' })
  const [used, setUsed] = useState<UsedLine[]>([])
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }))
  // The beer that was brewed, unless another is chosen; of a blend of
  // different beers, someone has to say.
  const brewed = [...new Set(from.flatMap((f) => brews.find((b) => b.id === f.brewId)?.beerId ?? []))]
  const [chosen, setChosen] = useState('')
  const beerId = chosen || (brewed.length === 1 ? brewed[0] : '')
  const [added, setAdded] = useState<{ id: string; name: string } | null>(null)
  const label = (b: Brew) => ({ value: b.id, label: `${b.number} · ${b.beer}` })

  return (
    <RecordForm
      submit={m.package}
      onDone={onDone}
      onSubmit={(requestId) =>
        api.packageLot({
          requestId,
          on: form.on,
          lotNo,
          formatId: form.formatId,
          units: readNumber(m.unitCount, form.units, 0),
          platoC: readNumber(m.platoFinished, form.plato, 2),
          abvC: readNumber(m.abv, form.abv, 2),
          bestBefore: form.bestBefore || null,
          beerId,
          brews: from.map((b) => ({ brewId: b.brewId, ...(from.length > 1 ? { volumeMl: readNumber(m.readings.volume, b.volume, 3) } : {}) })),
          lines: readUsedLines(m.quantity, used, lots),
        })
      }
    >
      {from.map((b, i) => (
        <div key={i} className="flex items-end gap-2">
          <SelectField
            className="flex-1"
            label={from.length > 1 ? `${m.brew} ${i + 1}` : m.brew}
            value={b.brewId}
            required
            onChange={(id) => {
              if (i === 0) setLotNo(proposeLotNo(brews.find((x) => x.id === id), taken))
              setChosen('')
              setFrom((all) => all.map((x, j) => (j === i ? { ...x, brewId: id } : x)))
            }}
            options={brews.map(label)}
          />
          {from.length > 1 && <NumberField className="w-32" label={m.readings.volume} value={b.volume} required onChange={(volume) => setFrom((all) => all.map((x, j) => (j === i ? { ...x, volume } : x)))} />}
          {i > 0 && (
            <Button type="button" variant="ghost" size="icon" aria-label={m.removeLine} title={m.removeLine} onClick={() => setFrom((all) => all.filter((_, j) => j !== i))}>
              <X />
            </Button>
          )}
        </div>
      ))}
      {brewed.length > 0 && brews.length > from.length && (
        <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setFrom((all) => [...all, { brewId: '', volume: '' }])}>
          <Plus />
          {m.brew}
        </Button>
      )}
      {brewed.length > 0 && <LabelledBeer value={beerId} beers={[...beers.filter((b) => !b.archived || brewed.includes(b.id)), ...(added ? [added] : [])]} onChange={setChosen} onAdded={setAdded} />}
      <div className="grid grid-cols-2 gap-3">
        <SelectField label={m.format} value={form.formatId} onChange={set('formatId')} required options={formats.map((f) => ({ value: f.id, label: f.name }))} />
        <NumberField label={m.unitCount} value={form.units} onChange={set('units')} required />
        <TextField label={m.lotNo} value={lotNo} onChange={setLotNo} required maxLength={60} />
        <TextField type="date" label={m.date} value={form.on} max={today()} onChange={set('on')} required />
        <NumberField label={m.platoFinished} value={form.plato} onChange={set('plato')} required />
        <NumberField label={m.abv} value={form.abv} onChange={set('abv')} required />
      </div>
      <p className="text-sm text-muted-foreground">{m.platoHint}</p>
      <TextField type="date" label={m.bestBefore} value={form.bestBefore} onChange={set('bestBefore')} optional />
      <h3 className="text-sm font-medium">{m.addedAtPackaging}</h3>
      <UsedLines lots={lots} lines={used} onChange={setUsed} />
    </RecordForm>
  )
}

// Barrel-aged, or blended: then it is another beer than was brewed.
function LabelledBeer({ value, beers, onChange, onAdded }: { value: string; beers: { id: string; name: string }[]; onChange: (id: string) => void; onAdded: (beer: { id: string; name: string }) => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [adding, setAdding] = useState(false)
  if (adding)
    return (
      <QuickAdd
        list="beers"
        label={m.newBeerName}
        onCancel={() => setAdding(false)}
        onAdded={async ({ id }) => {
          onAdded((await api.beers()).find((b) => b.id === id)!)
          onChange(id)
          setAdding(false)
        }}
      />
    )
  return (
    <div className="grid gap-1">
      <SelectField label={m.packagedAs} hint={m.packagedAsHint} value={value} onChange={onChange} required options={beers.map((b) => ({ value: b.id, label: b.name }))} />
      <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setAdding(true)}>
        <Plus />
        {m.newBeerName}
      </Button>
    </div>
  )
}

const WAYS = ['customer', 'stock', 'sale', 'shipment'] as const

export function OutgoingForm({ lotId: given, onDone }: { lotId?: string; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { api } = useRegister()
  const { data: lots } = useLoaded((a) => a.lots())
  const [lotId, setLotId] = useState(given ?? '')
  const [way, setWay] = useState<(typeof WAYS)[number]>('customer')
  const [units, setUnits] = useState('')
  const [partnerId, setPartnerId] = useState('')
  const [documentNo, setDocumentNo] = useState('')
  const [on, setOn] = useState(today)
  if (!lots) return null
  if (!lots.length) return <p>{m.noStock}</p>
  const lot = lots.find((l) => l.id === lotId)
  const available = lot && (way === 'sale' ? lot.paid : lot.suspended)
  return (
    <RecordForm submit={m.save} onDone={onDone} onSubmit={(requestId) => api.outgoing(lotId, { requestId, on, way, units: readNumber(m.unitCount, units, 0), partnerId: way === 'stock' ? null : partnerId || null, documentNo: documentNo || null })}>
      <SelectField label={m.lotNo} value={lotId} onChange={setLotId} required options={lots.map((l) => ({ value: l.id, label: `${l.beer} · ${l.lotNo} · ${l.format}` }))} />
      <SelectField label={m.way} value={way} onChange={(w) => setWay(w as typeof way)} hint={m.wayHints[way]} options={WAYS.map((w) => ({ value: w, label: m.ways[w] }))} />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={m.unitCount} value={units} onChange={setUnits} required hint={available === undefined ? undefined : `${m.duties[way === 'sale' ? 'paid' : 'suspended']}: ${formatScaled(available, 0, locale)}`} />
        <TextField type="date" label={m.date} value={on} max={today()} onChange={setOn} required />
      </div>
      {way !== 'stock' && <PartnerField as="customer" value={partnerId} onChange={setPartnerId} empty={way === 'shipment' ? undefined : m.counter} />}
      <TextField label={way === 'shipment' ? m.eadNo : m.documentNo} value={documentNo} onChange={setDocumentNo} optional={way !== 'shipment'} required={way === 'shipment'} />
    </RecordForm>
  )
}

const KINDS = ['count', 'loss', 'sample', 'destruction'] as const

export function AdjustForm({ side, lotId, unit, onDone }: { side: 'material' | 'finished'; lotId: string; unit: Unit; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [kind, setKind] = useState<(typeof KINDS)[number]>('count')
  const [amount, setAmount] = useState<Amount>(emptyAmount)
  const [duty, setDuty] = useState<Duty>('suspended')
  const [reason, setReason] = useState('')
  const [on, setOn] = useState(today)
  const label = kind === 'count' ? m.counted : m.quantity
  return (
    <RecordForm submit={m.save} onDone={onDone} onSubmit={(requestId) => api.adjust(side, lotId, { requestId, on, kind, quantity: readAmount(label, amount, unit), reason, ...(side === 'finished' ? { duty } : {}) })}>
      <SelectField label={m.way} value={kind} onChange={(k) => setKind(k as typeof kind)} options={KINDS.map((k) => ({ value: k, label: m.adjustKinds[k] }))} />
      {side === 'finished' && <SelectField label={m.whichStock} value={duty} onChange={(d) => setDuty(d as Duty)} hint={duty === 'suspended' ? m.adjustDutyHint : undefined} options={(['suspended', 'paid'] as const).map((d) => ({ value: d, label: m.duties[d] }))} />}
      <div className="grid grid-cols-2 gap-3">
        <AmountField label={label} value={amount} unit={unit} onChange={setAmount} />
        <TextField type="date" label={m.date} value={on} max={today()} onChange={setOn} required />
      </div>
      <TextField label={m.reason} value={reason} onChange={setReason} required />
    </RecordForm>
  )
}

export function ReverseForm({ movement, onDone }: { movement: Pick<Movement, 'id' | 'kind' | 'on'>; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { api } = useRegister()
  const [reason, setReason] = useState('')
  return (
    <RecordForm submit={m.reverse} onDone={onDone} onSubmit={(requestId) => api.reverse(movement.id, { requestId, reason })}>
      <p className="text-sm">
        {m.movements[movement.kind]}, {formatDay(movement.on, locale)}. {m.reverseText}
      </p>
      <TextField label={m.reason} value={reason} onChange={setReason} required />
    </RecordForm>
  )
}
