import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Section } from '@/register/brew-view'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError } from '@/register/notice'
import { formatDay, formatQuantity, formatScaled, today } from '@/register/numbers'
import { useLoaded } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { Empty } from '../../components/empty'
import { ADMIN_MESSAGES } from '../../messages'
import { BreweryHead, ReportFrame } from './frame'
import { REPORT_MESSAGES } from './messages'

// Basislijst and the list of vessels, as customs has them with the permit
// (gruitlog EXCISE.md): what each beer is made of, and in what.
export default function BaseListPage() {
  const all = useMessages(REPORT_MESSAGES)
  const m = all.baseList
  const a = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { data, error } = useLoaded(async (api) => {
    const [beers, materials, vessels] = await Promise.all([api.beers(), api.list('materials'), api.list('vessels')])
    return { beers: beers.filter((b) => !b.archived), materials: new Map(materials.map((x) => [x.id, x])), vessels: vessels.filter((v) => !v.archived) }
  })
  const own = data?.beers.flatMap((b) => (b.recipe ? [{ id: b.id, name: b.name, recipe: b.recipe }] : [])) ?? []
  const without = data?.beers.filter((b) => !b.recipe) ?? []
  const signature = (
    <p className="mt-6 hidden text-sm print:block">
      {all.declarations.signature}: {formatDay(today(), locale)}, ...
    </p>
  )
  return (
    <ReportFrame title={all.cards.baseList.title} printable={Boolean(own.length || data?.vessels.length)}>
      <p className="max-w-3xl print:hidden">{m.intro}</p>
      <LoadError error={error} />
      <BreweryHead />
      {data && !own.length && <Empty text={a.recipesEmpty} />}
      {own.length > 0 && (
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{m.tradeName}</TableHead>
                <TableHead className="text-right">{a.targetPlato}</TableHead>
                <TableHead>{r.material}</TableHead>
                <TableHead className="text-right">{m.perHl}</TableHead>
                <TableHead className="text-right">{a.wortYield}</TableHead>
              </TableRow>
            </TableHeader>
            {own.map(({ id, name, recipe }) => (
              <TableBody key={id} className="break-inside-avoid border-b">
                {recipe.lines.map((l, i) => (
                  <TableRow key={i} className="border-0">
                    <TableCell className="font-medium">{i === 0 && name}</TableCell>
                    <TableCell className="text-right font-mono">{i === 0 && formatScaled(recipe.targetPlatoC, 2, locale)}</TableCell>
                    <TableCell>
                      {data!.materials.get(l.materialId)?.name} <span className="text-muted-foreground">({r.materialKinds[data!.materials.get(l.materialId)?.kind ?? 'other'].toLowerCase()})</span>
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatQuantity(l.gPerHl, 'g', locale)}</TableCell>
                    <TableCell className="text-right font-mono">{i === 0 && (recipe.wortYieldBp === null ? '...' : formatScaled(recipe.wortYieldBp, 2, locale))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            ))}
          </Table>
          {own.some((b) => b.recipe.wortYieldBp === null) && <p className="mt-2 text-sm text-muted-foreground print:hidden">{m.noYield}</p>}
          {without.length > 0 && <p className="mt-2 text-sm text-muted-foreground print:hidden">{m.without(without.map((b) => b.name).join(', '))}</p>}
          {signature}
        </div>
      )}
      {data && data.vessels.length > 0 && (
        <div className="print:break-before-page">
          <Section title={m.vessels}>
            <BreweryHead />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{a.lists.vesselNo}</TableHead>
                  <TableHead>{r.kind}</TableHead>
                  <TableHead className="text-right">{a.lists.content}</TableHead>
                  <TableHead>{a.lists.room}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.vessels.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.number}</TableCell>
                    <TableCell>{r.vesselKinds[v.kind]}</TableCell>
                    <TableCell className="text-right font-mono">{formatScaled(v.capacityMl, 3, locale)}</TableCell>
                    <TableCell>{v.room}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {signature}
          </Section>
        </div>
      )}
    </ReportFrame>
  )
}
