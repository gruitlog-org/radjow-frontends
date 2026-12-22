import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useMessages } from '@/shared/i18n'
import { MATERIAL_KINDS, type Lists, type MaterialKind } from '../api'
import { SelectField, TextField } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { useRegister } from '../use-register'

// A partner or material that isn't there yet, added without leaving the form.
export function QuickAdd<L extends 'partners' | 'materials'>({ list, label, preset, onAdded, onCancel }: { list: L; label: string; preset?: Partial<Lists[L]>; onAdded: (row: Lists[L]) => void; onCancel: () => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<MaterialKind>('malt')
  const [error, setError] = useState<string | null>(null)

  async function add() {
    setError(null)
    try {
      onAdded(await api.add(list, { ...preset, name, ...(list === 'materials' ? { kind, unit: kind === 'packaging' ? 'piece' : 'g' } : {}) } as Partial<Lists[L]>))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }
  return (
    <div role="group" aria-label={label} className="grid gap-3 rounded-lg border bg-muted/40 p-3">
      <TextField label={label} value={name} onChange={setName} autoFocus />
      {list === 'materials' && <SelectField label={m.kind} value={kind} onChange={(v) => setKind(v as MaterialKind)} options={MATERIAL_KINDS.map((k) => ({ value: k, label: m.materialKinds[k] }))} />}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => void add()} disabled={!name.trim()}>
          {m.add}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {m.cancel}
        </Button>
      </div>
    </div>
  )
}
