// gruitlog-bff and gruitlog-backend, as far as the screens see them, answered
// inside the browser: every test starts with its own installation.
import { test as base, expect, type Page } from '@playwright/test'
import { guardCsp } from './csp-guard'
import type { Member, Organization, Role } from '../src/shared/api'

export interface Installation {
  org: Organization | null
  role: Role
  canCreate: boolean
  // The installation has its installer, and this person is one of its admins.
  installer: boolean
  members: Member[]
  demoExpiresAt?: string
  // What was sent to start for real.
  started?: unknown
}

export const brewery: Organization = { id: 'org-1', name: 'Brouwerij De Proef', locale: 'nl', address: null, warehousekeeperNo: null, warehouseNo: null, paymentMode: 'immediate', practising: false, startedOn: null, copyOf: null, createdAt: '2027-01-01T00:00:00.000Z' }
const member = (id: string, email: string, role: Role, status: Member['status'], you = false): Member => ({ id, email, role, status, you, invitedAt: '2027-01-01T00:00:00.000Z', acceptedAt: null })

export function installation(over: Partial<Installation> = {}): Installation {
  return { org: { ...brewery }, role: 'admin', canCreate: false, installer: false, members: [member('m1', 'an@brouwerij.test', over.role ?? 'admin', 'active', true)], ...over }
}

export async function serve(page: Page, state: Installation) {
  // The addresses gruitlog-bff gives the screens.
  await page.route(/\/console(\/|$)/, async (route) => route.fulfill({ response: await route.fetch({ url: new URL('/admin.html', route.request().url()).href }) }))
  await page.route(/^[^/]*\/\/[^/]+\/$/, async (route) => route.fulfill({ response: await route.fetch({ url: new URL('/brew.html', route.request().url()).href }) }))
  await page.route('**/version', (route) => route.fulfill({ json: { release: '0.1.0', source_url: 'https://github.com/gruitlog-org', installer: state.installer } }))
  await page.route('**/whoami', (route) => route.fulfill({ json: { sub: 'an', name: 'An Brouwer', email: 'an@brouwerij.test' } }))
  await page.route(/\/api\/organizations(\/|$)/, async (route) => {
    const request = route.request()
    const { status, body } = answer(request.method(), request.url(), () => request.postDataJSON())
    await route.fulfill({ status, json: body })
  })

  function answer(method: string, url: string, input: () => Record<string, string>): { status: number; body: unknown } {
    const path = new URL(url).pathname.replace('/api/organizations', '')
    const ok = (body: unknown, status = 200) => ({ status, body })
    if (path === '/memberships') return ok({ memberships: state.org ? [{ id: state.org.id, name: state.org.name, locale: state.org.locale, role: state.role, demoExpiresAt: state.demoExpiresAt ?? null, practising: state.org.practising }] : [], canCreateOrganization: state.canCreate, instanceAdmin: state.installer, ...(state.demoExpiresAt ? { installUrl: 'https://gruitlog.example' } : {}) })
    if (path === '' && method === 'POST') {
      state.org = { ...brewery, name: input().name }
      state.canCreate = false
      return ok(state.org, 201)
    }
    if (path === '/org-1') {
      if (method === 'PATCH') Object.assign(state.org!, input())
      return ok(state.org)
    }
    if (path === '/org-1/members' && method === 'GET') return ok(state.members)
    if (path === '/org-1/members') {
      const { email, role } = input()
      if (state.members.some((m) => m.email === email)) return ok({ error: 'al lid', code: 'already_member' }, 409)
      const added = member(`m${state.members.length + 1}`, email, role as Role, 'pending')
      state.members.push(added)
      return ok({ ...added, loginUrl: 'https://gruitlog.example/console', mailed: false }, 201)
    }
    // The register is empty here; what it does is tested for real in e2e-full/.
    if (method === 'GET' && /^\/org-1\/(partners|materials|formats|vessels|recipes|material-lots|brews|lots)$/.test(path)) return ok([])
    if (path === '/org-1/backup') return ok({ lastBackupAt: null, firstBrewNo: 1, tables: [{ name: 'brews', columns: [], rows: state.org!.practising ? 3 : 0 }] })
    if (path === '/org-1/practice/start') {
      Object.assign(state.org!, { practising: false, startedOn: '2027-01-05' })
      state.started = input()
      return ok({ ok: true })
    }
    if (path === '/org-1/mail') return ok({ offered: false, on: false, address: 'an@brouwerij.test' })
    if (path === '/org-1/practice/copy') return ok({ id: null })
    if (path === '/org-1/push') return ok({ publicKey: null })
    if (path === '/org-1/tasks') return ok({ today: '2026-12-22', tasks: state.org?.address && state.org.warehousekeeperNo && state.org.warehouseNo ? [] : [{ kind: 'details', due: null, about: {}, target: null }] })
    const id = path.match(/^\/org-1\/members\/(\w+)$/)?.[1]
    const found = state.members.find((m) => m.id === id)
    if (!found) return ok({ error: 'Not found' }, 404)
    if (method === 'DELETE') state.members = state.members.filter((m) => m !== found)
    else found.role = input().role as Role
    return ok(method === 'DELETE' ? { ok: true } : found)
  }
}

export const test = base.extend<{ policy: void }>({
  policy: [
    async ({ context }, use) => {
      const violations = guardCsp(context)
      await use()
      expect(violations()).toEqual([])
    },
    { auto: true },
  ],
})
export { expect }
