import { useState } from 'react'
import { useLocale, useMessages } from '@/shared/i18n'
import type { Brew, BrewStatus, ReadingKind } from '../api'
import { NumberField, RecordForm, SelectField, TextField } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { fromLocalInput, toField, today, toLocalInput } from '../numbers'
import { readNumber, readOptional } from '../read'
import { useLoaded, useRegister } from '../use-register'
import { newUsedLine, readUsedLines, UsedLines } from './used-lines'

type Done = (notice: string) => void

export function PlanBrewForm({ onDone }: { onDone: (notice: string, brewId: string) => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const { data: beers } = useLoaded((a) => a.beers())
  const [recipeId, setRecipeId] = useState('')
  const [mashAt, setMashAt] = useState(() => toLocalInput(new Date().toISOString()))
  const open = beers?.flatMap((b) => (b.archived || !b.recipe ? [] : [{ value: b.recipe.id, label: `${b.name} (v${b.recipe.version})` }]))
  if (open && !open.length) return <p>{m.noBeers}</p>
  return (
    <RecordForm
      submit={m.planBrew}
      onDone={() => {}}
      onSubmit={async () => onDone(m.recorded, (await api.planBrew({ recipeId, mashAt: fromLocalInput(mashAt)! })).id)}
    >
      <SelectField label={m.beer} value={recipeId} onChange={setRecipeId} required options={open ?? []} />
      <TextField type="datetime-local" label={m.mashAt} value={mashAt} onChange={setMashAt} required />
    </RecordForm>
  )
}

export function ConsumptionForm({ brewId, materialId, onDone }: { brewId: string; materialId?: string; onDone: Done }) {
  const { data: lots } = useLoaded((a) => a.materialLots())
  const m = useMessages(REGISTER_MESSAGES)
  if (!lots) return null
  if (!lots.length) return <p>{m.noStock}</p>
  return <ConsumptionLines brewId={brewId} lots={lots} first={lots.find((l) => l.materialId === materialId)} onDone={onDone} />
}
function ConsumptionLines({ brewId, lots, first, onDone }: { brewId: string; lots: Parameters<typeof UsedLines>[0]['lots']; first?: Parameters<typeof newUsedLine>[0]; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [on, setOn] = useState(today)
  const [lines, setLines] = useState(() => [newUsedLine(first)])
  return (
    <RecordForm submit={m.use} onDone={onDone} onSubmit={(requestId) => api.consume(brewId, { requestId, on, lines: readUsedLines(m.quantity, lines, lots) })}>
      <TextField type="date" label={m.date} value={on} max={today()} onChange={setOn} required />
      <UsedLines lots={lots} lines={lines} onChange={setLines} atLeastOne />
    </RecordForm>
  )
}

const DECIMALS: Record<ReadingKind, number> = { plato: 2, temperature: 2, ph: 2, volume: 3, note: 0 }

export function ReadingForm({ brewId, onDone }: { brewId: string; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [kind, setKind] = useState<ReadingKind>('plato')
  const [value, setValue] = useState('')
  const [note, setNote] = useState('')
  return (
    <RecordForm submit={m.addReading} onDone={onDone} onSubmit={(requestId) => api.addReading(brewId, { requestId, kind, note: note || null, ...(kind === 'note' ? {} : { value: readNumber(m.value, value, DECIMALS[kind]) }) })}>
      <SelectField label={m.reading} value={kind} onChange={(k) => setKind(k as ReadingKind)} options={(Object.keys(DECIMALS) as ReadingKind[]).map((k) => ({ value: k, label: m.readings[k] }))} />
      {kind !== 'note' && <NumberField label={m.value} value={value} onChange={setValue} required />}
      <TextField label={m.readings.note} value={note} onChange={setNote} optional={kind !== 'note'} required={kind === 'note'} maxLength={1000} />
    </RecordForm>
  )
}

const STATUSES: BrewStatus[] = ['planned', 'brewing', 'fermenting', 'done', 'cancelled']

// The times, the wort and the remarks: what the official papers ask.
export function BrewDataForm({ brew, onDone }: { brew: Brew; onDone: Done }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { api } = useRegister()
  const [form, setForm] = useState({
    status: brew.status,
    mashAt: toLocalInput(brew.mashAt),
    wortAt: toLocalInput(brew.wortAt),
    endAt: toLocalInput(brew.endAt),
    wort: toField(brew.wortMl, 3),
    plato: toField(brew.wortPlatoC, 2),
    remarks: brew.remarks ?? '',
  })
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }))
  return (
    <RecordForm
      submit={m.save}
      onDone={onDone}
      onSubmit={() =>
        api.changeBrew(brew.id, {
          status: form.status,
          mashAt: fromLocalInput(form.mashAt)!,
          wortAt: fromLocalInput(form.wortAt),
          endAt: fromLocalInput(form.endAt),
          wortMl: readOptional(m.wortVolume, form.wort, 3),
          wortPlatoC: readOptional(m.wortPlato, form.plato, 2),
          remarks: form.remarks,
        })
      }
    >
      <SelectField label={m.status} value={form.status} onChange={set('status')} options={STATUSES.map((s) => ({ value: s, label: REGISTER_MESSAGES[locale].statuses[s] }))} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField type="datetime-local" label={m.mashAt} value={form.mashAt} onChange={set('mashAt')} required />
        <TextField type="datetime-local" label={m.wortAt} value={form.wortAt} onChange={set('wortAt')} />
        <TextField type="datetime-local" label={m.endAt} value={form.endAt} onChange={set('endAt')} />
        <NumberField label={m.wortVolume} value={form.wort} onChange={set('wort')} />
        <NumberField label={m.wortPlato} value={form.plato} onChange={set('plato')} />
      </div>
      <TextField label={m.remarks} value={form.remarks} onChange={set('remarks')} maxLength={1000} />
    </RecordForm>
  )
}
