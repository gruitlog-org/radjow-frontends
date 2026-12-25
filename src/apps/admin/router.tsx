import { lazy } from 'react'
import { Navigate, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { AppLayout } from './components/app-layout'

// Every page is its own bundle, loaded when it is first opened.
const OverviewPage = lazy(() => import('./routes/overview'))
const MaterialsPage = lazy(() => import('./routes/materials'))
const MaterialLotPage = lazy(() => import('./routes/material-lot'))
const BrewsPage = lazy(() => import('./routes/brews'))
const BrewPage = lazy(() => import('./routes/brew'))
const LotsPage = lazy(() => import('./routes/lots'))
const FinishedLotPage = lazy(() => import('./routes/finished-lot'))
const TracePage = lazy(() => import('./routes/trace'))
const RecipesPage = lazy(() => import('./routes/recipes'))
const ListsPage = lazy(() => import('./routes/lists'))
const ReportsPage = lazy(() => import('./routes/reports'))
const ReturnsPage = lazy(() => import('./routes/reports/returns'))
const DeclarationsPage = lazy(() => import('./routes/reports/declarations'))
const BaseListPage = lazy(() => import('./routes/reports/base-list'))
const RegistersPage = lazy(() => import('./routes/reports/registers'))
const HelpPage = lazy(() => import('./routes/help'))
const UsersPage = lazy(() => import('./routes/users'))
const SettingsLayout = lazy(() => import('./routes/settings/layout'))
const BreweryPage = lazy(() => import('./routes/settings/brewery'))
const ImportPage = lazy(() => import('./routes/settings/import'))
const BackupPage = lazy(() => import('./routes/settings/backup'))
const PracticePage = lazy(() => import('./routes/settings/practice'))
const PreferencesPage = lazy(() => import('./routes/settings/preferences'))

const rootRoute = createRootRoute({ component: AppLayout, notFoundComponent: () => <Navigate to="/" /> })
const overviewRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: OverviewPage })
const materialsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/materials', component: MaterialsPage })
const materialLotRoute = createRoute({ getParentRoute: () => rootRoute, path: '/materials/$id', component: MaterialLotPage })
const brewsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/brews', component: BrewsPage })
const brewRoute = createRoute({ getParentRoute: () => rootRoute, path: '/brews/$id', component: BrewPage })
const lotsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/lots', component: LotsPage })
const finishedLotRoute = createRoute({ getParentRoute: () => rootRoute, path: '/lots/$id', component: FinishedLotPage })
const traceRoute = createRoute({ getParentRoute: () => rootRoute, path: '/trace', component: TracePage })
const tracedLotRoute = createRoute({ getParentRoute: () => rootRoute, path: '/trace/$side/$id', component: TracePage })
const recipesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/recipes', component: RecipesPage })
const listsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/lists/$list', component: ListsPage })
const reportsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports', component: ReportsPage })
const returnsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/returns', component: ReturnsPage })
const declarationsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/declarations', component: DeclarationsPage })
const baseListRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/base-list', component: BaseListPage })
const registersRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports/registers/$side', component: RegistersPage })
const helpRoute = createRoute({ getParentRoute: () => rootRoute, path: '/help', component: HelpPage })
const usersRoute = createRoute({ getParentRoute: () => rootRoute, path: '/users', component: UsersPage })
const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: SettingsLayout })
const settingsIndexRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/', component: () => <Navigate to="/settings/brewery" /> })
const breweryRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/brewery', component: BreweryPage })
const importRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/import', component: ImportPage })
const backupRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/backup', component: BackupPage })
const practiceRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/practice', component: PracticePage })
const preferencesRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/preferences', component: PreferencesPage })

const routeTree = rootRoute.addChildren([
  overviewRoute,
  materialsRoute,
  materialLotRoute,
  brewsRoute,
  brewRoute,
  lotsRoute,
  finishedLotRoute,
  traceRoute,
  tracedLotRoute,
  recipesRoute,
  listsRoute,
  reportsRoute,
  returnsRoute,
  declarationsRoute,
  registersRoute,
  baseListRoute,
  helpRoute,
  usersRoute,
  settingsRoute.addChildren([settingsIndexRoute, breweryRoute, importRoute, backupRoute, practiceRoute, preferencesRoute]),
])

// Built, the console is at gruitlog-bff's /console; `npm run dev` serves this
// screen by itself, at the root.
export const router = createRouter({ routeTree, basepath: import.meta.env.PROD ? '/console' : '/' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
