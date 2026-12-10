import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { routes as appRoutes, providerFuture, routerFuture } from '../app/routes.jsx';

/** Renders the app's routes (or custom ones) at `path` with a fresh, non-retrying query client. */
export function renderWithProviders({ path = '/', routes = appRoutes } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path], future: routerFuture });
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} future={providerFuture} />
    </QueryClientProvider>,
  );
  return { ...utils, router, queryClient };
}
