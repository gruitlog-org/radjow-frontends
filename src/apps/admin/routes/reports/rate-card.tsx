import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ActionButton } from '@/register/action-dialog'
import type { Bracket, YearlyRates } from '@/register/api'
import { CheckField, RecordForm, SelectField } from '@/register/fields'
import { REGISTER_MESSAGES } from '@/register/messages'
import { formatDay, formatScaled, formatVolume } from '@/register/numbers'
import { useLoaded, useRegister } from '@/register/use-register'
import { LoadError } from '@/register/notice'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { REPORT_MESSAGES } from './messages'

// Which rate the brewery pays, per year. An admin confirms it; until then the
// normal one is shown and nothing can be filed.
export function RateCard({ needed, onChanged }: { needed: number[]; onChanged: (notice: string) => void }) {
  const m = useMessages(REPORT_MESSAGES).rate
  const { locale } = useLocale()
  const admin = useOrg().currentOrg!.role === 'admin'
  const { data, error, reload } = useLoaded((api) => api.rates())
  if (!data) return <LoadError error={error} />
  // This year always; another one once it is confirmed, needed, or near.
  const years = data.years.filter((y, i) => i === 1 || y.bracket || needed.includes(y.year) || (i === 2 && new Date().getMonth() === 11))
  return (
    <Card className="max-w-3xl print:hidden">
      <CardHeader>
        <CardTitle>{m.title}</CardTitle>
        <CardDescription>{m.text}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {years.map((y) => (
            <li key={y.year} className="flex flex-wrap items-center gap-3 py-3">
              <span className="w-12 font-medium">{y.year}</span>
              <span className="flex-1">
                {y.bracket ? (
                  <>
                    {m.brackets[y.bracket]}, <span className="font-mono">{m.per(perDegree(data, y.bracket, locale))}</span>
                    <span className="block text-sm text-muted-foreground">
                      {m.confirmed(y.confirmedBy!, formatDay(y.confirmedAt!.slice(0, 10), locale))}
                    </span>
                  </>
                ) : (
                  <Badge variant={needed.includes(y.year) ? 'destructive' : 'secondary'}>{m.open}</Badge>
                )}
              </span>
              {admin && (
                <ActionButton
                  label={y.bracket ? m.change : m.confirm(y.year)}
                  variant={y.bracket ? 'outline' : 'default'}
                  onDone={(text) => {
                    reload()
                    onChanged(text)
                  }}
                >
                  {(close) => <RateForm rates={data} year={y.year} onDone={close} />}
                </ActionButton>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          {m.source}: {data.source}
        </p>
      </CardContent>
    </Card>
  )
}

function perDegree(rates: YearlyRates, bracket: Bracket, locale: Parameters<typeof formatScaled>[2]): string {
  const rate = rates.brackets.find((b) => b.bracket === bracket)!
  return formatScaled(rate.excise + rate.special, 4, locale)
}

function RateForm({ rates, year, onDone }: { rates: YearlyRates; year: number; onDone: (notice: string) => void }) {
  const m = useMessages(REPORT_MESSAGES).rate
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { api } = useRegister()
  const [bracket, setBracket] = useState<string>(rates.years.find((y) => y.year === year)?.bracket ?? '')
  const [conditions, setConditions] = useState(false)
  const packaged = rates.years.filter((y) => y.packagedMl > 0)
  return (
    <RecordForm submit={m.confirm(year)} onDone={() => onDone(r.recorded)} onSubmit={() => api.confirmRate({ year, bracket: bracket as Bracket, conditions })}>
      <SelectField label={m.production} value={bracket} onChange={setBracket} required options={rates.brackets.map((b) => ({ value: b.bracket, label: `${m.brackets[b.bracket]} (€ ${perDegree(rates, b.bracket, locale)})` }))} />
      {packaged.length > 0 && <p className="text-sm text-muted-foreground">{m.packaged(packaged.map((y) => `${formatVolume(y.packagedMl, locale)} (${y.year})`).join(', '))}</p>}
      <p className="text-sm text-muted-foreground">{m.whichYear}</p>
      {bracket && bracket !== 'normal' && <CheckField label={m.conditions} checked={conditions} onChange={setConditions} />}
    </RecordForm>
  )
}
