// What gruitlog-backend's register answers and takes (its src/register/).
import { orgRequest } from '@/shared/api'
import type { Unit } from './numbers'

export type MaterialKind = 'malt' | 'hop' | 'yeast' | 'sugar' | 'adjunct' | 'additive' | 'packaging' | 'other'
export const MATERIAL_KINDS: MaterialKind[] = ['malt', 'hop', 'yeast', 'sugar', 'adjunct', 'additive', 'packaging', 'other']
export type VesselKind = 'mash' | 'kettle' | 'collection' | 'fermenter' | 'bright' | 'other'
export const VESSEL_KINDS: VesselKind[] = ['mash', 'kettle', 'collection', 'fermenter', 'bright', 'other']
export type Levy = 'single_use' | 'reusable' | 'none'
export const LEVIES: Levy[] = ['single_use', 'reusable', 'none']

export type Purpose = 'mash' | 'collection' | 'fermentation' | 'conditioning'

interface Row {
  id: string
  archived: boolean
}
export interface Partner extends Row {
  name: string
  isSupplier: boolean
  isCustomer: boolean
  address: string | null
  contact: string | null
  exciseNo: string | null
}
export interface Material extends Row {
  name: string
  kind: MaterialKind
  unit: Unit
}
export interface Vessel extends Row {
  number: string
  kind: VesselKind
  capacityMl: number
  room: string | null
}
export interface Format extends Row {
  name: string
  unitMl: number
  levy: Levy
}
export interface Lists {
  partners: Partner
  materials: Material
  vessels: Vessel
  formats: Format
}
export type ListName = keyof Lists

export interface RecipeLine {
  materialId: string
  gPerHl: number
}
export interface Beer extends Row {
  name: string
  // Null: made from another beer, or from before gruitlog.
  recipe: { id: string; version: number; targetPlatoC: number; wortYieldBp: number | null; lines: RecipeLine[] } | null
}

export interface MaterialLot {
  id: string
  materialId: string
  material: string
  kind: MaterialKind
  unit: Unit
  supplier: string
  // Null: unknown, as someone chose.
  supplierLot: string | null
  bestBefore: string | null
  receivedOn: string
  quantity: number
}
export type Duty = 'suspended' | 'paid'
export type MovementKind = 'receipt' | 'consumption' | 'packaging' | 'release' | 'dispatch_suspended' | 'sale' | 'loss' | 'sample' | 'destruction' | 'count' | 'reversal'
export interface Movement {
  id: string
  seq: number
  kind: MovementKind
  duty: Duty | null
  quantity: number
  on: string
  recordedAt: string
  by: string
  reason: string | null
  partner: string | null
  documentNo: string | null
  brewNo: number | null
  intoLotNo: string | null
  reversed: boolean
}

export type BrewStatus = 'planned' | 'brewing' | 'fermenting' | 'done' | 'cancelled'
export interface Brew {
  id: string
  number: number
  status: BrewStatus
  recipeId: string
  recipeVersion: number
  beerId: string
  beer: string
  targetPlatoC: number
  mashAt: string
  wortAt: string | null
  endAt: string | null
  wortMl: number | null
  wortPlatoC: number | null
  remarks: string | null
}
export type ReadingKind = 'plato' | 'temperature' | 'ph' | 'volume' | 'note'
export interface BrewDetail extends Brew {
  recipe: (RecipeLine & { material: string })[]
  used: { id: string; on: string; quantity: number; by: string; lotId: string; supplierLot: string | null; materialId: string; material: string; unit: Unit; supplier: string }[]
  readings: { id: string; takenAt: string; kind: ReadingKind; value: number | null; note: string | null; by: string }[]
  lots: { id: string; lotNo: string; beer: string; format: string; packagedOn: string; volumeMl: number }[]
  vessels: { id: string; number: string; kind: VesselKind; purpose: Purpose }[]
}

export interface FinishedLot {
  id: string
  lotNo: string
  beerId: string
  beer: string
  format: string
  unitMl: number
  levy: Levy
  platoC: number
  abvC: number
  packagedOn: string
  bestBefore: string | null
  suspended: number
  paid: number
}

