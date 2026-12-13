import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { BADGE_DOT, SeverityBadge, StatusBadge } from '../incidents/Badges.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { BarList } from './BarList.jsx';

export function Panel({ title, icon: Icon, children, className = '' }) {
  const id = `panel-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className={`rounded-lg border border-line bg-panel p-5 ${className}`}
    >
      <h2 id={id} className="mb-4 flex items-center gap-2 text-sm font-semibold text-fg">
        {Icon && <Icon aria-hidden="true" className="size-4 text-accent" />}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function StatusBreakdown({ byStatus }) {
  return (
    <BarList
      rows={STATUSES.map((s) => ({
        label: s,
        value: byStatus[s] ?? 0,
        color: BADGE_DOT[s],
        to: `/incidents?status=${s}`,
      }))}
    />
  );
}

/** Unresolved incidents per severity: the "what's on fire" view. */
export function SeverityBreakdown({ openBySeverity }) {
  return (
    <BarList
      rows={SEVERITIES.map((s) => ({
        label: s,
        value: openBySeverity[s] ?? 0,
        color: BADGE_DOT[s],
        to: `/incidents?severity=${s}&status=Open,Investigating`,
      }))}
    />
  );
}

export function WorkloadList({ workload }) {
  return (
    <BarList
      emptyText="No unresolved incidents. Nice."
      rows={workload.map((w) => ({
        key: w.assignee?.id ?? 'unassigned',
        label: w.assignee?.name ?? 'Unassigned',
        icon: <Avatar member={w.assignee} size="sm" />,
        value: w.open,
        color: w.assignee ? 'bg-accent' : 'bg-slate-500',
        to: `/incidents?assignee=${w.assignee?.id ?? 'unassigned'}&status=Open,Investigating`,
      }))}
    />
  );
}

/** Seven vertical bars; each carries an accessible label like "Dec 4: 2 incidents". */
export function Last7DaysBars({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <ol className="flex h-36 items-end gap-2" aria-label="Incidents created per day, last 7 days">
      {days.map((d) => {
        const date = parseISO(d.date);
        const label = `${format(date, 'MMM d')}: ${d.count} incident${d.count === 1 ? '' : 's'}`;
        return (
          <li key={d.date} className="flex flex-1 flex-col items-center gap-1" aria-label={label}>
            <span className="text-xs tabular-nums text-muted" aria-hidden="true">
              {d.count}
            </span>
            <div className="flex h-24 w-full items-end" aria-hidden="true">
              <div
                className="w-full rounded-t bg-gradient-to-t from-cyan-600/60 to-accent"
                style={{ height: `${Math.max((d.count / max) * 100, d.count ? 4 : 0)}%` }}
              />
            </div>
            <span className="text-[11px] text-subtle" aria-hidden="true">
              {format(date, 'EEE')}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function RecentIncidents({ incidents }) {
  if (!incidents.length) return <p className="text-sm text-subtle">No incidents yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {incidents.map((i) => (
        <li key={i.id} className="flex flex-wrap items-center gap-3 py-2.5">
          <span className="font-mono text-xs text-subtle">{i.key}</span>
          <Link
            to={`/incidents/${i.key}`}
            className="min-w-0 flex-1 truncate text-sm font-medium text-fg hover:text-accent hover:underline"
          >
            {i.title}
          </Link>
          <SeverityBadge severity={i.severity} />
          <StatusBadge status={i.status} />
          <span className="w-24 text-right text-xs text-subtle">
            {formatDistanceToNowStrict(new Date(i.createdAt))} ago
          </span>
        </li>
      ))}
    </ul>
  );
}
