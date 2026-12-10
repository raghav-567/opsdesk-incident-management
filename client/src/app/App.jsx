import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { createQueryClient } from './queryClient.js';
import { providerFuture, routerFuture, routes } from './routes.jsx';

const router = createBrowserRouter(routes, { future: routerFuture });

export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} future={providerFuture} />
    </QueryClientProvider>
  );
}
