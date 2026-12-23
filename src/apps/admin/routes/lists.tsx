import { useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { ClipboardPaste, FileSpreadsheet, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionButton, ActionDialog } from '@/register/action-dialog'
import { LEVIES, MATERIAL_KINDS, VESSEL_KINDS, type ListName } from '@/register/api'
import { CheckField, Field, NumberField, RecordForm, SelectField, TextField } from '@/register/fields'
import { REGISTER_MESSAGES, type RegisterMessages } from '@/register/messages'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { formatScaled, toField } from '@/register/numbers'
import { readNumber } from '@/register/read'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages, type Locale } from '@/shared/i18n'
import { Empty } from '../components/empty'
import { PageTitle } from '../components/page-title'
import { pastedMaterials, pastedPartners } from '../lib/paste'
import { ADMIN_MESSAGES } from '../messages'

type AdminMessages = (typeof ADMIN_MESSAGES)['nl']
type Value = string | number | boolean | null
interface Column {
  key: string
  label: (m: AdminMessages, r: RegisterMessages) => string
  // litres: typed as litres, kept as millilitres.
  type: 'text' | 'flag' | 'litres' | 'choice'
  options?: (r: RegisterMessages) => Record<string, string>
  order?: string[]
  required?: boolean
}
const LISTS: Record<ListName, Column[]> = {
  partners: [
    { key: 'name', label: (_, r) => r.name, type: 'text', required: true },
    { key: 'isSupplier', label: (_, r) => r.supplier, type: 'flag' },
    { key: 'isCustomer', label: (_, r) => r.customer, type: 'flag' },
    { key: 'address', label: (m) => m.brewery.address, type: 'text' },
    { key: 'contact', label: (m) => m.lists.contact, type: 'text' },
    { key: 'exciseNo', label: (m) => m.lists.exciseNo, type: 'text' },
  ],
  materials: [
    { key: 'name', label: (_, r) => r.name, type: 'text', required: true },
    { key: 'kind', label: (_, r) => r.kind, type: 'choice', options: (r) => r.materialKinds, order: MATERIAL_KINDS, required: true },
    { key: 'unit', label: (m) => m.lists.unit, type: 'choice', options: (r) => r.units, order: ['g', 'piece'], required: true },
  ],
  formats: [
    { key: 'name', label: (_, r) => r.name, type: 'text', required: true },
    { key: 'unitMl', label: (m) => m.lists.content, type: 'litres', required: true },
    { key: 'levy', label: (m) => m.lists.levy, type: 'choice', options: (r) => r.levies, order: LEVIES, required: true },
  ],
  vessels: [
    { key: 'number', label: (m) => m.lists.vesselNo, type: 'text', required: true },
    { key: 'kind', label: (_, r) => r.kind, type: 'choice', options: (r) => r.vesselKinds, order: VESSEL_KINDS, required: true },
    { key: 'capacityMl', label: (m) => m.lists.content, type: 'litres', required: true },
    { key: 'room', label: (m) => m.lists.room, type: 'text' },
  ],
}
const NAMES = Object.keys(LISTS) as ListName[]
type Row = Record<string, Value> & { id: string; archived: boolean }

const shown = (column: Column, value: Value, r: RegisterMessages, locale: Locale) =>
  column.type === 'flag' ? (value ? '✓' : '') : column.type === 'litres' ? `${formatScaled(value as number, 3, locale)} l` : column.type === 'choice' ? column.options!(r)[value as string] : value

export default function ListsPage() {
  const { list } = useParams({ strict: false })
  const name = NAMES.find((n) => n === list) ?? 'partners'
  // Its own state per list.
  return <ListPage key={name} name={name} />
}

