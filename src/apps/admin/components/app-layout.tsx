import { Suspense } from 'react'
import { Outlet } from '@tanstack/react-router'
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarProvider, SidebarRail, SidebarTrigger } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Brand } from '@/shared/brand'
import { Gate } from '@/shared/gate'
import { OrgProvider } from '@/shared/org-context'
import { PracticeBanner } from '@/shared/practice'
import { NewVersionBanner } from '@/shared/reload-when-idle'
import { AppFooter } from './app-footer'
import { DemoBanner } from './demo-banner'
import { FirstBrewery } from './first-brewery'
import { NavMain } from './nav-main'
import { NavUser } from './nav-user'
import { OrgSwitcher } from './org-switcher'

export function AppLayout() {
  return (
    <OrgProvider>
      <TooltipProvider>
        <SidebarProvider>
          <Sidebar collapsible="icon" className="print:hidden">
            <SidebarHeader>
              <OrgSwitcher />
            </SidebarHeader>
            <SidebarContent>
              <NavMain />
            </SidebarContent>
            <SidebarFooter>
              <NavUser />
            </SidebarFooter>
            <SidebarRail />
          </Sidebar>
          <SidebarInset className="min-w-0">
            <header className="flex print:hidden h-14 shrink-0 items-center gap-2 border-b px-4">
              <SidebarTrigger className="-ml-1" />
              <Brand className="ml-auto" />
            </header>
            <div className="min-w-0 flex-1 p-4 sm:p-6 print:p-0">
              <Gate first={<FirstBrewery />}>
                <DemoBanner />
                <PracticeBanner />
                <NewVersionBanner />
                <Suspense fallback={null}>
                  <Outlet />
                </Suspense>
              </Gate>
            </div>
            <AppFooter />
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </OrgProvider>
  )
}
