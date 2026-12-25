import { Link, useRouterState } from '@tanstack/react-router'
import { Beer, BookOpen, CircleHelp, FileText, LayoutDashboard, List, Package, Search, Server, Settings, Users, Wheat } from 'lucide-react'
import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { useVersionInfo } from '@/shared/version-info'
import { ADMIN_MESSAGES } from '../messages'

const NAV_ITEMS = [
  { key: 'overview', to: '/', icon: LayoutDashboard },
  { key: 'materials', to: '/materials', icon: Wheat },
  { key: 'brews', to: '/brews', icon: Beer },
  { key: 'lots', to: '/lots', icon: Package },
  { key: 'trace', to: '/trace', icon: Search },
  { key: 'reports', to: '/reports', icon: FileText },
  { key: 'recipes', to: '/recipes', icon: BookOpen },
  { key: 'lists', to: '/lists/$list', at: '/lists', icon: List },
  { key: 'users', to: '/users', icon: Users },
  { key: 'settings', to: '/settings', icon: Settings },
  { key: 'help', to: '/help', icon: CircleHelp },
] as const

export function NavMain() {
  const m = useMessages(ADMIN_MESSAGES)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { currentOrg, instanceAdmin } = useOrg()
  const { installer } = useVersionInfo()
  const { setOpenMobile } = useSidebar()
  if (!currentOrg) return null
  return (
    <SidebarGroup>
      <SidebarMenu>
        {NAV_ITEMS.map((item) => (
          <SidebarMenuItem key={item.to}>
            <SidebarMenuButton asChild isActive={item.to === '/' ? pathname === '/' : pathname.startsWith('at' in item ? item.at : item.to)} tooltip={m.nav[item.key]}>
              <Link to={item.to} params={{ list: 'partners' }} onClick={() => setOpenMobile(false)}>
                <item.icon />
                <span>{m.nav[item.key]}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
        {installer && instanceAdmin && (
          // Its own page behind gruitlog-bff, not a screen of the console: a full page load.
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={m.installer}>
              <a href="/installer/">
                <Server />
                <span>{m.installer}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
      </SidebarMenu>
    </SidebarGroup>
  )
}
