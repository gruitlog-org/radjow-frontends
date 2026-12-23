import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLocale, useMessages } from '@/shared/i18n'
import type { Recorded } from './api'
import { REGISTER_MESSAGES } from './messages'
import type { Unit } from './numbers'
import { NotANumber } from './read'

// A labelled control; `children` gets the id to put on it.
export function Field({ label, hint, optional, children, className }: { label: string; hint?: string; optional?: boolean; children: (id: string) => ReactNode; className?: string }) {
  const id = useId()
  const m = useMessages(REGISTER_MESSAGES)
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">({m.optional})</span>}
      </Label>
      {children(id)}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

interface TextProps {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  optional?: boolean
  className?: string
}
export function TextField({ label, value, onChange, hint, optional, className, ...input }: TextProps & Omit<ComponentProps<'input'>, 'onChange' | 'value'>) {
  return (
    <Field label={label} hint={hint} optional={optional} className={className}>
      {(id) => <Input id={id} value={value} maxLength={200} autoComplete="off" onChange={(e) => onChange(e.target.value)} {...input} />}
    </Field>
  )
}
// The number pad with a comma. Read by read.ts when the form is sent.
export const NumberField = (props: TextProps & { required?: boolean }) => <TextField inputMode="decimal" {...props} />

// The browser's own list: on a phone the best there is.
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn('h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50', className)} {...props} />
}
export function SelectField({ label, value, onChange, options, hint, optional, empty, className, required }: TextProps & { options: { value: string; label: string }[]; empty?: string; required?: boolean }) {
  const m = useMessages(REGISTER_MESSAGES)
  return (
    <Field label={label} hint={hint} optional={optional} className={className}>
      {(id) => (
        <Select id={id} value={value} required={required} onChange={(e) => onChange(e.target.value)}>
          {(empty !== undefined || value === '') && <option value="">{empty ?? m.choose}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  )
}
export function CheckField({ label, checked, onChange, required }: { label: string; checked: boolean; onChange: (checked: boolean) => void; required?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-foreground" required={required} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

// A quantity: pieces, or a weight in kilos or grams, whichever is chosen.
export interface Amount {
  text: string
  scale: 'kg' | 'g'
}
export function AmountField({ label, value, unit, onChange, hint, className }: { label: string; value: Amount; unit: Unit; onChange: (value: Amount) => void; hint?: string; className?: string }) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <div className="flex gap-1">
          <Input id={id} value={value.text} inputMode="decimal" autoComplete="off" required onChange={(e) => onChange({ ...value, text: e.target.value })} />
          {unit === 'g' && (
            <Select className="w-16" aria-label={`${label}: kg / g`} value={value.scale} onChange={(e) => onChange({ ...value, scale: e.target.value as Amount['scale'] })}>
              <option value="kg">kg</option>
              <option value="g">g</option>
            </Select>
          )}
        </div>
      )}
    </Field>
  )
}

// Every form that records something. The request keeps its id until it
// succeeds, so pressing the button again after a lost connection can't record
// it twice.
export function RecordForm({ submit, children, onSubmit, onDone }: { submit: string; children: ReactNode; onSubmit: (requestId: string) => Promise<Recorded | unknown>; onDone: (notice: string) => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const [requestId] = useState(() => crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const answer = (await onSubmit(requestId)) as Recorded | undefined
      onDone(answer?.again ? m.recordedBefore : m.recorded)
    } catch (err) {
      setError(err instanceof NotANumber ? `${err.field}: ${REGISTER_MESSAGES[locale].numberHint}` : err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }
  return (
    <form className="grid gap-4" onSubmit={send}>
      {children}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? m.busy : submit}
      </Button>
    </form>
  )
}
