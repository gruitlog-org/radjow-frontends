import { useState } from 'react'
import { Copy, UserPlus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { inviteMember, listMembers, mailInvitation, removeMember, updateMemberRole, type Member, type Role } from '@/shared/api'
import { useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { useAsync } from '@/shared/use-async'
import { PageTitle } from '../components/page-title'
import { RoleSelect } from '../components/role-select'
import { RowActions } from '../components/row-actions'
import { inviteText } from '../lib/invite-text'
import { ROLES } from '../lib/roles'
import { ADMIN_MESSAGES } from '../messages'

const message = (err: unknown) => (err instanceof Error ? err.message : String(err))

export default function UsersPage() {
  const m = useMessages(ADMIN_MESSAGES)
  const org = useOrg().currentOrg!
  const admin = org.role === 'admin'
  const { data: members, error, reload } = useAsync(() => listMembers(org.id), [org.id])
  const [actionError, setActionError] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const [removing, setRemoving] = useState<Member | null>(null)
  const [share, setShare] = useState<{ id: string; email: string; text: string; mailed: boolean | null } | null>(null)

  const showInvite = (member: Pick<Member, 'id' | 'email' | 'role'>, mailed: boolean | null = null, url = `${window.location.origin}/console`) =>
    setShare({ id: member.id, mailed, email: member.email, text: inviteText({ brewery: org.name, role: member.role, email: member.email, url, locale: org.locale }) })

  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
    } catch (err) {
      setActionError(message(err))
    }
    reload()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={m.nav.users} subtitle={m.users.subtitle(org.name)} />
        {admin && (
          <Button onClick={() => setInviting(true)}>
            <UserPlus />
            {m.users.invite}
          </Button>
        )}
      </div>

      {(actionError ?? error) && (
        <p role="alert" className="text-sm text-destructive">
          {actionError ?? error}
        </p>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{m.users.email}</TableHead>
            <TableHead>{m.users.role}</TableHead>
            <TableHead>{m.users.status}</TableHead>
            <TableHead className="w-24" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {members?.map((member) => (
            <TableRow key={member.id}>
              <TableCell className="font-medium">{member.email}</TableCell>
              <TableCell>{m.roles[member.role]}</TableCell>
              <TableCell>
                <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>{m.users[member.status]}</Badge>
              </TableCell>
              <TableCell className="text-right">
                {member.you ? (
                  <span className="text-sm text-muted-foreground">{m.users.you}</span>
                ) : (
                  admin && (
                    <RowActions
                      name={member.email}
                      actions={[
                        member.status === 'pending' && { label: m.users.showInvite, onSelect: () => showInvite(member) },
                        ...ROLES.filter((role) => role !== member.role).map((role) => ({ label: m.users.changeRole(m.roles[role]), onSelect: () => void run(() => updateMemberRole(org.id, member.id, role)) })),
                        { label: m.remove, destructive: true, onSelect: () => setRemoving(member) },
                      ]}
                    />
                  )
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent>
          <InviteForm
            orgId={org.id}
            onInvited={(member) => {
              setInviting(false)
              reload()
              showInvite(member, member.mailed, member.loginUrl)
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.users.removeTitle}</DialogTitle>
            <DialogDescription>{removing && m.users.removeText(removing.email)}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoving(null)}>
              {m.cancel}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const { id } = removing!
                setRemoving(null)
                void run(() => removeMember(org.id, id))
              }}
            >
              {m.remove}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={share !== null} onOpenChange={(open) => !open && setShare(null)}>
        <DialogContent>{share && <ShareInvite {...share} orgId={org.id} onClose={() => setShare(null)} />}</DialogContent>
      </Dialog>
    </div>
  )
}

function InviteForm({ orgId, onInvited }: { orgId: string; onInvited: (member: Member & { loginUrl: string; mailed: boolean }) => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('brewer')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function invite(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onInvited(await inviteMember(orgId, email.trim(), role))
    } catch (err) {
      setError(message(err))
      setBusy(false)
    }
  }

  return (
    // noValidate: the backend's own words, in the screen's language.
    <form className="grid gap-4" onSubmit={invite} noValidate>
      <DialogHeader>
        <DialogTitle>{m.users.invite}</DialogTitle>
        <DialogDescription>{m.users.inviteHint}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="invite-email">{m.users.email}</Label>
        <Input id="invite-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="invite-role">{m.users.role}</Label>
        <RoleSelect id="invite-role" value={role} onChange={setRole} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="submit" disabled={busy || !email.trim()}>
          {busy ? m.busy : m.users.invite}
        </Button>
      </DialogFooter>
    </form>
  )
}

// `mailed`: null when it is only shown again.
function ShareInvite({ orgId, id, email, text, mailed: before, onClose }: { orgId: string; id: string; email: string; text: string; mailed: boolean | null; onClose: () => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  const [copied, setCopied] = useState(false)
  const [mailed, setMailed] = useState(before)
  const [failed, setFailed] = useState<string | null>(null)

  async function mail() {
    setFailed(null)
    try {
      const sent = (await mailInvitation(orgId, id)).mailed
      setMailed(sent)
      if (!sent) setFailed(m.users.notMailed)
    } catch (err) {
      setFailed(message(err))
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // No clipboard here: the text can still be selected in the box.
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{mailed ? m.users.mailedTitle : m.users.shareTitle}</DialogTitle>
        <DialogDescription>{mailed ? m.users.mailedText(email) : m.users.shareText(email)}</DialogDescription>
      </DialogHeader>
      <textarea
        readOnly
        rows={5}
        aria-label={m.users.shareTitle}
        value={text}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {failed}
        </p>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {m.close}
        </Button>
        {mailed === null && (
          <Button variant="outline" onClick={() => void mail()}>
            {m.users.mailIt}
          </Button>
        )}
        <Button onClick={copy}>
          <Copy />
          {copied ? m.users.copied : m.users.copy}
        </Button>
      </DialogFooter>
    </>
  )
}
