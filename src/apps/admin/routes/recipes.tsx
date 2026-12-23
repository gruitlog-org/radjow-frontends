import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ActionButton } from '@/register/action-dialog'
import type { Beer, Material } from '@/register/api'
import { AmountField, NumberField, RecordForm, SelectField, TextField, type Amount } from '@/register/fields'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { formatQuantity, formatScaled, toField } from '@/register/numbers'
import { emptyAmount, readAmount, readNumber, readOptional } from '@/register/read'
import { useLoaded, useRegister } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { Empty } from '../components/empty'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'

export default function RecipesPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { api, mayRecord } = useRegister()
  const { data, error, reload } = useLoaded(async (a) => {
    const [beers, materials] = await Promise.all([a.beers(), a.list('materials')])
    return { beers, materials }
  })
  const [notice, setNotice] = useNotice()
  const done = (text: string) => {
    setNotice(text)
    reload()
  }
  const usable = data?.materials.filter((x) => x.unit === 'g') ?? []
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.recipes} subtitle={m.recipesSubtitle}>
        {mayRecord && data && (
          <ActionButton label={m.newBeer} icon={<Plus />} onDone={done}>
            {(close) => (usable.length ? <RecipeForm materials={usable} onDone={close} /> : <p>{m.recipesNeedMaterials}</p>)}
          </ActionButton>
        )}
      </PageTitle>
      <Notice text={notice} />
      <LoadError error={error} />
      {data && !data.beers.length && <Empty text={m.recipesEmpty} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {data?.beers.map((beer) => (
          <Card key={beer.id} className={beer.archived ? 'opacity-60' : ''}>
            <CardHeader>
              <CardTitle>
                {beer.name} {beer.recipe && <span className="font-normal text-muted-foreground">v{beer.recipe.version}</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              {!beer.recipe && <p className="text-sm text-muted-foreground">{m.noRecipe}</p>}
              {beer.recipe && (<>
              <p className="text-sm">
                {m.targetPlato}: {formatScaled(beer.recipe.targetPlatoC, 2, locale)} °P
                {beer.recipe.wortYieldBp !== null && ` · ${m.wortYield}: ${formatScaled(beer.recipe.wortYieldBp, 2, locale)}`}
              </p>
              <ul className="divide-y text-sm">
                {beer.recipe.lines.map((l, i) => (
                  <li key={i} className="flex justify-between py-1.5">
                    <span>{data.materials.find((x) => x.id === l.materialId)?.name}</span>
                    <span className="font-mono">{r.perHl(formatQuantity(l.gPerHl, 'g', locale))}</span>
                  </li>
                ))}
              </ul>
              </>)}
              {mayRecord && (
                <div className="flex gap-2">
                  <ActionButton label={r.change} variant="outline" onDone={done}>
                    {(close) => <RecipeForm beer={beer} materials={usable} onDone={close} />}
                  </ActionButton>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await api.changeBeer(beer.id, { archived: !beer.archived })
                      reload()
                    }}
                  >
                    {beer.archived ? m.restore : m.archive}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

interface Line {
  materialId: string
  amount: Amount
}

function RecipeForm({ beer, materials, onDone }: { beer?: Beer; materials: Material[]; onDone: (notice: string) => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const [name, setName] = useState(beer?.name ?? '')
  const [plato, setPlato] = useState(toField(beer?.recipe?.targetPlatoC ?? null, 2))
  const [wortYield, setWortYield] = useState(toField(beer?.recipe?.wortYieldBp ?? null, 2))
  const [lines, setLines] = useState<Line[]>(
    () => beer?.recipe?.lines.map((l) => ({ materialId: l.materialId, amount: l.gPerHl < 1000 ? { text: String(l.gPerHl), scale: 'g' } : { text: toField(l.gPerHl, 3), scale: 'kg' } })) ?? [{ materialId: '', amount: emptyAmount() }]
  )
  const change = (i: number, patch: Partial<Line>) => setLines((all) => all.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  return (
    <RecordForm
      submit={r.save}
      onDone={() => onDone(m.saved)}
      onSubmit={() => {
        const recipe = { name, targetPlatoC: readNumber(m.targetPlato, plato, 2), wortYieldBp: readOptional(m.wortYield, wortYield, 2), lines: lines.map((l) => ({ materialId: l.materialId, gPerHl: readAmount(r.quantity, l.amount, 'g') })) }
        return beer ? api.changeBeer(beer.id, recipe) : api.addBeer(recipe)
      }}
    >
      {beer?.recipe && <p className="text-sm text-muted-foreground">{m.newVersionHint}</p>}
      <TextField label={r.name} value={name} onChange={setName} required />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={m.targetPlato} value={plato} onChange={setPlato} required />
        <NumberField label={m.wortYield} value={wortYield} onChange={setWortYield} />
      </div>
      <p className="text-sm font-medium">{m.perHlTitle}</p>
      {lines.map((line, i) => (
        <div key={i} className="flex items-end gap-2">
          <SelectField className="flex-1" label={r.material} value={line.materialId} required onChange={(materialId) => change(i, { materialId, amount: { ...emptyAmount(materials.find((x) => x.id === materialId)?.kind), text: line.amount.text } })} options={materials.filter((x) => !x.archived || x.id === line.materialId).map((x) => ({ value: x.id, label: x.name }))} />
          <AmountField className="w-40" label={r.quantity} value={line.amount} unit="g" onChange={(amount) => change(i, { amount })} />
          {lines.length > 1 && (
            <Button type="button" variant="ghost" size="icon" aria-label={r.removeLine} title={r.removeLine} onClick={() => setLines((all) => all.filter((_, j) => j !== i))}>
              <X />
            </Button>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => setLines((all) => [...all, { materialId: '', amount: emptyAmount() }])}>
        <Plus />
        {r.addLine}
      </Button>
    </RecordForm>
  )
}
