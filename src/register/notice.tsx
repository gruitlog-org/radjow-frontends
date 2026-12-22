import { useState } from 'react'
import { Check } from 'lucide-react'

// "Recorded", until the next one. Read out by a screen reader as well.
export function useNotice(): [string | null, (notice: string) => void] {
  const [notice, setNotice] = useState<string | null>(null)
  return [notice, setNotice]
}
export function Notice({ text }: { text: string | null }) {
  return (
    <div role="status">
      {text && (
        <p className="flex items-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-600/10 px-3 py-2 text-sm font-medium">
          <Check className="size-4 shrink-0" aria-hidden="true" />
          {text}
        </p>
      )}
    </div>
  )
}
export const LoadError = ({ error }: { error: string | null }) =>
  error && (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )
