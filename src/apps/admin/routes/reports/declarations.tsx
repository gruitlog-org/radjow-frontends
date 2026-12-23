import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionButton } from '@/register/action-dialog'
import type { Declaration } from '@/register/api'
import { Section } from '@/register/brew-view'
import { RecordForm, TextField } from '@/register/fields'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { daysUntil, formatDay, formatMoment, today } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { useFiling } from '@/shared/practice'
import { ReportFrame } from './frame'
import { REPORT_MESSAGES } from './messages'

export default function DeclarationsPage() {
  const all = useMessages(REPORT_MESSAGES)
  const m = all.declarations
  const { locale } = useLocale()
  const { api, mayRecord } = useRegister()
  const { data, error, reload } = useLoaded((a) => a.declarations())
  const [picked, setPicked] = useState<string[]>([])
  const [shown, setShown] = useState<string | null>(null)
  const [notice, setNotice] = useNotice()
  const [failed, setFailed] = useState<string | null>(null)

  async function make() {
    setFailed(null)
    try {
      const { id } = await api.makeDeclaration(picked.map((brew) => ({ id: brew })))
      setPicked([])
      setShown(id)
      reload()
    } catch (err) {
      setFailed(err instanceof Error ? err.message : String(err))
    }
  }
  const open = data?.made.find((d) => d.id === shown)
  return (
    <ReportFrame title={all.cards.declarations.title} printable={Boolean(open)}>
      <Notice text={notice} />
      <LoadError error={failed ?? error} />
      {open && <Form declaration={open} />}
      <div className="grid gap-6 print:hidden">
        <Section title={m.open}>
          {data && !data.open.length && <p className="text-muted-foreground">{m.noneOpen}</p>}
          {data && data.open.length > 0 && (
            <>
              <ul className="mb-4 divide-y">
                {data.open.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-3 py-2">
                    <label className="flex flex-1 items-center gap-3">
                      <input type="checkbox" className="size-4 accent-foreground" disabled={!mayRecord} checked={picked.includes(b.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, b.id] : p.filter((x) => x !== b.id)))} />
                      {b.number} · {b.beer} · {formatMoment(b.mashAt, locale)}
                    </label>
                    <Badge variant={daysUntil(b.due) < 0 ? 'destructive' : 'secondary'}>{all.returns.due(formatDay(b.due, locale))}</Badge>
                    {(!b.wortAt || !b.endAt) && (
                      <p className="basis-full pl-7 text-sm text-muted-foreground">
                        {m.missing}{' '}
                        <Link to="/brews/$id" params={{ id: b.id }} className="underline underline-offset-4">
                          {b.number} · {b.beer}
                        </Link>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {mayRecord && (
                <div className="flex items-center gap-3">
                  <Button onClick={() => void make()} disabled={!picked.length}>
                    {m.make}
                  </Button>
                  {!picked.length && <span className="text-sm text-muted-foreground">{m.pick}</span>}
                </div>
              )}
            </>
          )}
        </Section>
        {data && data.made.length > 0 && (
          <Section title={m.made}>
            <Table>
              <TableBody>
                {data.made.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="whitespace-normal">
                      <span className="font-medium">{m.title(d.number)}</span>, {d.brews.map((b) => `${b.number} · ${b.beer}`).join(', ')}
                      {d.changed && <span className="block text-sm text-destructive">{m.changed}</span>}
                    </TableCell>
                    <TableCell>{d.filedOn ? m.filed(formatDay(d.filedOn, locale)) : m.notFiled}</TableCell>
                    <TableCell className="text-right">
                      <span className="inline-flex gap-2">
                        {!d.filedOn && mayRecord && (
                          <ActionButton
                            label={m.file}
                            onDone={(text) => {
                              setNotice(text)
                              reload()
                            }}
                          >
                            {(close) => <FileForm id={d.id} onDone={close} />}
                          </ActionButton>
                        )}
                        <Button variant="outline" onClick={() => setShown(d.id)}>
                          {all.returns.show}
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        )}
      </div>
    </ReportFrame>
  )
}

// The paper itself, in the official columns.
function Form({ declaration: d }: { declaration: Declaration }) {
  const m = useMessages(REPORT_MESSAGES).declarations
  const { locale } = useLocale()
  const at = (moment: string | null) => (moment ? formatMoment(moment, locale) : '')
  return (
    <article aria-label={m.title(d.number)} className="rounded-xl border p-6 print:border-0 print:p-0">
      <h2 className="text-lg font-semibold">{m.title(d.number)}</h2>
      <p>
        {[d.brewery.name, d.brewery.address].filter(Boolean).join(', ')}
      </p>
      <p className="mb-4 text-sm">
        {m.warehousekeeper} {d.brewery.warehousekeeperNo ?? '...'} · {m.warehouse} {d.brewery.warehouseNo ?? '...'}
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            {[m.number, m.mash, m.wort, m.end, m.remarks].map((h) => (
              <TableHead key={h} className="whitespace-normal">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.brews.map((b) => (
            <TableRow key={b.number}>
              <TableCell>
                {b.number} ({b.beer})
              </TableCell>
              <TableCell>{at(b.mashAt)}</TableCell>
              <TableCell>{at(b.wortAt)}</TableCell>
              <TableCell>{at(b.endAt)}</TableCell>
              <TableCell className="whitespace-normal">{b.remarks}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-8">
        {m.signature}: {formatDay(d.madeOn, locale)}, {d.madeBy}
      </p>
    </article>
  )
}

function FileForm({ id, onDone }: { id: string; onDone: (notice: string) => void }) {
  const m = useMessages(REPORT_MESSAGES)
  const { api } = useRegister()
  const filing = useFiling()
  const [filedOn, setFiledOn] = useState(today)
  return (
    <RecordForm submit={m.declarations.file} onDone={onDone} onSubmit={() => filing.submit(async () => (await api.fileDeclaration(id, filedOn), id))}>
      <TextField type="date" label={m.returns.filedOn} value={filedOn} max={today()} onChange={setFiledOn} required />
      {filing.question}
    </RecordForm>
  )
}
