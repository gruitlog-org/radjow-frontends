import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionButton } from '@/register/action-dialog'
import type { Bracket, OpenWeek, ReturnLine } from '@/register/api'
import { Section } from '@/register/brew-view'
import { RecordForm, TextField } from '@/register/fields'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { daysUntil, formatDay, formatMoney, formatScaled, today } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { useFiling } from '@/shared/practice'
import { BreweryHead, ReportFrame } from './frame'
import { REPORT_MESSAGES } from './messages'
import { RateCard } from './rate-card'

export default function ReturnsPage() {
  const all = useMessages(REPORT_MESSAGES)
  const m = all.returns
  const { locale } = useLocale()
  const admin = useOrg().currentOrg!.role === 'admin'
  const { data, error, reload } = useLoaded((api) => api.returns())
  const [notice, setNotice] = useNotice()
  const rate = (used: { year: number; bracket: Bracket }[]) => [...new Set(used.map((u) => all.rate.brackets[u.bracket]))].join(', ')
  const week = (w: { from: string; to: string }) => m.week(formatDay(w.from, locale), formatDay(w.to, locale))
  return (
    <ReportFrame title={all.cards.returns.title}>
      <BreweryHead />
      <p className="max-w-3xl print:hidden">{m.intro}</p>
      {data && (
        <RateCard
          needed={[...new Set(data.open.flatMap((w) => w.unconfirmed))]}
          onChanged={(text) => {
            setNotice(text)
            reload()
          }}
        />
      )}
      <Notice text={notice} />
      <LoadError error={error} />
      <Section title={m.open}>
        {data && !data.open.length && <p className="text-muted-foreground">{m.noneOpen}</p>}
        <div className="grid gap-6">
          {data?.open.map((w) => (
            <article key={w.from} aria-label={week(w)} className="break-inside-avoid rounded-xl border p-4">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <h3 className="font-medium">{week(w)}</h3>
                {w.due && <Badge variant={w.over && daysUntil(w.due) < 0 ? 'destructive' : 'secondary'}>{m.due(formatDay(w.due, locale))}</Badge>}
                <span className="ml-auto print:hidden">
                  {!w.over ? (
                    <span className="text-sm text-muted-foreground">{m.running}</span>
                  ) : w.unconfirmed.length ? null : admin ? (
                    <ActionButton
                      label={m.file}
                      onDone={(text) => {
                        setNotice(text)
                        reload()
                      }}
                    >
                      {(close) => <FileForm week={w} onDone={close} />}
                    </ActionButton>
                  ) : (
                    <span className="text-sm text-muted-foreground">{m.adminOnly}</span>
                  )}
                </span>
              </div>
              <Lines lines={w.lines} totalCents={w.totalCents} />
              <p className="mt-2 text-sm text-muted-foreground">{w.unconfirmed.length ? all.rate.open : rate(w.lines)}</p>
            </article>
          ))}
        </div>
      </Section>
      {data && data.filed.length > 0 && (
        <div className="print:hidden">
          <Section title={m.filed}>
            <Table>
              <TableBody>
                {data.filed.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>
                      {week(f)}
                      {f.rules.used && <span className="block text-sm text-muted-foreground">{rate(f.rules.used)}</span>}
                      {f.takenBack > 0 && <span className="block text-sm text-destructive">{m.takenBack}</span>}
                    </TableCell>
                    <TableCell>{f.reference}</TableCell>
                    <TableCell>
                      {formatDay(f.filedOn, locale)}, {f.filedBy}
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatMoney(f.totalCents, locale)}</TableCell>
                    <TableCell className="text-right">
                      <ActionButton label={m.show} variant="outline" onDone={() => {}}>
                        {() => <Filed id={f.id} />}
                      </ActionButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </div>
      )}
    </ReportFrame>
  )
}

function Lines({ lines, totalCents }: { lines: ReturnLine[]; totalCents: number }) {
  const m = useMessages(REPORT_MESSAGES).returns
  const { locale } = useLocale()
  const number = (n: number) => formatScaled(n, 0, locale)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{m.product}</TableHead>
          {[m.units, m.litres, m.band, m.hlPlato, m.excise, m.special, m.levy].map((label) => (
            <TableHead key={label} className="text-right">
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((l, i) => (
          <TableRow key={i}>
            <TableCell>
              {l.product} <span className="text-muted-foreground">({formatScaled(l.platoC, 2, locale)} °P)</span>
            </TableCell>
            <TableCell className="text-right font-mono">{number(l.units)}</TableCell>
            {l.known ? (
              <>
                <TableCell className="text-right font-mono">{number(l.litres!)}</TableCell>
                <TableCell className="text-right font-mono">{l.band}</TableCell>
                <TableCell className="text-right font-mono">{number(l.hlPlato!)}</TableCell>
                {[l.exciseCents!, l.specialCents!, l.levyCents!].map((cents, j) => (
                  <TableCell key={j} className="text-right font-mono">
                    {formatMoney(cents, locale)}
                  </TableCell>
                ))}
              </>
            ) : (
              <TableCell colSpan={6} className="font-medium text-destructive">
                {m.unknown}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={7}>{m.total}</TableCell>
          <TableCell className="text-right font-mono">{formatMoney(totalCents, locale)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}

function Filed({ id }: { id: string }) {
  const { data, error } = useLoaded((api) => api.filedReturn(id), [id])
  return data ? <Lines lines={data.lines} totalCents={data.totalCents} /> : <LoadError error={error} />
}

function FileForm({ week, onDone }: { week: OpenWeek; onDone: (notice: string) => void }) {
  const m = useMessages(REPORT_MESSAGES).returns
  const { locale } = useLocale()
  const { api } = useRegister()
  const filing = useFiling()
  const [reference, setReference] = useState('')
  const [filedOn, setFiledOn] = useState(today)
  return (
    <RecordForm submit={m.file} onDone={onDone} onSubmit={() => filing.submit(async () => (await api.fileReturn({ from: week.from, totalCents: week.totalCents, reference, filedOn })).id)}>
      <p>
        {m.total}: <strong className="font-mono">{formatMoney(week.totalCents, locale)}</strong>. {m.fileHint}
      </p>
      <TextField label={m.reference} value={reference} onChange={setReference} required />
      <TextField type="date" label={m.filedOn} value={filedOn} max={today()} onChange={setFiledOn} required />
      {filing.question}
    </RecordForm>
  )
}
