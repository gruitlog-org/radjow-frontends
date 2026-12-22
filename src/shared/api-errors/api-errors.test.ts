import { describe, expect, it } from 'vitest'
import { API_ERROR_MESSAGES, apiErrorText } from '.'

describe('the backend’s errors, in the screen’s language', () => {
  it('by code, with its values filled in', () => {
    const body = { error: 'nl', code: 'text_too_long', params: { max: 200 } }
    expect(apiErrorText(body, '?', 'nl')).toBe('Deze tekst is te lang (hoogstens 200 tekens)')
    expect(apiErrorText(body, '?', 'fr')).toBe('Ce texte est trop long (200 caractères au maximum)')
  })

  it('an unknown code: the backend’s own text, else the fallback', () => {
    expect(apiErrorText({ error: 'Iets nieuws', code: 'brand_new' }, '?', 'fr')).toBe('Iets nieuws')
    expect(apiErrorText({ code: 'toString' }, 'status 500', 'nl')).toBe('status 500')
    expect(apiErrorText(null, 'status 500', 'nl')).toBe('status 500')
  })

  it('every language keeps the placeholders', () => {
    const holes = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort()
    for (const [code, text] of Object.entries(API_ERROR_MESSAGES.nl)) {
      for (const locale of ['fr', 'en'] as const) expect(holes(API_ERROR_MESSAGES[locale][code as keyof typeof API_ERROR_MESSAGES.nl]), `${locale} ${code}`).toEqual(holes(text))
    }
  })
})
