import { describe, expect, it } from 'vitest'
import { ADMIN_MESSAGES } from '@/apps/admin/messages'
import { HELP_MESSAGES } from '@/apps/admin/routes/help-messages'
import { REPORT_MESSAGES } from '@/apps/admin/routes/reports/messages'
import { BREW_MESSAGES } from '@/apps/brew/messages'
import { LOGIN_PROMPT_MESSAGES } from '@/apps/login-prompt/messages'
import { REGISTER_MESSAGES } from '@/register/messages'
import { TASK_MESSAGES } from '@/register/task-messages'
import { API_ERROR_MESSAGES } from '@/shared/api-errors'
import { GATE_MESSAGES } from '@/shared/gate-messages'
import { LOCALES, type Messages } from '.'

// The types already catch a missing message; this also catches an extra
// key, an empty text, a function whose parameters drifted, a long dash.
const MESSAGE_SETS: Record<string, Messages<unknown>> = {
  admin: ADMIN_MESSAGES,
  brew: BREW_MESSAGES,
  'login prompt': LOGIN_PROMPT_MESSAGES,
  help: HELP_MESSAGES,
  reports: REPORT_MESSAGES,
  tasks: TASK_MESSAGES,
  register: REGISTER_MESSAGES,
  gate: GATE_MESSAGES,
  'api errors': API_ERROR_MESSAGES,
}

function shapeProblems(source: unknown, other: unknown, path: string): string[] {
  if (typeof source !== typeof other) return [`${path}: ${typeof other}, expected ${typeof source}`]
  if (typeof source === 'string') return !(other as string).trim() ? [`${path}: empty`] : /[–—]/.test(other as string) ? [`${path}: a long dash`] : []
  if (typeof source === 'function') {
    const [takes, expected] = [(other as () => unknown).length, (source as () => unknown).length]
    if (takes !== expected) return [`${path}: takes ${takes} arguments, expected ${expected}`]
    return /[–—]/.test(String((other as (...a: string[]) => unknown)('x', 'x'))) ? [`${path}: a long dash`] : []
  }
  const a = source as Record<string, unknown>
  const b = other as Record<string, unknown>
  return [
    ...Object.keys(a).filter((k) => !(k in b)).map((k) => `${path}.${k}: missing`),
    ...Object.keys(b).filter((k) => !(k in a)).map((k) => `${path}.${k}: not in nl`),
    ...Object.keys(a).filter((k) => k in b).flatMap((k) => shapeProblems(a[k], b[k], `${path}.${k}`)),
  ]
}

describe.each(Object.entries(MESSAGE_SETS))('%s messages', (_name, messages) => {
  it.each(LOCALES)('%s has exactly the nl messages, none empty', (locale) => {
    expect(shapeProblems(messages.nl, messages[locale], locale)).toEqual([])
  })
})
