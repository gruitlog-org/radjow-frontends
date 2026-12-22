import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useLocale, useMessages } from '@/shared/i18n'
import { ActionDialog } from './action-dialog'
import type { Movement } from './api'
import { ReverseForm } from './forms/finished'
import { REGISTER_MESSAGES } from './messages'
import { formatDay, formatQuantity, type Unit } from './numbers'

// The history of a lot. Nothing is ever erased: what was taken back is
// struck through, with its opposite above it.
export function MovementList({ movements, unit, mayRecord, onChanged }: { movements: Movement[]; unit: Unit; mayRecord: boolean; onChanged: (notice: string) => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const [reversing, setReversing] = useState<Movement | null>(null)
  const detail = (x: Movement) => [x.brewNo !== null && m.brewNo(x.brewNo), x.intoLotNo, x.partner, x.documentNo, x.reason].filter(Boolean).join(' · ')
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{m.date}</TableHead>
            <TableHead>{m.what}</TableHead>
            <TableHead className="text-right">{m.quantity}</TableHead>
            <TableHead>{m.who}</TableHead>
            <TableHead className="w-24" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {movements.map((x) => (
            <TableRow key={x.id} className={x.reversed ? 'text-muted-foreground line-through' : ''}>
              <TableCell>{formatDay(x.on, locale)}</TableCell>
              <TableCell className="whitespace-normal">
                {m.movements[x.kind]}
                {x.duty && <span className="text-muted-foreground"> ({m.duties[x.duty].toLowerCase()})</span>}
                {detail(x) && <span className="block text-sm text-muted-foreground">{detail(x)}</span>}
              </TableCell>
              <TableCell className="text-right font-mono">
                {x.quantity > 0 ? '+' : ''}
                {formatQuantity(x.quantity, unit, locale)}
              </TableCell>
              <TableCell>{x.by}</TableCell>
              <TableCell className="text-right">
                {mayRecord && !x.reversed && x.kind !== 'reversal' && (
                  <Button variant="ghost" size="sm" onClick={() => setReversing(x)}>
                    {m.reverse}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ActionDialog title={m.reverseTitle} open={reversing !== null} onClose={() => setReversing(null)}>
        {reversing && (
          <ReverseForm
            movement={reversing}
            onDone={(notice) => {
              setReversing(null)
              onChanged(notice)
            }}
          />
        )}
      </ActionDialog>
    </>
  )
}
