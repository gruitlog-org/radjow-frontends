// Every page: never machine-translated. The screens come in nl, fr and en
// already, and a browser translating behind React's back breaks them.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { LINK, LINKING, version } from './app-icons.mjs'
import { describe, expect, it } from 'vitest'

const root = path.resolve(import.meta.dirname, '..')

describe('the pages', () => {
  it.each(readdirSync(root).filter((f) => f.endsWith('.html')))('%s is never machine-translated', (page) => {
    const html = readFileSync(path.join(root, page), 'utf8')
    expect(html).toMatch(/<html lang="nl" translate="no">/)
    expect(html).toContain('<meta name="google" content="notranslate" />')
  })
})

describe('the icons', () => {
  it.each(LINKING)('%s links to them as they are now, not as a phone kept them', async (file) => {
    const links = [...readFileSync(path.join(root, file), 'utf8').matchAll(LINK)]
    expect(links.length).toBeGreaterThan(0)
    for (const [found, link] of links) expect(found).toBe(`${link}?v=${await version(link)}`)
  })
})
