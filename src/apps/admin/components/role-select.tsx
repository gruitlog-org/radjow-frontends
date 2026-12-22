import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Role } from '@/shared/api'
import { useMessages } from '@/shared/i18n'
import { ADMIN_MESSAGES } from '../messages'
import { ROLES } from '../lib/roles'

export function RoleSelect({ id, value, onChange }: { id: string; value: Role; onChange: (role: Role) => void }) {
  const m = useMessages(ADMIN_MESSAGES)
  return (
    <div className="grid gap-2">
      <Select value={value} onValueChange={(v) => onChange(v as Role)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((role) => (
            <SelectItem key={role} value={role}>
              {m.roles[role]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-sm text-muted-foreground">{m.roleHints[value]}</p>
    </div>
  )
}
