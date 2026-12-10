import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div role="alert" className="max-w-md rounded-lg border border-red-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-600">
          This page hit an unexpected error. Your data is safe; try reloading.
        </p>
        <pre className="mt-3 overflow-x-auto rounded bg-slate-100 p-2 text-xs text-slate-700">
          {message}
        </pre>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Reload
          </button>
          <Link to="/" reloadDocument className="px-3 py-2 text-sm text-indigo-600 hover:underline">
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
