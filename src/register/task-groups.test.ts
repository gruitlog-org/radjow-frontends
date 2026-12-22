import { describe, expect, it } from 'vitest'
import { groupOf } from './task-groups'

describe('how urgent', () => {
  it.each([
    [null, 'now'],
    ['2026-12-21', 'late'],
    ['2026-12-22', 'now'],
    ['2026-12-23', 'now'],
    ['2026-12-24', 'week'],
    ['2026-12-29', 'week'],
    ['2026-12-30', 'later'],
  ])('due %s: %s', (due, group) => expect(groupOf({ due }, '2026-12-22')).toBe(group))
})
