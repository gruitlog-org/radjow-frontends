import { Link, Outlet } from '@tanstack/react-router'
import { useMessages } from '@/shared/i18n'
import { useOrg } from '@/shared/org-context'
import { PageTitle } from '../../components/page-title'
import { ADMIN_MESSAGES } from '../../messages'

const SETTINGS_NAV = [
  { key: 'brewery', to: '/settings/brewery' },
  { key: 'import', to: '/settings/import' },
  { key: 'backup', to: '/settings/backup' },
  { key: 'practice', to: '/settings/practice' },
  { key: 'preferences', to: '/settings/preferences' },
] as const

export default function SettingsLayout() {
  const m = useMessages(ADMIN_MESSAGES)
  const org = useOrg().currentOrg
  const demo = Boolean(org?.demoExpiresAt)
  // Started for real: practising is what the lab is for.
  const lab = !org?.practising || Boolean(org.copyOf)
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={m.nav.settings} />
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
        <nav className="flex shrink-0 gap-1 overflow-x-auto lg:w-48 lg:flex-col">
          {SETTINGS_NAV.filter((item) => !demo || item.key !== 'practice').map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-md px-3 py-2 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-accent-foreground"
            >
              {m.settingsNav[item.key === 'practice' && lab ? 'lab' : item.key]}
            </Link>
          ))}
        </nav>
        <div className="max-w-xl min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
