import { useMemo } from 'react'
import { useOrg } from '@/shared/org-context'
import { useAsync } from '@/shared/use-async'
import { registerApi, type RegisterApi } from './api'

// The current brewery's register, and whether this person may record in it.
export function useRegister(): { api: RegisterApi; mayRecord: boolean } {
  const { currentOrg } = useOrg()
  const id = currentOrg!.id
  return { api: useMemo(() => registerApi(id), [id]), mayRecord: currentOrg!.role !== 'viewer' }
}

// Something from it, loaded when the screen opens and again after `reload`.
export function useLoaded<T>(load: (api: RegisterApi) => Promise<T>, deps: unknown[] = []) {
  const { api } = useRegister()
  return useAsync(() => load(api), [api, ...deps])
}
