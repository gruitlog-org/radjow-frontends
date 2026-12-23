import { useState } from 'react'
import { useMessages } from '@/shared/i18n'
import type { BrewDetail, Purpose, Vessel, VesselKind } from './api'
import { CheckField, RecordForm } from './fields'
import { REGISTER_MESSAGES } from './messages'
import { LoadError } from './notice'
import { useLoaded, useRegister } from './use-register'

// What each is for, and the vessels that usually do it. Customs asks for the
// first two (work register, columns 5 and 12).
export const PURPOSES: { key: Purpose; kinds: VesselKind[] }[] = [
  { key: 'mash', kinds: ['mash', 'kettle'] },
  { key: 'collection', kinds: ['collection', 'kettle'] },
  { key: 'fermentation', kinds: ['fermenter'] },
  { key: 'conditioning', kinds: ['bright', 'fermenter'] },
]

// Offered: the usual ones that are in use, and whatever was ticked before.
export const offered = (vessels: Vessel[], kinds: VesselKind[], ticked: string[]) => vessels.filter((v) => ticked.includes(v.id) || (!v.archived && (v.kind === 'other' || kinds.includes(v.kind))))

export function VesselsForm({ brew, onDone }: { brew: BrewDetail; onDone: (notice: string) => void }) {
  const m = useMessages(REGISTER_MESSAGES)
  const { api } = useRegister()
  const { data: vessels, error } = useLoaded((a) => a.list('vessels'))
  const [picked, setPicked] = useState(() => brew.vessels.map(({ id, purpose }) => ({ id, purpose })))
  if (!vessels) return <LoadError error={error} />
  if (!vessels.length)
    return (
      <p>
        {m.noVessels}{' '}
        <a href="/console/lists/vessels" className="underline underline-offset-4">
          {m.toVessels}
        </a>
      </p>
    )
  return (
    <RecordForm submit={m.save} onDone={() => onDone(m.vesselsSaved)} onSubmit={() => api.setVessels(brew.id, picked)}>
      {PURPOSES.map(({ key, kinds }) => {
        const ticked = picked.filter((p) => p.purpose === key).map((p) => p.id)
        const choices = offered(vessels, kinds, ticked)
        if (!choices.length) return null
        return (
          <fieldset key={key} className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">{m.purposes[key]}</legend>
            {choices.map((v) => (
              <CheckField key={v.id} label={`${v.number} (${m.vesselKinds[v.kind].toLowerCase()})`} checked={ticked.includes(v.id)} onChange={(on) => setPicked((all) => (on ? [...all, { id: v.id, purpose: key }] : all.filter((p) => p.id !== v.id || p.purpose !== key)))} />
            ))}
          </fieldset>
        )
      })}
    </RecordForm>
  )
}
