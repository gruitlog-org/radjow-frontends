import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getOrganization, updateOrganization, type Organization, type PaymentMode } from '@/shared/api'
import { LANGUAGE_NAMES, LOCALES, useMessages, type Locale } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { useAsync } from '@/shared/use-async'
import { ADMIN_MESSAGES } from '../../messages'

const PAYMENT_MODES: PaymentMode[] = ['immediate', 'periodic']

export default function BreweryPage() {
  const org = useOrg().currentOrg!
  const { data, error } = useAsync(() => getOrganization(org.id), [org.id])
  if (error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    )
  // By id: switching to another brewery starts from that one's values.
  return data && data.id === org.id ? <BreweryForm key={data.id} initial={data} readOnly={org.role !== 'admin'} /> : null
}

function BreweryForm({ initial, readOnly }: { initial: Organization; readOnly: boolean }) {
  const m = useMessages(ADMIN_MESSAGES)
  const { reload } = useOrg()
  const [form, setForm] = useState(initial)
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)

  function change(patch: Partial<Organization>) {
    setForm((f) => ({ ...f, ...patch }))
    setState('idle')
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setState('busy')
    setError(null)
    try {
      const { name, locale, address, warehousekeeperNo, warehouseNo, paymentMode } = form
      setForm(await updateOrganization(form.id, { name, locale, address, warehousekeeperNo, warehouseNo, paymentMode }))
      setState('saved')
      // The name and language elsewhere on the screen.
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setState('idle')
    }
  }

  const text = (field: 'name' | 'address' | 'warehousekeeperNo' | 'warehouseNo', label: string) => (
    <div className="grid gap-2">
      <Label htmlFor={field}>{label}</Label>
      <Input id={field} value={form[field] ?? ''} maxLength={200} autoComplete="off" onChange={(e) => change({ [field]: e.target.value })} />
    </div>
  )

  return (
    <form onSubmit={save}>
      <fieldset disabled={readOnly || state === 'busy'} className="grid gap-5">
        <p className="text-sm text-muted-foreground">
          {m.brewery.subtitle} {readOnly && m.brewery.readOnly}
        </p>
        {text('name', m.breweryName)}
        {text('address', m.brewery.address)}
        <div className="grid gap-2">
          <div className="grid gap-5 sm:grid-cols-2">
            {text('warehousekeeperNo', m.brewery.warehousekeeperNo)}
            {text('warehouseNo', m.brewery.warehouseNo)}
          </div>
          <p className="text-sm text-muted-foreground">{m.brewery.numbersHint}</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="payment-mode">{m.brewery.paymentMode}</Label>
          <Select value={form.paymentMode} onValueChange={(v) => change({ paymentMode: v as PaymentMode })} disabled={readOnly}>
            <SelectTrigger id="payment-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_MODES.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {m.brewery.paymentModes[mode]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">{m.brewery.paymentHint}</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="brewery-locale">{m.brewery.locale}</Label>
          <Select value={form.locale} onValueChange={(v) => change({ locale: v as Locale })} disabled={readOnly}>
            <SelectTrigger id="brewery-locale" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((l) => (
                <SelectItem key={l} value={l} lang={l}>
                  {LANGUAGE_NAMES[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">{m.brewery.localeHint}</p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {!readOnly && (
          <div className="flex items-center gap-3">
            <Button type="submit">{state === 'busy' ? m.busy : m.save}</Button>
            <span role="status" className="text-sm text-muted-foreground">
              {state === 'saved' && m.saved}
            </span>
          </div>
        )}
      </fieldset>
    </form>
  )
}
