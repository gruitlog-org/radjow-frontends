import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { createOrganization, getMemberships, type Membership } from './api'
import type { Locale } from './i18n'

// Which brewery the screen is about: the one picked last, else the first.
// An installation normally has just one.
const STORAGE_KEY = 'gruitlog-current-org'

function storedId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

interface OrgState {
  orgs: Membership[]
  canCreate: boolean
  // One of the installation's own admins: the console offers them the installer.
  instanceAdmin: boolean
  // Only in the public demo: where to get a gruitlog of one's own.
  installUrl: string | null
}

interface OrgContextValue extends OrgState {
  currentOrg: Membership | null
  // Null until the first answer: neither "no brewery" nor "a member of nothing".
  ready: boolean
  error: string | null
  setCurrentOrgId: (id: string) => void
  addOrg: (name: string, locale: Locale) => Promise<void>
  reload: () => Promise<void>
}

const OrgContext = createContext<OrgContextValue | null>(null)

export function OrgProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OrgState | null>(null)
  const [currentId, setCurrentId] = useState(storedId)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const { memberships, canCreateOrganization, instanceAdmin, installUrl = null } = await getMemberships()
      setState({ orgs: memberships, canCreate: canCreateOrganization, instanceAdmin, installUrl })
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  function setCurrentOrgId(id: string) {
    setCurrentId(id)
    try {
      localStorage.setItem(STORAGE_KEY, id)
    } catch {
      // Not remembered: the screen still switches.
    }
  }

  async function addOrg(name: string, locale: Locale) {
    const org = await createOrganization(name, locale)
    setCurrentOrgId(org.id)
    await reload()
  }

  const orgs = state?.orgs ?? []
  const currentOrg = orgs.find((o) => o.id === currentId) ?? orgs[0] ?? null
  return (
    <OrgContext.Provider value={{ orgs, canCreate: state?.canCreate ?? false, instanceAdmin: state?.instanceAdmin ?? false, installUrl: state?.installUrl ?? null, currentOrg, ready: state !== null, error, setCurrentOrgId, addOrg, reload }}>
      {children}
    </OrgContext.Provider>
  )
}

export function useOrg(): OrgContextValue {
  const ctx = useContext(OrgContext)
  if (!ctx) throw new Error('useOrg must be used within OrgProvider')
  return ctx
}
