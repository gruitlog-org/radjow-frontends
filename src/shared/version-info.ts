import { useEffect, useState } from 'react'
import { DEFAULT_SOURCE_URL, PRODUCT_NAME } from './product'

// gruitlog is AGPL-3.0-or-later: an installation offers its users the source
// of what it runs (section 13). gruitlog-bff's public /version tells where
// (its SOURCE_URL setting, so a modified installation points to its own
// fork), and which release runs.
export interface VersionInfo {
  sourceUrl: string
  // "0.1.4"; null: straight from the repos; undefined: not known (yet).
  release?: string | null
  // gruitlog-installer is behind this installation, at /installer/.
  installer?: boolean
}

export function pickVersionInfo(body: unknown): VersionInfo {
  if (!body || typeof body !== 'object') return { sourceUrl: DEFAULT_SOURCE_URL }
  const { source_url: url, release, installer } = body as { source_url?: unknown; release?: unknown; installer?: unknown }
  return {
    sourceUrl: typeof url === 'string' && /^https?:\/\//.test(url) ? url : DEFAULT_SOURCE_URL,
    release: typeof release === 'string' && /^[0-9A-Za-z.+-]{1,40}$/.test(release) ? release : null,
    installer: installer === true,
  }
}

export function versionLabel({ release }: VersionInfo): string {
  return release === undefined ? PRODUCT_NAME : `${PRODUCT_NAME} ${release ?? 'main'}`
}

export function useVersionInfo(): VersionInfo {
  const [info, setInfo] = useState<VersionInfo>({ sourceUrl: DEFAULT_SOURCE_URL })
  useEffect(() => {
    let cancelled = false
    fetch('/version')
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => !cancelled && setInfo(pickVersionInfo(body)))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return info
}
