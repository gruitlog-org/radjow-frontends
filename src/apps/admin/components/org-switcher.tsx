import { useState } from 'react'
import { ChevronsUpDown, Factory, Plus } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { ADMIN_MESSAGES } from '../messages'
import { BreweryForm } from './brewery-form'

// The brewery at the top of the sidebar. A menu only when there is something
// to choose: an installation normally has one brewery.
export function OrgSwitcher() {
  const m = useMessages(ADMIN_MESSAGES)
  const { isMobile } = useSidebar()
  const { orgs, currentOrg, canCreate, setCurrentOrgId } = useOrg()
  const [creating, setCreating] = useState(false)
  if (!currentOrg) return null

  const brewery = (
    <>
      <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-amber-600 text-white">
        <Factory className="size-4" aria-hidden="true" />
      </span>
      <span className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-semibold">{currentOrg.name}</span>
        <span className="truncate text-xs text-muted-foreground">{m.roles[currentOrg.role]}</span>
      </span>
    </>
  )
  if (orgs.length === 1 && !canCreate) return <div className="flex items-center gap-2 p-2 group-data-[collapsible=icon]:p-0">{brewery}</div>

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg">
              {brewery}
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-56" align="start" side={isMobile ? 'bottom' : 'right'}>
            {orgs.map((org) => (
              <DropdownMenuItem key={org.id} onSelect={() => setCurrentOrgId(org.id)}>
                {org.name}
              </DropdownMenuItem>
            ))}
            {canCreate && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setCreating(true)}>
                  <Plus />
                  {m.addBrewery}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.addBrewery}</DialogTitle>
            <DialogDescription>{m.firstText}</DialogDescription>
          </DialogHeader>
          <BreweryForm onCreated={() => setCreating(false)} />
        </DialogContent>
      </Dialog>
    </SidebarMenu>
  )
}
