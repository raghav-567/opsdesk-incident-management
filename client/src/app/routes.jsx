import { AppShell } from '../components/layout/AppShell.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { IncidentCreatePage } from '../pages/IncidentCreatePage.jsx';
import { IncidentDetailPage } from '../pages/IncidentDetailPage.jsx';
import { IncidentListPage } from '../pages/IncidentListPage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';
import { RouteError } from './RouteError.jsx';

/** Opt in to React Router v7 behaviour now (silences the v6 future-flag warnings). */
export const routerFuture = {
  v7_relativeSplatPath: true,
  v7_fetcherPersist: true,
  v7_normalizeFormMethod: true,
  v7_partialHydration: true,
  v7_skipActionErrorRevalidation: true,
};
export const providerFuture = { v7_startTransition: true };

export const routes = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'incidents', element: <IncidentListPage /> },
      { path: 'incidents/new', element: <IncidentCreatePage /> },
      { path: 'incidents/:key', element: <IncidentDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
