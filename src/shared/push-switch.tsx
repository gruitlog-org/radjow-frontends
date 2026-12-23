import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { orgRequest } from './api'
import { useLocale, useMessages } from './i18n'
import { currentEndpoint, pushSupport, subscribe } from './push'
import { PUSH_MESSAGES } from './push-messages'

// Notifications for this brewery on this device. `offer`: only while there is
// something to turn on, for the phone's first screen.
export function PushSwitch({ org, offer = false }: { org: string; offer?: boolean }) {
  const t = useMessages(PUSH_MESSAGES)
  const { locale } = useLocale()
  const [support] = useState(pushSupport)
  // Undefined: not known yet.
  const [publicKey, setPublicKey] = useState<string | null>()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [steps, setSteps] = useState(false)

  useEffect(() => {
    let current = true
    void (async () => {
      const { publicKey } = await orgRequest<{ publicKey: string | null }>(org, 'push')
      const endpoint = publicKey && support === 'yes' ? await currentEndpoint() : null
      const known = endpoint ? (await orgRequest<{ on: boolean }>(org, 'push/known', 'POST', { endpoint })).on : false
      if (!current) return
      setOn(known)
      setPublicKey(publicKey)
    })().catch((err: unknown) => {
      // On the phone's first screen it is only an offer.
      if (current && !offer) setProblem(err instanceof Error ? err.message : String(err))
    })
    return () => {
      current = false
    }
  }, [org, support, offer])

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setProblem(null)
    try {
      await work()
    } catch (err) {
      setProblem(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  const turnOn = () =>
    support === 'home-screen-first'
      ? setSteps(true)
      : void run(async () => {
          const subscription = await subscribe(publicKey!)
          if (subscription === 'denied') return setProblem(t.denied)
          await orgRequest(org, 'push', 'POST', { subscription, locale })
          setOn(true)
        })
  const turnOff = () =>
    void run(async () => {
      await orgRequest(org, 'push', 'DELETE', { endpoint: await currentEndpoint() })
      setOn(false)
    })

  const possible = publicKey && support !== 'no'
  if (offer && (!possible || on)) return null
  const why = publicKey === null ? t.notOffered : publicKey && support === 'no' ? t.unsupported : null
  return (
    <div className="grid gap-2">
      {!offer && <p className="text-sm font-medium">{t.title}</p>}
      {!offer && <p className="text-sm text-muted-foreground">{why ?? t.text}</p>}
      {possible && (
        <div className={offer ? 'grid' : 'flex flex-wrap items-center gap-3'}>
          {on && <span className="text-sm">{t.on}</span>}
          <Button variant="outline" size={offer ? 'lg' : 'default'} disabled={busy} onClick={on ? turnOff : turnOn}>
            {!on && <Bell />}
            {on ? t.turnOff : t.turnOn}
          </Button>
        </div>
      )}
      <div aria-live="polite" className="grid gap-2 text-sm empty:hidden">
        {steps && <p>{t.homeScreen}</p>}
        {problem && (
          <p role="alert" className="text-destructive">
            {problem}
          </p>
        )}
      </div>
    </div>
  )
}