export interface FoundLot {
  id: string
  lotNo: string
  name: string
  detail: string
  on: string
}
export interface TracedLot {
  id: string
  lotNo: string
  beer: string
  format: string
  packagedOn: string
  bestBefore: string | null
  packaged: number
  here: number
  customers: { partnerId: string | null; partner: string | null; address: string | null; contact: string | null; units: number; on: string; documentNo: string | null }[]
}
export interface TracedMaterial {
  id: string
  supplierLot: string | null
  material: string
  unit: Unit
  supplier: string
  supplierContact: string | null
  receivedOn: string
  bestBefore: string | null
}
export interface MaterialTrace {
  lot: TracedMaterial & { here: number }
  brews: { id: string; number: number; beer: string; status: BrewStatus; mashAt: string; quantity: number }[]
  finishedLots: TracedLot[]
}
export interface FinishedTrace {
  lot: TracedLot
  brews: { id: string; number: number; beer: string; mashAt: string; volumeMl: number }[]
  materials: (TracedMaterial & { quantity: number; brewNo: number | null })[]
}

export type TaskKind = 'return' | 'declaration' | 'declaration_send' | 'brew_day' | 'material_short' | 'reading' | 'wort_missing' | 'best_before' | 'taken_back' | 'rate' | 'details' | 'backup'
export interface Task {
  kind: TaskKind
  due: string | null
  about: Record<string, string | number | null>
  target: string | null
}

export type Bracket = '12500' | '25000' | '50000' | '75000' | '200000' | 'normal'
export interface YearlyRates {
  years: { year: number; bracket: Bracket | null; confirmedBy: string | null; confirmedAt: string | null; packagedMl: number }[]
  // 1/10000 euro per hl degree Plato.
  brackets: { bracket: Bracket; excise: number; special: number }[]
  source: string
}

export interface ReturnLine {
  product: string
  units: number
  platoC: number
  levy: Levy
  year: number
  bracket: Bracket
  // False: not something gruitlog can work out; the amounts are missing then.
  known: boolean
  litres?: number
  band?: number
  hlPlato?: number
  exciseCents?: number
  specialCents?: number
  levyCents?: number
}
export interface OpenWeek {
  from: string
  to: string
  over: boolean
  due: string | null
  lines: ReturnLine[]
  totalCents: number
  // Years in it whose rate is still to be confirmed.
  unconfirmed: number[]
}
export interface FiledReturn {
  id: string
  from: string
  to: string
  totalCents: number
  reference: string
  filedOn: string
  filedBy: string
  takenBack: number
  rules: { version: string; used?: { year: number; bracket: Bracket }[] }
}
export interface DeclaredBrew {
  id: string
  number: number
  beer: string
  mashAt: string
  wortAt: string | null
  endAt: string | null
  remarks: string | null
}
export interface Declaration {
  id: string
  number: number
  madeOn: string
  madeBy: string
  filedOn: string | null
  changed: boolean
  brewery: { name: string; address: string | null; warehousekeeperNo: string | null; warehouseNo: string | null }
  brews: DeclaredBrew[]
}
export interface CardRow {
  seq: number
  kind: MovementKind
  on: string
  quantity: number
  reason: string | null
  lotNo: string | null
  brewNo: number | null
  partner: string | null
  documentKind: string | null
  documentNo: string | null
  fromBrews: string | null
  intoLotNo: string | null
  reversesSeq: number | null
  stock: number
}
export interface StockCard {
  id: string
  title: string
  kind: MaterialKind | null
  unit: Unit
  unitMl: number | null
  opening: number
  rows: CardRow[]
}

// Everything recorded carries an id made here: sent again after a lost
// connection, it is recorded once, and `again` says it was there already.
export interface Recorded {
  ok: true
  again?: true
}

