import { Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button.jsx';
import { describeError } from './describeError.js';

export function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex items-center gap-2 text-sm text-muted ${className}`}>
      <Loader2 aria-hidden="true" className="size-4 animate-spin text-accent" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, message, action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong bg-panel/50 px-6 py-12 text-center">
      <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-raised text-subtle">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p className="font-medium text-fg">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/**
 * Error panel; database-down and server-unreachable errors get specific wording.
 * `retrying`: the query is still retrying in the background, so say so instead of offering
 * a button that would race the automatic retry.
 */
export function ErrorState({ error, title = 'Something went wrong', onRetry, retrying = false }) {
  const { icon: Icon, title: heading, message } = describeError(error, title);
  return (
    <div role="alert" className="flex gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-5 py-4">
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-300" />
      <div className="min-w-0">
        <p className="font-medium text-red-200">{heading}</p>
        <p className="mt-1 text-sm text-red-200/80">{message}</p>
        {retrying ? (
          <p className="mt-3 flex items-center gap-2 text-xs text-red-200/80">
            <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
            Retrying automatically…
          </p>
        ) : (
          onRetry && (
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              className="mt-3"
              onClick={() => onRetry()}
            >
              Try again
            </Button>
          )
        )}
      </div>
    </div>
  );
}

/**
 * Loading/error states for a TanStack query. While the first load is still retrying after a
 * failure (e.g. 503 DATABASE_UNAVAILABLE), shows the reason right away instead of a silent
 * spinner. Returns null once data is available, so the caller renders it.
 */
export function QueryStatus({ query, loadingLabel, errorTitle, className = '' }) {
  if (query.isPending) {
    return query.failureReason ? (
      <ErrorState title={errorTitle} error={query.failureReason} retrying />
    ) : (
      <Spinner label={loadingLabel} className={className} />
    );
  }
  if (query.isError) {
    return <ErrorState title={errorTitle} error={query.error} onRetry={query.refetch} />;
  }
  return null;
}
