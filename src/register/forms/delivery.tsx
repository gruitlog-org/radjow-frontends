import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useMessages } from '@/shared/i18n'
import type { Material } from '../api'
import { AmountField, CheckField, RecordForm, SelectField, TextField, type Amount } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { today } from '../numbers'
import { emptyAmount, readAmount } from '../read'
import { useLoaded, useRegister } from '../use-register'
import { PartnerField } from './partner-field'
import { QuickAdd } from './quick-add'

interface Line {
  key: number
  materialId: string
  amount: Amount
  supplierLot: string
  lotUnknown: boolean
  bestBefore: string
}
let keys = 0
const newLine = (): Line => ({ key: keys++, materialId: '', amount: emptyAmount(), supplierLot: '', lotUnknown: false, bestBefore: '' })

export function DeliveryForm({ onDone }: { onDone: (notice: string) => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const { data: materials, reload } = useLoaded((a) => a.list('materials'))
  const [on, setOn] = useState(today)
  const [supplierId, setSupplierId] = useState('')
  const [documentNo, setDocumentNo] = useState('')
  const [lines, setLines] = useState<Line[]>(() => [newLine()])
  const unitOf = (id: string) => materials?.find((x) => x.id === id)?.unit ?? 'g'
  const change = (key: number, patch: Partial<Line>) => setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  return (
    <RecordForm
      submit={m.delivery}
      onDone={onDone}
      onSubmit={(requestId) =>
        api.deliver({
          requestId,
          on,
          supplierId,
          documentNo: documentNo || null,
          lines: lines.map((l) => ({ materialId: l.materialId, quantity: readAmount(m.quantity, l.amount, unitOf(l.materialId)), supplierLot: l.lotUnknown ? null : l.supplierLot, lotUnknown: l.lotUnknown, bestBefore: l.bestBefore || null })),
        })
      }
    >
      <PartnerField as="supplier" value={supplierId} onChange={setSupplierId} />
      <div className="grid grid-cols-2 gap-3">
        <TextField type="date" label={m.date} value={on} max={today()} onChange={setOn} required />
        <TextField label={m.documentNo} value={documentNo} onChange={setDocumentNo} />
      </div>
      {lines.map((line, i) => (
        <DeliveryLine
          key={line.key}
          number={i + 1}
          line={line}
          materials={materials ?? []}
          onChange={(patch) => change(line.key, patch)}
          onRemove={lines.length > 1 ? () => setLines((all) => all.filter((l) => l.key !== line.key)) : undefined}
          onNewMaterial={reload}
        />
      ))}
      <Button type="button" variant="outline" onClick={() => setLines((all) => [...all, newLine()])}>
        <Plus />
        {m.addLine}
      </Button>
    </RecordForm>
  )
}

function DeliveryLine({ number, line, materials, onChange, onRemove, onNewMaterial }: { number: number; line: Line; materials: Material[]; onChange: (patch: Partial<Line>) => void; onRemove?: () => void; onNewMaterial: () => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const [adding, setAdding] = useState(false)
  const pick = (material?: Material) => onChange({ materialId: material?.id ?? '', amount: { ...emptyAmount(material?.kind), text: line.amount.text } })
  return (
    <fieldset className="grid gap-3 rounded-lg border p-3">
      <legend className="sr-only">{`${m.material} ${number}`}</legend>
      {adding ? (
        <QuickAdd
          list="materials"
          label={m.newMaterial}
          onCancel={() => setAdding(false)}
          onAdded={(material) => {
            onNewMaterial()
            pick(material)
            setAdding(false)
          }}
        />
      ) : (
        <div className="flex items-end gap-2">
          <SelectField className="flex-1" label={m.material} value={line.materialId} onChange={(id) => pick(materials.find((x) => x.id === id))} options={materials.filter((x) => !x.archived).map((x) => ({ value: x.id, label: x.name }))} required />
          <Button type="button" variant="outline" size="icon" aria-label={m.newMaterial} title={m.newMaterial} onClick={() => setAdding(true)}>
            <Plus />
          </Button>
          {onRemove && (
            <Button type="button" variant="ghost" size="icon" aria-label={m.removeLine} title={m.removeLine} onClick={onRemove}>
              <X />
            </Button>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <AmountField label={m.quantity} value={line.amount} unit={materials.find((x) => x.id === line.materialId)?.unit ?? 'g'} onChange={(amount) => onChange({ amount })} />
        <TextField type="date" label={m.bestBefore} value={line.bestBefore} onChange={(bestBefore) => onChange({ bestBefore })} />
      </div>
      <TextField label={m.lotNo} value={line.lotUnknown ? '' : line.supplierLot} disabled={line.lotUnknown} required={!line.lotUnknown} onChange={(supplierLot) => onChange({ supplierLot })} />
      <CheckField label={m.lotUnknown} checked={line.lotUnknown} onChange={(lotUnknown) => onChange({ lotUnknown })} />
    </fieldset>
  )
}
