import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { CardRow, StockCard } from '@/register/api'
import { TextField } from '@/register/fields'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError } from '@/register/notice'
import { addDays, formatDay, formatQuantity, formatScaled, today } from '@/register/numbers'
import { useLoaded } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { Empty } from '../../components/empty'
import { BreweryHead, ReportFrame } from './frame'
import { REPORT_MESSAGES } from './messages'

export default function RegistersPage() {
  const { side } = useParams({ strict: false })
  const which = side === 'finished' ? 'finished' : 'materials'
  return <Register key={which} side={which} />
}

function Register({ side }: { side: 'materials' | 'finished' }) {
  const m = useMessages(REPORT_MESSAGES)
  const { locale } = useLocale()
  const [from, setFrom] = useState(() => addDays(today(), -90))
  const [to, setTo] = useState(today)
  const ready = Boolean(from && to && from <= to)
  const { data, error } = useLoaded(async (api) => (ready ? api.stockCards(side, from, to) : null), [side, from, to])
  return (
    <ReportFrame title={m.cards[side].title}>
      <BreweryHead />
      <div className="flex flex-wrap gap-4 print:hidden">
        <TextField type="date" label={m.from} value={from} max={to} onChange={setFrom} />
        <TextField type="date" label={m.to} value={to} min={from} onChange={setTo} />
      </div>
      <p className="hidden print:block">
        {m.from} {from && formatDay(from, locale)} {m.to.toLowerCase()} {to && formatDay(to, locale)}
      </p>
      <p className="text-sm text-muted-foreground print:hidden">{m.registers.ownSoftware}</p>
      <LoadError error={error} />
      {data && !data.cards.length && <Empty text={m.registers.none} />}
      {data?.cards.map((card) => (
        <Card key={card.id} card={card} />
      ))}
    </ReportFrame>
  )
}

function Card({ card }: { card: StockCard }) {
  const m = useMessages(REPORT_MESSAGES).registers
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  // Beer: units and hectolitres; materials: their weight or number.
  const amount = (n: number) => (card.unitMl ? `${formatScaled(n, 0, locale)} (${formatScaled(n * card.unitMl, 5, locale)} ${m.hl})` : formatQuantity(n, card.unit, locale))
  const what = (x: CardRow) =>
    [
      x.reversesSeq === null ? r.movements[x.kind] : m.reverses(x.reversesSeq),
      x.brewNo !== null && r.brewNo(x.brewNo).toLowerCase(),
      x.kind === 'packaging' && x.fromBrews && `${r.brew.toLowerCase()} ${x.fromBrews}`,
      x.intoLotNo,
      x.partner,
      x.lotNo && `${r.lotNo.toLowerCase()} ${x.lotNo}`,
      x.documentNo,
      x.reason,
    ]
      .filter(Boolean)
      .join(' · ')
  return (
    <section aria-label={card.title}>
      <h2 className="mb-2 font-medium">
        {card.title} {card.kind && <span className="font-normal text-muted-foreground">({r.materialKinds[card.kind].toLowerCase()})</span>}
      </h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-14">{m.no}</TableHead>
            <TableHead className="w-32">{m.date}</TableHead>
            <TableHead>{m.what}</TableHead>
            <TableHead className="text-right">{m.in}</TableHead>
            <TableHead className="text-right">{m.out}</TableHead>
            <TableHead className="text-right">{m.stock}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={5}>{m.opening}</TableCell>
            <TableCell className="text-right font-mono">{amount(card.opening)}</TableCell>
          </TableRow>
          {card.rows.map((x) => (
            <TableRow key={x.seq} className="break-inside-avoid">
              <TableCell>{x.seq}</TableCell>
              <TableCell>{formatDay(x.on, locale)}</TableCell>
              <TableCell className="whitespace-normal">{what(x)}</TableCell>
              <TableCell className="text-right font-mono">{x.quantity > 0 && amount(x.quantity)}</TableCell>
              <TableCell className="text-right font-mono">{x.quantity < 0 && amount(-x.quantity)}</TableCell>
              <TableCell className="text-right font-mono">{amount(x.stock)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
