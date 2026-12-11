import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { AlertOctagon, RotateCw } from 'lucide-react';
import { buttonClasses } from '../components/ui/buttonStyles.js';

/**
 * Route-level error boundary: shown when a page throws while rendering, instead of a blank
 * screen. Data errors are handled inside pages; this is the last line of defence.
 */
export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : (error?.message ?? 'Unknown error');

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div role="alert" className="max-w-md rounded-xl border border-red-500/30 bg-panel p-6 shadow-2xl shadow-black/40">
        <h1 className="flex items-center gap-2 text-lg font-semibold text-fg">
          <AlertOctagon aria-hidden="true" className="size-5 text-red-300" />
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted">
          This page hit an unexpected error. Your data is safe; try reloading.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-md bg-raised p-2 font-mono text-xs text-muted">
          {message}
        </pre>
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={() => window.location.reload()} className={buttonClasses('primary')}>
            <RotateCw aria-hidden="true" className="size-4" />
            Reload
          </button>
          <Link to="/" reloadDocument className={buttonClasses('ghost')}>
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
