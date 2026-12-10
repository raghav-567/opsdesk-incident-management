import { Link } from 'react-router-dom';
import { IncidentFilters } from '../components/incidents/IncidentFilters.jsx';
import { IncidentTable } from '../components/incidents/IncidentTable.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState, Spinner } from '../components/ui/States.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useIncidents } from '../hooks/useIncidents.js';
import { useUrlFilters } from '../hooks/useUrlFilters.js';

const linkButton =
  'inline-flex items-center rounded-md bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500';

export function IncidentListPage() {
  useDocumentTitle('Incidents');
  const urlFilters = useUrlFilters();
  const { filters, setFilters, clearFilters, isFiltered } = urlFilters;
  const query = useIncidents(filters);
  const incidents = query.data?.data ?? [];
  const meta = query.data?.meta;

  let body;
  if (query.isPending) {
    body = <Spinner label="Loading incidents…" className="py-10" />;
  } else if (query.isError) {
    body = (
      <ErrorState title="Could not load incidents" error={query.error} onRetry={query.refetch} />
    );
  } else if (!incidents.length) {
    body = isFiltered ? (
      <EmptyState
        title="No incidents match these filters"
        message="Try a different search or clear the filters."
        action={
          <button type="button" onClick={clearFilters} className="text-sm text-indigo-600 hover:underline">
            Clear filters
          </button>
        }
      />
    ) : (
      <EmptyState
        title="No incidents yet"
        message="When something breaks, report it here."
        action={
          <Link to="/incidents/new" className={linkButton}>
            Report incident
          </Link>
        }
      />
    );
  } else {
    body = (
      <div className={`space-y-4 transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
        <IncidentTable incidents={incidents} />
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          onPageChange={(page) => setFilters({ page })}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Incidents</h1>
        <Link to="/incidents/new" className={linkButton}>
          Report incident
        </Link>
      </div>
      <IncidentFilters {...urlFilters} />
      {body}
    </div>
  );
}
