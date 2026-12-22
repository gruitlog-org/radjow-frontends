import { currentLocale, type Locale, type Messages } from '../i18n'
import en from './en'
import fr from './fr'
import nl, { type ApiErrorCode, type ApiErrorMessages } from './nl'

export const API_ERROR_MESSAGES: Messages<ApiErrorMessages> = { nl, fr, en }

interface ApiErrorBody {
  error?: unknown
  code?: unknown
  params?: unknown
}

// The backend's error in the screen's language: by its `code` (and the
// values it filled in, `params`); an unknown code falls back to the
// backend's own text, then to `fallback`.
export function apiErrorText(body: ApiErrorBody | null | undefined, fallback: string, locale: Locale = currentLocale()): string {
  const code = body?.code
  if (typeof code !== 'string' || !Object.hasOwn(nl, code)) return typeof body?.error === 'string' && body.error ? body.error : fallback
  const params = (body?.params && typeof body.params === 'object' ? body.params : {}) as Record<string, unknown>
  return API_ERROR_MESSAGES[locale][code as ApiErrorCode].replace(/\{(\w+)\}/g, (whole, name: string) => (params[name] === undefined ? whole : String(params[name])))
}
