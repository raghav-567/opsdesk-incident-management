import { Link } from 'react-router-dom';
import {
  Last7DaysBars,
  Panel,
  RecentIncidents,
  SeverityBreakdown,
  StatusBreakdown,
  WorkloadList,
} from '../components/dashboard/Panels.jsx';
import { StatCard } from '../components/dashboard/StatCard.jsx';
import { EmptyState, ErrorState, Spinner } from '../components/ui/States.jsx';
import { useDashboardStats } from '../hooks/useDashboardStats.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const formatMttr = (hours) => {
  if (hours == null) return '—';
  return hours < 48 ? `${hours}h` : `${Math.round((hours / 24) * 10) / 10}d`;
};

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const stats = useDashboardStats();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      {stats.isPending ? (
        <Spinner label="Loading dashboard…" className="py-10" />
      ) : stats.isError ? (
        <ErrorState title="Could not load the dashboard" error={stats.error} onRetry={stats.refetch} />
      ) : (
        <DashboardBody s={stats.data} />
      )}
    </div>
  );
}

function DashboardBody({ s }) {
  const unresolved = s.byStatus.Open + s.byStatus.Investigating;
  return (
    <>
      {s.total === 0 ? (
        <EmptyState
          title="No incidents yet"
          message="Report the first one to start tracking."
          action={
            <Link to="/incidents/new" className="text-sm font-medium text-indigo-600 hover:underline">
              Report incident
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Unresolved" value={unresolved} hint={`of ${s.total} total`} to="/incidents?status=Open,Investigating" />
            <StatCard label="Open" value={s.byStatus.Open} to="/incidents?status=Open" />
            <StatCard label="Investigating" value={s.byStatus.Investigating} to="/incidents?status=Investigating" />
            <StatCard
              label="Critical unresolved"
              value={s.openBySeverity.Critical}
              tone="alert"
              to="/incidents?severity=Critical&status=Open,Investigating"
            />
            <StatCard
              label="Mean time to resolve"
              value={formatMttr(s.mttrHours)}
              hint={`${s.resolvedCount} resolved`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="By status">
              <StatusBreakdown byStatus={s.byStatus} />
            </Panel>
            <Panel title="Unresolved by severity">
              <SeverityBreakdown openBySeverity={s.openBySeverity} />
            </Panel>
            <Panel title="Workload">
              <WorkloadList workload={s.workload} />
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <Panel title="Created in the last 7 days">
              <Last7DaysBars days={s.createdLast7Days} />
            </Panel>
            <Panel title="Recent incidents">
              <RecentIncidents incidents={s.recent} />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
