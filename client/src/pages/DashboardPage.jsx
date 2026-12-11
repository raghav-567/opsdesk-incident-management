import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CircleDot,
  Flame,
  Gauge,
  ListChecks,
  Search,
  SquarePlus,
  Timer,
  Users,
} from 'lucide-react';
import {
  Last7DaysBars,
  Panel,
  RecentIncidents,
  SeverityBreakdown,
  StatusBreakdown,
  WorkloadList,
} from '../components/dashboard/Panels.jsx';
import { StatCard } from '../components/dashboard/StatCard.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { buttonClasses } from '../components/ui/buttonStyles.js';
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
      <PageHeader
        title="Dashboard"
        description="Live overview of incidents across all services."
        actions={
          <Link to="/incidents/new" className={buttonClasses('primary')}>
            <SquarePlus aria-hidden="true" className="size-4" />
            Report incident
          </Link>
        }
      />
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
  if (s.total === 0) {
    return (
      <EmptyState
        icon={Gauge}
        title="No incidents yet"
        message="Report the first one to start tracking."
        action={
          <Link to="/incidents/new" className={buttonClasses('primary')}>
            Report incident
          </Link>
        }
      />
    );
  }
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Unresolved"
          icon={Activity}
          value={unresolved}
          hint={`of ${s.total} total`}
          to="/incidents?status=Open,Investigating"
        />
        <StatCard label="Open" icon={CircleDot} value={s.byStatus.Open} to="/incidents?status=Open" />
        <StatCard
          label="Investigating"
          icon={Search}
          value={s.byStatus.Investigating}
          to="/incidents?status=Investigating"
        />
        <StatCard
          label="Critical unresolved"
          icon={Flame}
          value={s.openBySeverity.Critical}
          tone="alert"
          to="/incidents?severity=Critical&status=Open,Investigating"
        />
        <StatCard
          label="Mean time to resolve"
          icon={Timer}
          tone="calm"
          value={formatMttr(s.mttrHours)}
          hint={`${s.resolvedCount} resolved`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="By status" icon={CircleDot}>
          <StatusBreakdown byStatus={s.byStatus} />
        </Panel>
        <Panel title="Unresolved by severity" icon={Flame}>
          <SeverityBreakdown openBySeverity={s.openBySeverity} />
        </Panel>
        <Panel title="Workload" icon={Users}>
          <WorkloadList workload={s.workload} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <Panel title="Created in the last 7 days" icon={BarChart3}>
          <Last7DaysBars days={s.createdLast7Days} />
        </Panel>
        <Panel title="Recent incidents" icon={ListChecks}>
          <RecentIncidents incidents={s.recent} />
        </Panel>
      </div>
    </>
  );
}
