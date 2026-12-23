import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { ActionButton } from '@/register/action-dialog'
import { CheckField, RecordForm, TextField } from '@/register/fields'
import { formatDay, formatMoment } from '@/register/numbers'
import { getOrganization } from '@/shared/api'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { dropCopy, getCopy, makeCopy, resetPractice, startForReal } from '@/shared/practice'
import { useAsync } from '@/shared/use-async'
import { getContents } from '../../lib/backup'
import { ADMIN_MESSAGES } from '../../messages'
import { PRACTICE_PAGE } from './practice-messages'

export default function PracticePage() {
  const m = useMessages(ADMIN_MESSAGES)
  const org = useOrg().currentOrg!
  if (org.role !== 'admin') return <p className="text-sm text-muted-foreground">{m.brewery.readOnly}</p>
  // Anew for another brewery: what was said of one is not true of its copy.
  return <PracticeOf key={org.id} />
}

function PracticeOf() {
  const org = useOrg().currentOrg!
  const [notice, setNotice] = useState<string | null>(null)
  return (
    <div className="grid gap-8">
      <div aria-live="polite" className="empty:hidden">
        {notice && (
          <p role="status" className="rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-3 py-2 text-sm">
            {notice}
          </p>
        )}
      </div>
      {org.practising ? <Practising id={org.id} copy={Boolean(org.copyOf)} say={setNotice} /> : <Real id={org.id} say={setNotice} />}
    </div>
  )
}

function Real({ id, say }: { id: string; say: (text: string) => void }) {
  const t = useMessages(PRACTICE_PAGE)
  const { locale } = useLocale()
  const { reload: reloadOrgs, setCurrentOrgId } = useOrg()
  const { data } = useAsync(() => getOrganization(id), [id])
  const { data: copy, error, reload } = useAsync(() => getCopy(id), [id])
  return (
    <>
      {data && <p className="text-sm">{data.startedOn ? t.startedOn(formatDay(data.startedOn, locale)) : t.always}</p>}
      <section className="grid gap-3">
        <h2 className="font-medium">{t.copyTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.copyText}</p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {copy && !copy.id && (
          <div>
            <ActionButton label={t.copyMake} variant="outline" onDone={() => {}}>
              {() => (
                <CopyForm
                  id={id}
                  onMade={async (made) => {
                    await reloadOrgs()
                    setCurrentOrgId(made)
                  }}
                />
              )}
            </ActionButton>
          </div>
        )}
        {copy?.id && (
          <>
            <p className="text-sm">{t.copyExists(formatMoment(copy.madeAt!, locale))}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setCurrentOrgId(copy.id!)}>
                {t.copyOpen}
              </Button>
              <ActionButton
                label={t.copyDrop}
                variant="outline"
                onDone={(text) => {
                  say(text)
                  reload()
                  void reloadOrgs()
                }}
              >
                {(close) => (
                  <RecordForm submit={t.copyDrop} onDone={() => close(t.copyDropped)} onSubmit={() => dropCopy(id)}>
                    <p>{t.copyDropText}</p>
                  </RecordForm>
                )}
              </ActionButton>
            </div>
          </>
        )}
      </section>
    </>
  )
}

function CopyForm({ id, onMade }: { id: string; onMade: (copy: string) => Promise<void> }) {
  const t = useMessages(PRACTICE_PAGE)
  const [keep, setKeep] = useState<'all' | 'lists'>('all')
  return (
    <RecordForm submit={t.copyMake} onDone={() => {}} onSubmit={async () => onMade((await makeCopy(id, keep)).id)}>
      <fieldset className="grid gap-2 text-sm">
        <legend className="sr-only">{t.copyTitle}</legend>
        {(['all', 'lists'] as const).map((k) => (
          <label key={k} className="flex items-center gap-2">
            <input type="radio" name="copy" className="size-4 shrink-0 accent-foreground" checked={keep === k} onChange={() => setKeep(k)} />
            {k === 'all' ? t.copyAll : t.copyLists}
          </label>
        ))}
      </fieldset>
    </RecordForm>
  )
}

function Practising({ id, copy, say }: { id: string; copy: boolean; say: (text: string) => void }) {
  const t = useMessages(PRACTICE_PAGE)
  const { reload } = useOrg()
  const { data, error, reload: count } = useAsync(() => getContents(id), [id])
  const empty = data?.tables.every((x) => x.rows === 0)
  const brews = (data?.tables.find((x) => x.name === 'brews')?.rows ?? 0) > 0
  const wiped = () => {
    say(t.wiped)
    count()
  }
  return (
    <>
      <section className="grid gap-3">
        <h2 className="font-medium">{copy ? t.copyTitle : t.title}</h2>
        <p className="text-sm text-muted-foreground">{copy ? t.isCopy : t.text}</p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="font-medium">{t.overTitle}</h2>
        <p className="text-sm text-muted-foreground">{empty ? t.empty : t.overText}</p>
        {data && !empty && (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/settings/backup">{t.backup}</Link>
            </Button>
            {(['lists', 'nothing'] as const).map((keep) => {
              const [label, text] = keep === 'lists' ? [t.wipeEntries, t.wipeEntriesText] : [t.wipeAll, t.wipeAllText]
              return (
                <ActionButton key={keep} label={label} variant="outline" onDone={wiped}>
                  {(close) => (
                    <RecordForm submit={label} onDone={close} onSubmit={() => resetPractice(id, keep)}>
                      <p>{text}</p>
                    </RecordForm>
                  )}
                </ActionButton>
              )
            })}
          </div>
        )}
      </section>

      {!copy && (
        <section className="grid gap-3">
          <h2 className="font-medium">{t.realTitle}</h2>
          <p className="text-sm text-muted-foreground">{t.realText}</p>
          <div>
            {data && (
              <ActionButton
                label={t.start}
                onDone={() => {
                  say(t.started)
                  void reload()
                }}
              >
                {(close) => <StartForm id={id} empty={Boolean(empty)} brews={brews} onDone={close} />}
              </ActionButton>
            )}
          </div>
        </section>
      )}
    </>
  )
}

function StartForm({ id, empty, brews, onDone }: { id: string; empty: boolean; brews: boolean; onDone: (notice: string) => void }) {
  const t = useMessages(PRACTICE_PAGE)
  const [keep, setKeep] = useState<'lists' | 'all'>('lists')
  const [number, setNumber] = useState('1')
  const [sure, setSure] = useState(false)
  // Brews that stay number on by themselves.
  const asksNumber = keep === 'lists' || !brews

  async function start() {
    if (asksNumber && !/^[1-9]\d{0,5}$/.test(number.trim())) throw new Error(t.numberWrong)
    await startForReal(id, { keep, ...(asksNumber ? { brewNumber: Number(number) } : {}) })
  }
  return (
    <RecordForm submit={t.start} onDone={onDone} onSubmit={start}>
      <p>{t.realText}</p>
      {!empty && (
        <fieldset className="grid gap-2 text-sm">
          <legend className="mb-2 font-medium">{t.with}</legend>
          {(['lists', 'all'] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="radio" name="keep" className="size-4 shrink-0 accent-foreground" checked={keep === k} onChange={() => setKeep(k)} />
              {k === 'lists' ? t.withLists : t.withAll}
            </label>
          ))}
          {keep === 'all' && <p className="text-muted-foreground">{t.withAllText}</p>}
        </fieldset>
      )}
      {asksNumber && <TextField label={t.number} hint={t.numberHint} value={number} inputMode="numeric" required onChange={setNumber} />}
      <CheckField label={t.sure} checked={sure} onChange={setSure} required />
    </RecordForm>
  )
}