export function registerApi(org: string) {
  const get = <T>(path: string) => orgRequest<T>(org, path)
  const post = <T = Recorded>(path: string, body: unknown) => orgRequest<T>(org, path, 'POST', body)
  const patch = <T = { ok: true }>(path: string, body: unknown) => orgRequest<T>(org, path, 'PATCH', body)
  return {
    list: <L extends ListName>(list: L) => get<Lists[L][]>(list),
    add: <L extends ListName>(list: L, row: Partial<Lists[L]>) => post<Lists[L]>(list, row),
    change: <L extends ListName>(list: L, id: string, row: Partial<Lists[L]>) => patch<Lists[L]>(`${list}/${id}`, row),
    importRows: <L extends ListName>(list: L, rows: Partial<Lists[L]>[]) => post<{ added: number; skipped: number }>(`${list}/import`, { rows }),
    importAll: (body: unknown) => post<{ added: Record<string, number>; skipped: number }>('import', body),
    beers: () => get<Beer[]>('recipes'),
    addBeer: (beer: unknown) => post<{ id: string }>('recipes', beer),
    changeBeer: (id: string, beer: unknown) => patch(`recipes/${id}`, beer),
    deliver: (body: unknown) => post('deliveries', body),
    materialLots: (all = false) => get<MaterialLot[]>(`material-lots${all ? '?all=1' : ''}`),
    materialLot: (id: string) => get<MaterialLot & { movements: Movement[] }>(`material-lots/${id}`),
    adjust: (side: 'material' | 'finished', id: string, body: unknown) => post(`${side === 'material' ? 'material-lots' : 'lots'}/${id}/adjust`, body),
    reverse: (movementId: string, body: unknown) => post(`movements/${movementId}/reverse`, body),
    brews: () => get<Brew[]>('brews'),
    brew: (id: string) => get<BrewDetail>(`brews/${id}`),
    planBrew: (body: { recipeId: string; mashAt: string }) => post<{ id: string; number: number }>('brews', body),
    changeBrew: (id: string, body: Partial<Brew>) => patch(`brews/${id}`, body),
    consume: (brewId: string, body: unknown) => post(`brews/${brewId}/consumption`, body),
    setVessels: (brewId: string, vessels: { id: string; purpose: Purpose }[]) => orgRequest<{ ok: true }>(org, `brews/${brewId}/vessels`, 'PUT', { vessels }),
    addReading: (brewId: string, body: unknown) => post(`brews/${brewId}/readings`, body),
    lots: (all = false) => get<FinishedLot[]>(`lots${all ? '?all=1' : ''}`),
    lot: (id: string) => get<FinishedLot & { movements: Movement[] }>(`lots/${id}`),
    packageLot: (body: unknown) => post('lots', body),
    outgoing: (lotId: string, body: unknown) => post(`lots/${lotId}/outgoing`, body),
    tasks: () => get<{ today: string; tasks: Task[] }>('tasks'),
    returns: () => get<{ open: OpenWeek[]; filed: FiledReturn[] }>('excise/returns'),
    rates: () => get<YearlyRates>('excise/rate'),
    confirmRate: (body: { year: number; bracket: Bracket; conditions: boolean }) => post<{ ok: true }>('excise/rate', body),
    filedReturn: (id: string) => get<FiledReturn & { lines: ReturnLine[] }>(`excise/returns/${id}`),
    fileReturn: (body: { from: string; totalCents: number; reference: string; filedOn: string }) => post<{ id: string }>('excise/returns', body),
    declarations: () => get<{ open: (DeclaredBrew & { due: string })[]; made: Declaration[] }>('declarations'),
    makeDeclaration: (brews: { id: string }[]) => post<{ id: string }>('declarations', { brews }),
    fileDeclaration: (id: string, filedOn: string) => patch(`declarations/${id}`, { filedOn }),
    stockCards: (side: 'materials' | 'finished', from: string, to: string) => get<{ cards: StockCard[] }>(`registers/${side}?from=${from}&to=${to}`),
    search: (q: string) => get<{ materialLots: FoundLot[]; finishedLots: FoundLot[] }>(`trace?q=${encodeURIComponent(q)}`),
    traceMaterial: (id: string) => get<MaterialTrace>(`trace/material/${id}`),
    traceFinished: (id: string) => get<FinishedTrace>(`trace/finished/${id}`),
  }
}
export type RegisterApi = ReturnType<typeof registerApi>
