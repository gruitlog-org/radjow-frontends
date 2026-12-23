import { describe, expect, it } from 'vitest'
import { isIos, keyBytes } from './push'

describe('notifications', () => {
  it('know an iPhone, and an iPad that says it is a Mac', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)', 5)).toBe(true)
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true)
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false)
    expect(isIos('Mozilla/5.0 (Linux; Android 16)', 5)).toBe(false)
  })
  it('read a key as the backend writes it', () => {
    expect([...keyBytes('-_8B')]).toEqual([251, 255, 1])
    expect([...keyBytes('AQ')]).toEqual([1])
  })
})
