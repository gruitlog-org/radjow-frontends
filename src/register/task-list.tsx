import type { ReactNode } from 'react'
import { cn } from 'cn'
import { useLocale, useMessages } from '@/shared/i18n'
import type { Task } from './api'
import { REGISTER_MESSAGES } from './messages'
import { formatDay, formatMoney, formatRelative } from './numbers'
import { groupTasks, type TaskGroup } from './task-groups'
import { TASK_MESSAGES } from './task-messages'

const DOT: Record<TaskGroup, string> = { late: 'bg-red-600', now: 'bg-amber-500', week: 'bg-sky-600', later: 'bg-muted-foreground/40' }
const HEAD: Record<TaskGroup, string> = { late: 'text-red-700 dark:text-red-400', now: 'text-amber-700 dark:text-amber-400', week: 'text-sky-700 dark:text-sky-400', later: 'text-muted-foreground' }

// The timeline: overdue on top, then now, this week and later. `link` makes a
// task's title lead to where it is done.
export function TaskList({ tasks, today, link }: { tasks: Task[]; today: string; link: (task: Task, title: string) => ReactNode }) {
  const m = useMessages(TASK_MESSAGES)
  const r = useMessages(REGISTER_MESSAGES)
  const { locale } = useLocale()
  const words = (t: Task) => {
    const about: Record<string, string> = Object.fromEntries(Object.entries(t.about).map(([k, v]) => [k, v === null ? r.unknown : String(v)]))
    if (t.about.beer) about.brew = `${about.beer} (${r.brewNo(Number(t.about.number)).toLowerCase()})`
    if (t.kind === 'return') Object.assign(about, { week: `${formatDay(about.from, locale)} - ${formatDay(about.to, locale)}`, amount: formatMoney(Number(t.about.totalCents), locale) })
    return m.tasks[t.kind].title(about)
  }
  if (!tasks.length) return <p className="text-muted-foreground">{m.none}</p>
  return (
    <div className="grid gap-6">
      {groupTasks(tasks, today).map(([group, list]) => (
        <section key={group} aria-label={m.groups[group]}>
          <h3 className={cn('mb-2 text-sm font-semibold', HEAD[group])}>
            {m.groups[group]} ({list.length})
          </h3>
          <ol className="ml-1.5 border-l">
            {list.map((t, i) => (
              <li key={i} className="relative pb-4 pl-5 last:pb-0">
                <span className={cn('absolute top-1.5 -left-1.5 size-3 rounded-full ring-4 ring-background', DOT[group])} aria-hidden="true" />
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-medium">{link(t, words(t))}</span>
                  <span className="text-sm whitespace-nowrap text-muted-foreground">{t.due ? `${formatDay(t.due, locale)} · ${formatRelative(t.due, locale)}` : m.toSettle}</span>
                </div>
                <p className="text-sm text-muted-foreground">{m.tasks[t.kind].why}</p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
