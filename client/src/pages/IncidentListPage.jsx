import { Link } from 'react-router-dom';
import { FilterX, ShieldCheck, SquarePlus } from 'lucide-react';
import { IncidentFilters } from '../components/incidents/IncidentFilters.jsx';
import { IncidentTable } from '../components/incidents/IncidentTable.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Button } from '../components/ui/Button.jsx';
import { buttonClasses } from '../components/ui/buttonStyles.js';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState, Spinner } from '../components/ui/States.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useIncidents } from '../hooks/useIncidents.js';
import { useUrlFilters } from '../hooks/useUrlFilters.js';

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
        icon={FilterX}
        title="No incidents match these filters"
        message="Try a different search or clear the filters."
        action={
          <Button variant="secondary" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={ShieldCheck}
        title="No incidents yet"
        message="When something breaks, report it here."
        action={
          <Link to="/incidents/new" className={buttonClasses('primary')}>
            Report incident
          </Link>
        }
      />
    );
  } else {
    body = (
      <div
        aria-busy={query.isPlaceholderData || undefined}
        className={`space-y-4 transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}
      >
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
      <PageHeader
        title="Incidents"
        description="Search, filter and triage everything that is or was on fire."
        actions={
          <Link to="/incidents/new" className={buttonClasses('primary')}>
            <SquarePlus aria-hidden="true" className="size-4" />
            Report incident
          </Link>
        }
      />
      <IncidentFilters {...urlFilters} />
      {body}
    </div>
  );
}
