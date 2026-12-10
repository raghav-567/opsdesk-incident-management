import { useState } from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { AppProviders } from './AppProviders.jsx';
import { createQueryClient } from './queryClient.js';
import { providerFuture, routerFuture, routes } from './routes.jsx';

const router = createBrowserRouter(routes, { future: routerFuture });

export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} future={providerFuture} />
    </AppProviders>
  );
}
