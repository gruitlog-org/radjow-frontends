import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { today } from '@/register/numbers'
import { useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { download } from '../../lib/backup'
import { makeTemplate, readTemplate, type Filled, type Present } from '../../lib/template'
import { TEMPLATE_TEXTS } from '../../lib/template-texts'
import { ADMIN_MESSAGES } from '../../messages'
import { IMPORT_MESSAGES } from './import-messages'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const SHOWN = 30

export default function ImportPage() {
  const m = useMessages(IMPORT_MESSAGES)
  const a = useMessages(ADMIN_MESSAGES)
  const t = useMessages(TEMPLATE_TEXTS)
  const { locale } = useLocale()
  const { api, mayRecord } = useRegister()
  const practising = Boolean(useOrg().currentOrg!.practising)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filled, setFilled] = useState<Filled | null>(null)
  const [added, setAdded] = useState<number | null>(null)
  // A new empty field after an import, and so the same file can be chosen again.
  const [round, setRound] = useState(0)
  if (!mayRecord) return <p className="text-sm text-muted-foreground">{a.brewery.readOnly}</p>

  async function present(): Promise<Present> {
    const [partners, materials, formats, vessels, beers, lots, beerLots] = await Promise.all([api.list('partners'), api.list('materials'), api.list('formats'), api.list('vessels'), api.beers(), api.materialLots(true), api.lots(true)])
    return { partners, materials, formats, vessels, beers, lots, beerLots }
  }
  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError(null)
    setAdded(null)
    try {
      await work()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  const get = () => run(async () => download(`${t.file}-${today()}.xlsx`, XLSX, makeTemplate(await present(), locale, practising)))
  const choose = (file: File) =>
    run(async () => {
      setFilled(null)
      const read = await readTemplate(new Uint8Array(await file.arrayBuffer()), await present(), locale, practising)
      if (!read) throw new Error(m.notOurs)
      setFilled(read)
    })
  const send = (body: Filled['body']) =>
    run(async () => {
      const { added } = await api.importAll(body)
      setFilled(null)
      setRound((n) => n + 1)
      setAdded(Object.values(added).reduce((sum, n) => sum + n, 0))
    })

  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        <h2 className="font-medium">{m.title}</h2>
        <p className="text-sm text-muted-foreground">{practising ? m.text : m.textReal}</p>
        <ol className="ml-5 grid list-decimal gap-1 text-sm">
          {m.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div>
          <Button variant="outline" onClick={() => void get()} disabled={busy}>
            <Download />
            {m.download}
          </Button>
        </div>
      </section>

      <section className="grid gap-3">
        <div className="grid gap-2">
          <Label htmlFor="filled-file">{m.choose}</Label>
          <Input
            key={round}
            id="filled-file"
            type="file"
            accept={`.xlsx,${XLSX}`}
            disabled={busy}
            onClick={(e) => (e.currentTarget.value = '')}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void choose(file)
            }}
          />
        </div>
        <div aria-live="polite" className="grid gap-3 empty:hidden">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {added !== null && (
            <div role="status" className="rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-3 py-2 text-sm">
              {m.done(added)}{' '}
              {practising && (
                <>
                  {m.wipeHint}{' '}
                  <Link to="/settings/practice" className="font-medium underline underline-offset-4">
                    {m.practice}
                  </Link>
                </>
              )}
            </div>
          )}
          {filled && <Found filled={filled} busy={busy} onImport={() => void send(filled.body)} />}
        </div>
      </section>
    </div>
  )
}

function Found({ filled: { problems, found, body }, busy, onImport }: { filled: Filled; busy: boolean; onImport: () => void }) {
  const m = useMessages(IMPORT_MESSAGES)
  const t = useMessages(TEMPLATE_TEXTS)
  if (problems.length)
    return (
      <div role="alert" className="grid gap-2 rounded-lg border border-destructive/40 p-4 text-sm">
        <p className="font-medium">{m.wrong(problems.length)}</p>
        <ul className="grid gap-1">
          {problems.slice(0, SHOWN).map((p, i) => (
            <li key={i}>
              <span className="text-muted-foreground">
                {t.sheets[p.sheet]}
                {p.row !== null && `, ${m.row(p.row)}`}:
              </span>{' '}
              {p.text}
            </li>
          ))}
          {problems.length > SHOWN && <li>{m.more(problems.length - SHOWN)}</li>}
        </ul>
      </div>
    )
  if (!found.length) return <p className="text-sm">{m.nothing}</p>
  return (
    <div className="grid gap-4 rounded-lg border p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead />
            <TableHead className="text-right">{m.fresh}</TableHead>
            <TableHead className="text-right">{m.there}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {found.map((f) => (
            <TableRow key={f.sheet}>
              <TableCell>{t.sheets[f.sheet]}</TableCell>
              <TableCell className="text-right font-mono">{f.fresh}</TableCell>
              <TableCell className="text-right font-mono text-muted-foreground">{f.there}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {found.some((f) => f.fresh) && body ? (
        <div>
          <Button onClick={onImport} disabled={busy}>
            {busy ? m.busy : m.import}
          </Button>
        </div>
      ) : (
        <p className="text-sm">{m.allThere}</p>
      )}
    </div>
  )
}
