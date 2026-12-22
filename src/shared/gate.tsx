import type { ReactNode } from 'react'
import { UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { whoami } from './api'
import { GATE_MESSAGES } from './gate-messages'
import { useMessages } from './i18n'
import { useOrg } from './org-context'
import { useAsync } from './use-async'

export const signOut = () => window.location.assign('/logout')

// Shows its children to a member of a brewery only. Someone who may still
// create the first one gets `first`; someone else is told why there is nothing.
export function Gate({ first, children }: { first: ReactNode; children: ReactNode }) {
  const m = useMessages(GATE_MESSAGES)
  const { ready, error, currentOrg, canCreate, reload } = useOrg()
  if (error && !ready) {
    return (
      <div role="alert" className="mx-auto mt-10 grid max-w-md justify-items-start gap-3">
        <p className="font-medium">{m.loadFailed}</p>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={() => void reload()}>
          {m.retry}
        </Button>
      </div>
    )
  }
  if (!ready) return null
  if (currentOrg) return children
  return canCreate ? first : <NoMembership />
}

function NoMembership() {
  const m = useMessages(GATE_MESSAGES)
  const { data: me } = useAsync(whoami, [])
  return (
    <Card className="mx-auto mt-10 max-w-md" data-testid="no-membership">
      <CardHeader>
        <UserX className="mb-2 size-6" aria-hidden="true" />
        <CardTitle>{m.noMembershipTitle}</CardTitle>
        {me && <CardDescription>{m.noMembershipText(me.email)}</CardDescription>}
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm text-muted-foreground">{m.noMembershipHint}</p>
        <Button variant="outline" onClick={signOut}>
          {m.signOut}
        </Button>
      </CardContent>
    </Card>
  )
}
