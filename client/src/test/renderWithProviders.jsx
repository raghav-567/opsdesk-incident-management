import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { AppProviders } from '../app/AppProviders.jsx';
import { routes as appRoutes, providerFuture, routerFuture } from '../app/routes.jsx';

/** Renders the app's routes (or custom ones) at `path` with all providers and no retries. */
export function renderWithProviders({ path = '/', routes = appRoutes } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path], future: routerFuture });
  const utils = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} future={providerFuture} />
    </AppProviders>,
  );
  return { ...utils, router, queryClient };
}
