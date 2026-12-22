import type { Task } from './api'
import { addDays } from './numbers'

export type TaskGroup = 'late' | 'now' | 'week' | 'later'

// Overdue; today, tomorrow or without a day; within a week; after that.
export function groupOf(task: Pick<Task, 'due'>, today: string): TaskGroup {
  if (!task.due) return 'now'
  if (task.due < today) return 'late'
  if (task.due <= addDays(today, 1)) return 'now'
  return task.due <= addDays(today, 7) ? 'week' : 'later'
}
export function groupTasks(tasks: Task[], today: string): [TaskGroup, Task[]][] {
  return (['late', 'now', 'week', 'later'] as const).map((g): [TaskGroup, Task[]] => [g, tasks.filter((t) => groupOf(t, today) === g)]).filter(([, list]) => list.length > 0)
}
