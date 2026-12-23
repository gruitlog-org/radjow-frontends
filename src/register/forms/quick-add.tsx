import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useMessages } from '@/shared/i18n'
import { MATERIAL_KINDS, type Lists, type MaterialKind } from '../api'
import { SelectField, TextField } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { useRegister } from '../use-register'

type Added = Pick<Lists, 'partners' | 'materials'> & { beers: { id: string } }

// A partner, material or beer (without a recipe) that isn't there yet, added without leaving the form.
export function QuickAdd<L extends 'partners' | 'materials' | 'beers'>({ list, label, preset, onAdded, onCancel }: { list: L; label: string; preset?: Partial<Added[L]>; onAdded: (row: Added[L]) => void; onCancel: () => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<MaterialKind>('malt')
  const [error, setError] = useState<string | null>(null)

  async function add() {
    setError(null)
    try {
      const row = list === 'beers' ? await api.addBeer({ name }) : await api.add(list, { ...preset, name, ...(list === 'materials' ? { kind, unit: kind === 'packaging' ? 'piece' : 'g' } : {}) })
      onAdded(row as Added[L])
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
