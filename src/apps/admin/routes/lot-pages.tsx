import { Link, useParams } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ActionButton } from '@/register/action-dialog'
import { Section } from '@/register/brew-view'
import { AdjustForm, OutgoingForm } from '@/register/forms/finished'
import { REGISTER_MESSAGES } from '@/register/messages'
import { MovementList } from '@/register/movement-list'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { formatDay, formatQuantity, formatScaled } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'

function useDone(reload: () => void): [string | null, (text: string) => void] {
  const [notice, setNotice] = useNotice()
  return [
    notice,
    (text) => {
      setNotice(text)
      reload()
    },
  ]
}

export function MaterialLotPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const id = useParams({ strict: false }).id!
  const { mayRecord } = useRegister()
  const { data: lot, error, reload } = useLoaded((api) => api.materialLot(id), [id])
  const [notice, done] = useDone(reload)
  if (!lot) return <LoadError error={error} />
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={`${lot.material} · ${lot.supplierLot ?? r.unknown}`} subtitle={`${lot.supplier}, ${formatDay(lot.receivedOn, locale)}`}>
        <Button asChild variant="outline">
          <Link to="/trace/$side/$id" params={{ side: 'material', id }}>
            <Search />
            {m.nav.trace}
          </Link>
        </Button>
        {mayRecord && (
          <ActionButton label={r.adjust} variant="outline" onDone={done}>
            {(close) => <AdjustForm side="material" lotId={id} unit={lot.unit} onDone={close} />}
          </ActionButton>
        )}
      </PageTitle>
      <Notice text={notice} />
      <p>
        {r.inStock}: <strong className="font-mono">{formatQuantity(lot.quantity, lot.unit, locale)}</strong>
      </p>
      <Section title={r.history}>
        <MovementList movements={lot.movements} unit={lot.unit} mayRecord={mayRecord} onChanged={done} />
      </Section>
    </div>
  )
}

export function FinishedLotPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const id = useParams({ strict: false }).id!
  const { mayRecord } = useRegister()
  const { data: lot, error, reload } = useLoaded((api) => api.lot(id), [id])
  const [notice, done] = useDone(reload)
  if (!lot) return <LoadError error={error} />
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={`${lot.beer} · ${lot.lotNo}`} subtitle={`${lot.format}, ${formatDay(lot.packagedOn, locale)} · ${formatScaled(lot.platoC, 2, locale)} °P · ${formatScaled(lot.abvC, 2, locale)}% vol`}>
        <Button asChild variant="outline">
          <Link to="/trace/$side/$id" params={{ side: 'finished', id }}>
            <Search />
            {m.nav.trace}
          </Link>
        </Button>
        {mayRecord && (
          <>
            <ActionButton label={r.adjust} variant="outline" onDone={done}>
              {(close) => <AdjustForm side="finished" lotId={id} unit="piece" onDone={close} />}
            </ActionButton>
            {lot.suspended + lot.paid > 0 && (
              <ActionButton label={r.outgoing} onDone={done}>
                {(close) => <OutgoingForm lotId={id} onDone={close} />}
              </ActionButton>
            )}
          </>
        )}
      </PageTitle>
      <Notice text={notice} />
      <dl className="flex flex-wrap gap-8">
        {(['suspended', 'paid'] as const).map((duty) => (
          <div key={duty}>
            <dt className="text-sm text-muted-foreground">{r.duties[duty]}</dt>
            <dd className="font-mono text-2xl">{formatScaled(lot[duty], 0, locale)}</dd>
          </div>
        ))}
      </dl>
      <Section title={r.history}>
        <MovementList movements={lot.movements} unit="piece" mayRecord={mayRecord} onChanged={done} />
      </Section>
    </div>
  )
}
