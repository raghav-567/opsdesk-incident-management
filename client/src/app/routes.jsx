import { AppShell } from '../components/layout/AppShell.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { IncidentCreatePage } from '../pages/IncidentCreatePage.jsx';
import { IncidentDetailPage } from '../pages/IncidentDetailPage.jsx';
import { IncidentListPage } from '../pages/IncidentListPage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';
import { TeamPage } from '../pages/TeamPage.jsx';
import { RouteError } from './RouteError.jsx';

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
      { path: 'team', element: <TeamPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
