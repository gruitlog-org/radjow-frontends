import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useMessages } from '@/shared/i18n'
import { SelectField } from '../fields'
import { REGISTER_MESSAGES } from '../messages'
import { useLoaded } from '../use-register'
import { QuickAdd } from './quick-add'

// A supplier or a customer; those already used that way come first.
export function PartnerField({ as, value, onChange, empty }: { as: 'supplier' | 'customer'; value: string; onChange: (id: string) => void; empty?: string }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { data: partners, reload } = useLoaded((api) => api.list('partners'))
  const [adding, setAdding] = useState(false)
  const role = as === 'supplier' ? 'isSupplier' : 'isCustomer'
  const newLabel = as === 'supplier' ? m.newSupplier : m.newCustomer
  const options = (partners ?? []).filter((p) => !p.archived).sort((a, b) => Number(b[role]) - Number(a[role]))
  if (adding)
    return (
      <QuickAdd
        list="partners"
        label={newLabel}
        preset={{ [role]: true }}
        onCancel={() => setAdding(false)}
        onAdded={(p) => {
          reload()
          onChange(p.id)
          setAdding(false)
        }}
      />
    )
  return (
    <div className="grid gap-1">
      <SelectField label={m[as]} value={value} onChange={onChange} options={options.map((p) => ({ value: p.id, label: p.name }))} empty={empty} required={empty === undefined} />
      <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setAdding(true)}>
        <Plus />
        {newLabel}
      </Button>
    </div>
  )
}
