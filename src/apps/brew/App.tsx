import { useSyncExternalStore, type ReactNode } from 'react'
import { ArrowLeft, Beer, ChevronRight, ClipboardList, LogOut, Package, Thermometer, Truck, Warehouse } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrewView } from '@/register/brew-view'
import { PlanBrewForm, ReadingForm } from '@/register/forms/brewing'
import { DeliveryForm } from '@/register/forms/delivery'
import { OutgoingForm, PackagingForm } from '@/register/forms/finished'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError, Notice, useNotice } from '@/register/notice'
import { formatDay } from '@/register/numbers'
import { groupOf } from '@/register/task-groups'
import { TaskList } from '@/register/task-list'
import { useLoaded, useRegister } from '@/register/use-register'
import { Brand } from '@/shared/brand'
import { Gate, signOut } from '@/shared/gate'
import { useLocale, useMessages } from '@/shared/i18n'
import { LanguagePicker } from '@/shared/i18n/language-picker'
import { OrgProvider, useOrg } from '@/shared/org-context'
import { PracticeBanner } from '@/shared/practice'
import { PushSwitch } from '@/shared/push-switch'
import { useReloadWhenIdle } from '@/shared/reload-when-idle'
import { BREW_MESSAGES } from './messages'

// Where in the brewhouse we are is in the address (#/delivery), so the
// phone's own back button works.
const subscribe = (changed: () => void) => {
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
}
const useScreen = () => useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#\/?/, ''))
const go = (screen: string) => (window.location.hash = `/${screen}`)

export default function App() {
  const m = useMessages(BREW_MESSAGES)
  const screen = useScreen()
  // Not while a form is open.
  useReloadWhenIdle(screen !== '')
  return (
    <OrgProvider>
      <div className="mx-auto flex min-h-svh max-w-lg flex-col">
        <header className="flex items-center gap-2 border-b px-4 py-3">
          {screen && (
            <Button variant="ghost" size="icon" aria-label={m.back} title={m.back} onClick={() => go('')}>
              <ArrowLeft />
            </Button>
          )}
          <Brand />
          <LanguagePicker className="ml-auto" />
          <Button variant="ghost" size="icon" aria-label={m.signOut} title={m.signOut} onClick={signOut}>
            <LogOut />
          </Button>
        </header>
        <main className="flex flex-1 flex-col p-4">
          <Gate
            first={
              <div className="m-auto grid justify-items-center gap-4 text-center">
                <p>{m.first}</p>
                <ConsoleLink />
              </div>
            }
          >
            <PracticeBanner />
            <Brewhouse screen={screen} />
          </Gate>
        </main>
      </div>
    </OrgProvider>
  )
}

const TASKS = [
  { screen: 'delivery', icon: Truck },
  { screen: 'brews', icon: Beer },
  { screen: 'reading', icon: Thermometer },
  { screen: 'packaging', icon: Package },
  { screen: 'outgoing', icon: Warehouse },
] as const

function Brewhouse({ screen }: { screen: string }) {
  const m = useMessages(BREW_MESSAGES)
  const { currentOrg } = useOrg()
  const { mayRecord } = useRegister()
  const [notice, setNotice] = useNotice()
  const done = (text: string) => {
    setNotice(text)
    go('')
  }
  const [name, id] = screen.split('/')

  if (name === 'brews') return id ? <BrewView key={id} brewId={id} /> : <Brews />
  if (mayRecord && name === 'delivery') return <Titled title={m.tasks.delivery}><DeliveryForm onDone={done} /></Titled>
  if (mayRecord && name === 'plan') return <Titled title={m.newBrew}><PlanBrewForm onDone={(_, brewId) => go(`brews/${brewId}`)} /></Titled>
  if (mayRecord && name === 'reading') return id ? <Titled title={m.tasks.reading}><ReadingForm brewId={id} onDone={done} /></Titled> : <Brews then="reading" />
  if (mayRecord && name === 'packaging') return <Titled title={m.tasks.packaging}><PackagingForm onDone={done} /></Titled>
  if (mayRecord && name === 'outgoing') return <Titled title={m.tasks.outgoing}><OutgoingForm onDone={done} /></Titled>

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-xl font-semibold">{m.title}</h1>
        <p className="text-muted-foreground">{currentOrg?.name}</p>
      </div>
      <Notice text={notice} />
      <Today />
      <nav className="grid gap-3">
        {TASKS.filter((t) => mayRecord || t.screen === 'brews').map((t) => (
          <a key={t.screen} href={`#/${t.screen}`} className="flex min-h-16 items-center gap-4 rounded-xl border px-4 text-lg font-medium hover:bg-accent">
            <t.icon className="size-6 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            {m.tasks[t.screen]}
            <ChevronRight className="ml-auto size-5 text-muted-foreground" aria-hidden="true" />
          </a>
        ))}
      </nav>
      {mayRecord && <PushSwitch key={currentOrg!.id} org={currentOrg!.id} offer />}
      <ConsoleLink />
    </div>
  )
}

// What waits in the brewhouse itself, today or overdue. The papers are the console's.
function Today() {
  const m = useMessages(BREW_MESSAGES)
  const { data, error } = useLoaded((api) => api.tasks())
  const tasks = data?.tasks.filter((t) => ['brew_day', 'reading', 'wort_missing'].includes(t.kind) && ['late', 'now'].includes(groupOf(t, data.today)))
  if (error) return <LoadError error={error} />
  if (!data || !tasks?.length) return null
  return (
    <section aria-label={m.today} className="rounded-xl border p-4">
      <TaskList tasks={tasks} today={data.today} link={(t, title) => <a href={t.kind === 'reading' ? `#/reading/${t.target}` : `#/brews/${t.target}`} className="underline underline-offset-4">{title}</a>} />
    </section>
  )
}

function Titled({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">{title}</h1>
      {children}
    </div>
  )
}

// The brews that are not finished, newest first; or a new one.
function Brews({ then }: { then?: 'reading' }) {
  const m = useMessages(BREW_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const { mayRecord } = useRegister()
  const { data, error } = useLoaded((api) => api.brews())
  const open = data?.filter((b) => b.status !== 'done' && b.status !== 'cancelled')
  return (
    <Titled title={then ? m.whichBrew : m.tasks.brews}>
      <LoadError error={error} />
      {open?.map((b) => (
        <a key={b.id} href={then ? `#/reading/${b.id}` : `#/brews/${b.id}`} className="flex min-h-16 items-center gap-3 rounded-xl border px-4 hover:bg-accent">
          <span className="flex-1">
            <span className="block font-medium">
              {b.number} · {b.beer}
            </span>
            <span className="text-sm text-muted-foreground">
              {r.statuses[b.status]} · {formatDay(b.mashAt.slice(0, 10), locale)}
            </span>
          </span>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
        </a>
      ))}
      {open && !open.length && <p className="text-muted-foreground">{m.noOpenBrews}</p>}
      {!then && mayRecord && (
        <Button asChild size="lg">
          <a href="#/plan">
            <ClipboardList />
            {m.newBrew}
          </a>
        </Button>
      )}
    </Titled>
  )
}

function ConsoleLink() {
  const m = useMessages(BREW_MESSAGES)
  return (
    <Button asChild variant="outline" size="lg">
      <a href="/console">{m.console}</a>
    </Button>
  )
}
