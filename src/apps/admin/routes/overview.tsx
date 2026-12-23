import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { REGISTER_MESSAGES } from '@/register/messages'
import { LoadError } from '@/register/notice'
import { formatDay, formatVolume } from '@/register/numbers'
import { TaskList } from '@/register/task-list'
import { TASK_MESSAGES } from '@/register/task-messages'
import type { Task } from '@/register/api'
import { useLoaded } from '@/register/use-register'
import { useLocale, useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'

// Where each task is done.
function taskLink(task: Task, title: string) {
  const style = 'underline underline-offset-4'
  const id = task.target ?? ''
  switch (task.kind) {
    case 'return':
    case 'taken_back':
    case 'rate':
      return <Link to="/reports/returns" className={style}>{title}</Link>
    case 'declaration':
    case 'declaration_send':
      return <Link to="/reports/declarations" className={style}>{title}</Link>
    case 'material_short':
      return <Link to="/materials" className={style}>{title}</Link>
    case 'best_before':
      return <Link to={task.about.side === 'material' ? '/materials/$id' : '/lots/$id'} params={{ id }} className={style}>{title}</Link>
    case 'backup':
      return <Link to="/settings/backup" className={style}>{title}</Link>
    case 'details':
      return <Link to="/settings/brewery" className={style}>{title}</Link>
    default:
      return <Link to="/brews/$id" params={{ id }} className={style}>{title}</Link>
  }
}

// What asks for attention, and what is going on.
export default function OverviewPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const org = useOrg().currentOrg!
  const w = useMessages(TASK_MESSAGES)
  const { data: todo, error: todoError } = useLoaded((api) => api.tasks())
  const { data, error } = useLoaded(async (api) => {
    const [materials, brews, lots, beers] = await Promise.all([api.materialLots(), api.brews(), api.lots(), api.beers()])
    return { materials, brews: brews.filter((b) => b.status !== 'done' && b.status !== 'cancelled'), lots, beers }
  })
  const started = data && (data.materials.length > 0 || data.beers.length > 0)
  const volume = (duty: 'suspended' | 'paid') => (data?.lots ?? []).reduce((sum, l) => sum + l[duty] * l.unitMl, 0)
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.overview} subtitle={org.name} />
      <LoadError error={error ?? todoError} />
      {data && !started && (
        <Card data-testid="getting-started">
          <CardHeader>
            <CardTitle>{m.startTitle}</CardTitle>
            <CardDescription>{m.startText}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/help">{m.nav.help}</Link>
            </Button>
            {(['materials', 'partners', 'formats', 'vessels'] as const).map((list) => (
              <Button key={list} asChild variant="outline">
                <Link to="/lists/$list" params={{ list }}>
                  {m.lists.names[list]}
                </Link>
              </Button>
            ))}
            <Button asChild variant="outline">
              <Link to="/recipes">{m.nav.recipes}</Link>
            </Button>
          </CardContent>
        </Card>
      )}
      {todo && todo.tasks.length > 0 && (
        <Card data-testid="tasks">
          <CardHeader>
            <CardTitle>{w.title}</CardTitle>
            <CardDescription>{w.subtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <TaskList tasks={todo.tasks.filter((x) => (x.kind !== 'details' && x.kind !== 'backup') || org.role === 'admin')} today={todo.today} link={taskLink} />
          </CardContent>
        </Card>
      )}
      {data && started && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{m.brewsNow}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.brews.length ? (
                <ul className="grid gap-2 text-sm">
                  {data.brews.slice(0, 8).map((b) => (
                    <li key={b.id}>
                      <Link to="/brews/$id" params={{ id: b.id }} className="underline underline-offset-4">
                        {b.number} · {b.beer}
                      </Link>{' '}
                      <span className="text-muted-foreground">
                        {r.statuses[b.status].toLowerCase()}, {formatDay(b.mashAt.slice(0, 10), locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">{m.nothing}</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{m.beerInStock}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-2">
                {(['suspended', 'paid'] as const).map((duty) => (
                  <div key={duty} className="flex justify-between">
                    <dt className="text-muted-foreground">{r.duties[duty]}</dt>
                    <dd className="font-mono">{formatVolume(volume(duty), locale)}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
