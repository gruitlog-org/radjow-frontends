import { describe, expect, it } from 'vitest'
import { DEFAULT_SOURCE_URL } from './product'
import { pickVersionInfo, versionLabel } from './version-info'

describe('version info', () => {
  it('takes the installation’s own source and release', () => {
    const info = pickVersionInfo({ source_url: 'https://example.org/fork', release: '0.1.4' })
    expect(info).toEqual({ sourceUrl: 'https://example.org/fork', release: '0.1.4', installer: false })
    expect(versionLabel(info)).toBe('gruitlog 0.1.4')
  })

  it('knows whether the installer is there', () => {
    expect(pickVersionInfo({ installer: true }).installer).toBe(true)
    expect(pickVersionInfo({ installer: 'yes' }).installer).toBe(false)
  })

  it('never links to anything but a web address', () => {
    expect(pickVersionInfo({ source_url: 'javascript:alert(1)' }).sourceUrl).toBe(DEFAULT_SOURCE_URL)
  })

  it('no answer: the name alone; no release: main', () => {
    expect(versionLabel(pickVersionInfo(null))).toBe('gruitlog')
    expect(versionLabel(pickVersionInfo({ release: null }))).toBe('gruitlog main')
  })
})
