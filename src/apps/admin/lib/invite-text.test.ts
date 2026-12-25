import { describe, expect, it } from 'vitest'
import { inviteText } from './invite-text'

describe('the invitation', () => {
  const p = { brewery: 'De Proef', role: 'brewer', email: 'bram@brouwerij.test', url: 'https://gruitlog.example/console' } as const

  it('says where, as what, and with which address', () => {
    expect(inviteText({ ...p, locale: 'nl' })).toBe('Je bent uitgenodigd bij De Proef op gruitlog, als brouwer.\n\nMeld je aan met het e-mailadres bram@brouwerij.test:\nhttps://gruitlog.example/console')
  })

  it('in the brewery’s language', () => {
    expect(inviteText({ ...p, locale: 'fr' })).toContain('comme brasseur')
    expect(inviteText({ ...p, locale: 'en' })).toContain('as a brewer')
  })
})
