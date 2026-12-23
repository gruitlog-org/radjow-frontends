import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { REGISTER_MESSAGES } from '@/register/messages'
import { formatMoment, today } from '@/register/numbers'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { useAsync } from '@/shared/use-async'
import { download, fileName, getContents, makeBackup, markMade, openBackup, restoreBackup, rowsIn, type Backup } from '../../lib/backup'
import { sheet, type SheetName } from '../../lib/sheets'
import { ADMIN_MESSAGES } from '../../messages'
import { BACKUP_MESSAGES } from './backup-messages'
import { PRACTICE_PAGE } from './practice-messages'

const SHEETS: SheetName[] = ['journal', 'brews', 'lots']

export default function BackupPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const p = useMessages(PRACTICE_PAGE)
  const org = useOrg().currentOrg!
  if (org.role !== 'admin') return <p className="text-sm text-muted-foreground">{m.brewery.readOnly}</p>
  return <BackupOf key={org.id} id={org.id} name={org.practising ? `${org.name} ${p.file}` : org.name} />
}

function BackupOf({ id, name }: { id: string; name: string }) {
  const t = useMessages(BACKUP_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { reload } = useOrg()
  const [round, setRound] = useState(0)
  const { data: contents, error: loadError } = useAsync(() => getContents(id), [id, round])
  const [busy, setBusy] = useState<string | null>(null)
  const [done, setDone] = useState<'made' | 'restored' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [found, setFound] = useState<Backup | null>(null)

  async function run(work: (progress: (done: number, total: number) => void) => Promise<'made' | 'restored' | null>) {
    setBusy(t.progress(0, 0))
    setDone(null)
    setError(null)
    try {
      setDone(await work((n, total) => setBusy(t.progress(n, total))))
      setRound((n) => n + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(null)
    }
  }

  const make = () =>
    run(async (progress) => {
      const backup = await makeBackup(id, progress)
      download(fileName(name, today(), '.json'), 'application/json', JSON.stringify(backup))
      await markMade(id)
      return 'made'
    })
  const forExcel = (which: SheetName) =>
    run(async (progress) => {
      download(fileName(name, today(), `-${t.files[which]}.csv`), 'text/csv;charset=utf-8', sheet(await makeBackup(id, progress), which, t, r))
      return null
    })
  const restore = (backup: Backup) =>
    run(async (progress) => {
      await restoreBackup(id, backup, progress)
      setFound(null)
      await reload()
      return 'restored'
    })
  async function choose(file: File | undefined) {
    setError(null)
    setDone(null)
    const backup = file ? await openBackup(await file.text()) : null
    setFound(backup)
    if (file && !backup) setError(t.notABackup)
  }

  const empty = contents?.tables.every((x) => x.rows === 0)
  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        <h2 className="font-medium">{t.title}</h2>
        <p className="text-sm text-muted-foreground">
          {t.text} {t.notIncluded}
        </p>
        <p className="text-sm">{contents && (contents.lastBackupAt ? t.last(formatMoment(contents.lastBackupAt, locale)) : t.never)}</p>
        <div>
          <Button onClick={() => void make()} disabled={busy !== null || !contents || empty}>
            {t.make}
          </Button>
        </div>
      </section>

      <div aria-live="polite" className="grid gap-2 text-sm empty:hidden">
        {busy && <p role="status">{busy}</p>}
        {done && <p role="status">{t[done]}</p>}
        {(error ?? loadError) && (
          <p role="alert" className="text-destructive">
            {error ?? loadError}
          </p>
        )}
      </div>

      <section className="grid gap-3">
        <h2 className="font-medium">{t.sheetsTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.sheetsText}</p>
        <div className="flex flex-wrap gap-2">
          {SHEETS.map((which) => (
            <Button key={which} variant="outline" onClick={() => void forExcel(which)} disabled={busy !== null || !contents || empty}>
              {t.sheets[which]}
            </Button>
          ))}
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="font-medium">{t.restoreTitle}</h2>
        <p className="text-sm text-muted-foreground">
          {t.restoreText} {contents && !empty && t.restoreNotEmpty}
        </p>
        {empty && (
          <>
            <div className="grid gap-2">
              <Label htmlFor="backup-file">{t.choose}</Label>
              <Input id="backup-file" type="file" accept=".json,application/json" disabled={busy !== null} onChange={(e) => void choose(e.target.files?.[0])} />
            </div>
            {found && (
              <div className="grid gap-3 rounded-lg border p-4 text-sm">
                <p>
                  <span className="font-medium">{t.found(found.brewery.name, formatMoment(found.madeAt, locale))}</span>
                  <br />
                  {t.holds(rowsIn(found, 'brews'), rowsIn(found, 'stock_movements'))}
                  <br />
                  {found.brewery.practising ? t.ofPractice : t.ofReal}
                </p>
                <div>
                  <Button onClick={() => void restore(found)} disabled={busy !== null}>
                    {t.restore}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
