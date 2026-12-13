import { QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../components/ui/toast/ToastProvider.jsx';
import { CurrentUserProvider } from '../context/CurrentUserProvider.jsx';

/** Every app-wide provider, in dependency order. Shared by the app and the tests. */
export function AppProviders({ queryClient, children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <CurrentUserProvider>{children}</CurrentUserProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
