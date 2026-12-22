import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { ADMIN_MESSAGES } from '../messages'

// A new brewery: just its name; the rest is in the settings.
export function BreweryForm({ onCreated }: { onCreated?: () => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  const { locale } = useLocale()
  const { addOrg } = useOrg()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await addOrg(name.trim(), locale)
      onCreated?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="grid gap-3" onSubmit={create}>
      <Label htmlFor="brewery-name">{m.breweryName}</Label>
      <Input id="brewery-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} autoComplete="organization" autoFocus />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy || !name.trim()}>
        {busy ? m.busy : m.createBrewery}
      </Button>
    </form>
  )
}
