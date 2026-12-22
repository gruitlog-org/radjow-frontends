import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLocale, useMessages } from '@/shared/i18n'
import type { MaterialLot } from '../api'
import { AmountField, SelectField, type Amount } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { formatDay, formatQuantity } from '../numbers'
import { emptyAmount, readAmount } from '../read'

export interface UsedLine {
  key: number
  lotId: string
  amount: Amount
}
let keys = 0
export const newUsedLine = (lot?: MaterialLot): UsedLine => ({ key: keys++, lotId: lot?.id ?? '', amount: emptyAmount(lot?.kind) })

export const readUsedLines = (label: string, lines: UsedLine[], lots: MaterialLot[]) => lines.map((l) => ({ lotId: l.lotId, quantity: readAmount(label, l.amount, lots.find((x) => x.id === l.lotId)?.unit ?? 'g') }))

// Which lots, and how much of each. The lots come oldest first.
export function UsedLines({ lots, lines, onChange, atLeastOne }: { lots: MaterialLot[]; lines: UsedLine[]; onChange: (lines: UsedLine[]) => void; atLeastOne?: boolean }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const change = (key: number, patch: Partial<UsedLine>) => onChange(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)))
  const describe = (lot: MaterialLot) => `${lot.material} · ${lot.supplierLot ?? m.unknown} · ${formatDay(lot.receivedOn, locale)} · ${formatQuantity(lot.quantity, lot.unit, locale)}`
  return (
    <>
      {lines.map((line) => {
        const lot = lots.find((l) => l.id === line.lotId)
        return (
          <div key={line.key} className="grid gap-3 rounded-lg border p-3">
            <SelectField label={`${m.material}, ${m.lotNo.toLowerCase()}`} value={line.lotId} required onChange={(lotId) => change(line.key, { lotId, amount: { ...emptyAmount(lots.find((l) => l.id === lotId)?.kind), text: line.amount.text } })} options={lots.map((l) => ({ value: l.id, label: describe(l) }))} />
            <div className="flex items-end gap-2">
              <AmountField className="flex-1" label={m.quantity} value={line.amount} unit={lot?.unit ?? 'g'} onChange={(amount) => change(line.key, { amount })} />
              {(!atLeastOne || lines.length > 1) && (
                <Button type="button" variant="ghost" size="icon" aria-label={m.removeLine} title={m.removeLine} onClick={() => onChange(lines.filter((l) => l.key !== line.key))}>
                  <X />
                </Button>
              )}
            </div>
          </div>
        )
      })}
      <Button type="button" variant="outline" onClick={() => onChange([...lines, newUsedLine()])}>
        <Plus />
        {lines.length ? m.addLine : m.use}
      </Button>
    </>
  )
}
