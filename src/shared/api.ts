// Client for what gruitlog-bff serves: /whoami and /api/organizations (which
// it passes on to gruitlog-backend). Same site, so the session cookie goes
// along by itself.
import { apiErrorText } from './api-errors'
import type { Locale } from './i18n'

async function send(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new Error(apiErrorText({ code: 'unreachable' }, ''))
  }
}

async function read<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null)
  if (res.status === 401) throw new Error(apiErrorText({ code: 'signed_out' }, ''))
  if (!res.ok) throw new Error(apiErrorText(data, `status ${res.status}`))
  return data as T
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return read<T>(await send(`/api/organizations${path}`, { method, ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }))
}
// Anything under one brewery.
export const orgRequest = <T>(org: string, path: string, method = 'GET', body?: unknown) => request<T>(`/${encodeURIComponent(org)}/${path}`, method, body)
const at = (id: string) => `/${encodeURIComponent(id)}`

export interface Whoami {
  sub: string
  email: string
  name: string
}
export const whoami = async (): Promise<Whoami> => read(await send('/whoami'))

export type Role = 'admin' | 'brewer' | 'viewer'

// The breweries this person belongs to, with their role in each.
export interface Membership {
  id: string
  name: string
  locale: Locale
  role: Role
  // Only in the public demo: when this brewery is deleted.
  demoExpiresAt?: string | null
  // Trying it out: nothing counts yet (shared/practice.tsx).
  practising?: boolean
  // A copy to practise in, and of which brewery.
  copyOf?: string | null
}
export const getMemberships = () => request<{ memberships: Membership[]; canCreateOrganization: boolean; instanceAdmin: boolean; installUrl?: string | null }>('/memberships')

export type PaymentMode = 'immediate' | 'periodic'

export interface Organization {
  id: string
  name: string
  locale: Locale
  address: string | null
  warehousekeeperNo: string | null
  warehouseNo: string | null
  paymentMode: PaymentMode
  practising: boolean
  // The day it started for real.
  startedOn: string | null
  copyOf: string | null
  createdAt: string
}
export type OrganizationChange = Partial<Omit<Organization, 'id' | 'createdAt' | 'practising' | 'startedOn' | 'copyOf'>>
export const createOrganization = (name: string, locale: Locale) => request<Organization>('', 'POST', { name, locale })
export const getOrganization = (id: string) => request<Organization>(at(id))
export const updateOrganization = (id: string, change: OrganizationChange) => request<Organization>(at(id), 'PATCH', change)

export interface Member {
  id: string
  email: string
  role: Role
  status: 'pending' | 'active'
  invitedAt: string
  acceptedAt: string | null
  you: boolean
}
export const listMembers = (orgId: string) => request<Member[]>(`${at(orgId)}/members`)
export const inviteMember = (orgId: string, email: string, role: Role) => request<Member & { loginUrl: string; mailed: boolean }>(`${at(orgId)}/members`, 'POST', { email, role })
export const mailInvitation = (orgId: string, id: string) => request<{ mailed: boolean }>(`${at(orgId)}/members${at(id)}/mail`, 'POST', {})
export const updateMemberRole = (orgId: string, id: string, role: Role) => request<Member>(`${at(orgId)}/members${at(id)}`, 'PATCH', { role })
export const removeMember = (orgId: string, id: string) => request<{ ok: true }>(`${at(orgId)}/members${at(id)}`, 'DELETE')
