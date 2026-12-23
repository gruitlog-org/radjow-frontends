import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { orgRequest } from './api'
import { useLocale, useMessages, type Messages } from './i18n'
import { useAsync } from './use-async'

const nl = {
  title: 'E-mail',
  text: (address: string) => `Hetzelfde als de meldingen, maar in je mailbox (${address}). Is er niets dringends, dan komt er niets.`,
  notOffered: 'Mailen kan hier nog niet. Een beheerder stelt dat in bij Installatie, Geavanceerd, E-mail.',
  turnOn: 'Mail mij wat dringend is',
  turnOff: 'Uitzetten',
  on: 'Staat aan.',
}
const MESSAGES: Messages<typeof nl> = {
  nl,
  fr: {
    title: 'E-mail',
    text: (address) => `La même chose que les notifications, mais dans votre boîte aux lettres (${address}). Rien d’urgent, pas d’e-mail.`,
    notOffered: 'L’envoi d’e-mails n’est pas encore possible ici. Un administrateur le configure sous Installation, Avancé, E-mail.',
    turnOn: 'M’écrire ce qui est urgent',
    turnOff: 'Désactiver',
    on: 'Activé.',
  },
  en: {
    title: 'Email',
    text: (address) => `The same as the notifications, but in your mailbox (${address}). Nothing urgent, no email.`,
    notOffered: 'Email is not set up here yet. An administrator does that under Installation, Advanced, Email.',
    turnOn: 'Email me what is urgent',
    turnOff: 'Turn off',
    on: 'On.',
  },
}

// What is due, by mail, to this person.
export function MailSwitch({ org }: { org: string }) {
  const t = useMessages(MESSAGES)
  const { locale } = useLocale()
  const { data, error, reload } = useAsync(() => orgRequest<{ offered: boolean; on: boolean; address: string }>(org, 'mail'), [org])
  const [problem, setProblem] = useState<string | null>(null)
  if (!data && !error) return null
  const turn = async (on: boolean) => {
    setProblem(null)
    try {
      await orgRequest(org, 'mail', 'POST', { on, locale })
      reload()
    } catch (err) {
      setProblem(err instanceof Error ? err.message : String(err))
    }
  }
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{t.title}</p>
      {data && <p className="text-sm text-muted-foreground">{data.offered ? t.text(data.address) : t.notOffered}</p>}
      {data?.offered && (
        <div className="flex flex-wrap items-center gap-3">
          {data.on && <span className="text-sm">{t.on}</span>}
          <Button variant="outline" onClick={() => void turn(!data.on)}>
            {data.on ? t.turnOff : t.turnOn}
          </Button>
        </div>
      )}
      {(problem ?? error) && (
        <p role="alert" className="text-sm text-destructive">
          {problem ?? error}
        </p>
      )}
    </div>
  )
}