function ListPage({ name }: { name: ListName }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { api, mayRecord } = useRegister()
  const { data, error, reload } = useLoaded((a) => a.list(name) as unknown as Promise<Row[]>, [name])
  const [archived, setArchived] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)
  const [notice, setNotice] = useNotice()
  const [actionError, setActionError] = useState<string | null>(null)
  const columns = LISTS[name]
  const rows = data?.filter((row) => archived || !row.archived)
  const done = (text: string) => {
    setEditing(null)
    setNotice(text)
    reload()
  }
  async function setArchivedRow(row: Row) {
    setActionError(null)
    try {
      await api.change(name, row.id, { archived: !row.archived })
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err))
    }
  }
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.lists} subtitle={m.lists.subtitle}>
        {mayRecord && (
          <>
            <Button asChild variant="outline">
              <Link to="/settings/import">
                <FileSpreadsheet />
                {m.lists.template}
              </Link>
            </Button>
            {(name === 'materials' || name === 'partners') && (
              <ActionButton label={m.lists.paste} icon={<ClipboardPaste />} variant="outline" onDone={done}>
                {(close) => <PasteForm name={name} onDone={close} />}
              </ActionButton>
            )}
            <ActionButton label={r.add} icon={<Plus />} onDone={done}>
              {(close) => <RowForm name={name} onDone={close} />}
            </ActionButton>
          </>
        )}
      </PageTitle>
      <nav className="flex gap-1 overflow-x-auto">
        {NAMES.map((n) => (
          <Link key={n} to="/lists/$list" params={{ list: n }} className={`rounded-md px-3 py-2 text-sm whitespace-nowrap hover:bg-accent ${n === name ? 'bg-accent font-medium' : 'text-muted-foreground'}`}>
            {m.lists.names[n]}
          </Link>
        ))}
      </nav>
      <Notice text={notice} />
      <LoadError error={actionError ?? error} />
      {data?.some((row) => row.archived) && <CheckField label={m.lists.showArchived} checked={archived} onChange={setArchived} />}
      {rows && !rows.length && <Empty text={m.lists.empty} />}
      {rows && rows.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.key}>{c.label(m, r)}</TableHead>
              ))}
              {mayRecord && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className={row.archived ? 'text-muted-foreground' : ''}>
                {columns.map((c, i) => (
                  <TableCell key={c.key} className={i === 0 ? 'font-medium' : ''}>
                    {shown(c, row[c.key], r, locale)}
                  </TableCell>
                ))}
                {mayRecord && (
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(row)}>
                      {r.change}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => void setArchivedRow(row)}>
                      {row.archived ? m.restore : m.archive}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ActionDialog title={r.change} open={editing !== null} onClose={() => setEditing(null)}>
        {editing && <RowForm name={name} row={editing} onDone={done} />}
      </ActionDialog>
    </div>
  )
}

function RowForm({ name, row, onDone }: { name: ListName; row?: Row; onDone: (notice: string) => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const columns = LISTS[name]
  const [form, setForm] = useState<Record<string, string | boolean>>(() =>
    Object.fromEntries(columns.map((c) => [c.key, c.type === 'flag' ? Boolean(row?.[c.key]) : c.type === 'litres' ? toField((row?.[c.key] as number) ?? null, 3) : c.type === 'choice' ? ((row?.[c.key] as string) ?? c.order![0]) : ((row?.[c.key] as string) ?? '')]))
  )
  return (
    <RecordForm
      submit={row ? r.save : r.add}
      onDone={() => onDone(m.saved)}
      onSubmit={() => {
        const values = Object.fromEntries(columns.map((c) => [c.key, c.type === 'litres' ? readNumber(c.label(m, r), form[c.key] as string, 3) : form[c.key]]))
        return row ? api.change(name, row.id, values) : api.add(name, values)
      }}
    >
      {columns.map((c) => {
        const label = c.label(m, r)
        const set = (value: string | boolean) => setForm((f) => ({ ...f, [c.key]: value }))
        if (c.type === 'flag') return <CheckField key={c.key} label={label} checked={form[c.key] as boolean} onChange={set} />
        if (c.type === 'choice') return <SelectField key={c.key} label={label} value={form[c.key] as string} onChange={set} options={c.order!.map((o) => ({ value: o, label: c.options!(r)[o] }))} />
        const Text = c.type === 'litres' ? NumberField : TextField
        return <Text key={c.key} label={label} value={form[c.key] as string} onChange={set} required={c.required} optional={!c.required} />
      })}
    </RecordForm>
  )
}

function PasteForm({ name, onDone }: { name: 'materials' | 'partners'; onDone: (notice: string) => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [text, setText] = useState('')
  const [as, setAs] = useState<'isSupplier' | 'isCustomer'>('isCustomer')
  const pasted = name === 'materials' ? pastedMaterials(text) : pastedPartners(text, as)
  return (
    <RecordForm
      submit={m.lists.pasteSubmit(pasted.rows.length)}
      onDone={() => {}}
      onSubmit={async () => {
        if (pasted.wrong.length || !pasted.rows.length) throw new Error(m.lists.pasteWrong(pasted.wrong.join(', ')))
        const { added, skipped } = await api.importRows(name, pasted.rows)
        onDone(m.lists.pasted(added, skipped))
      }}
    >
      <p className="text-sm">{m.lists.pasteHint[name]}</p>
      {name === 'partners' && (
        <SelectField
          label={r.kind}
          value={as}
          onChange={(v) => setAs(v as typeof as)}
          options={[
            { value: 'isCustomer', label: r.customer },
            { value: 'isSupplier', label: r.supplier },
          ]}
        />
      )}
      <Field label={m.lists.pasteLabel}>
        {(id) => <textarea id={id} rows={10} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50" />}
      </Field>
      {pasted.wrong.length > 0 && <p className="text-sm text-destructive">{m.lists.pasteWrong(pasted.wrong.join(', '))}</p>}
    </RecordForm>
  )
}
