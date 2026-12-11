import { formatDistanceToNowStrict } from 'date-fns';
import {
  ArrowUpDown,
  CircleDot,
  History,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { useActivity } from '../../hooks/useIncidentDetail.js';
import { ErrorState, Spinner } from '../ui/States.jsx';
import { describeActivity } from './describeActivity.js';

const TYPES = {
  created: { icon: Plus, cls: 'text-slate-300 ring-slate-500/40' },
  status_changed: { icon: CircleDot, cls: 'text-violet-300 ring-violet-500/40' },
  severity_changed: { icon: ArrowUpDown, cls: 'text-orange-300 ring-orange-500/40' },
  assigned: { icon: UserPlus, cls: 'text-sky-300 ring-sky-500/40' },
  unassigned: { icon: UserMinus, cls: 'text-sky-300 ring-sky-500/30' },
  commented: { icon: MessageSquare, cls: 'text-emerald-300 ring-emerald-500/40' },
  updated: { icon: Pencil, cls: 'text-slate-300 ring-slate-500/40' },
  deleted: { icon: Trash2, cls: 'text-red-300 ring-red-500/40' },
};

export function ActivityTimeline({ incidentKey }) {
  const activity = useActivity(incidentKey);

  return (
    <section aria-labelledby="activity-heading" className="rounded-lg border border-line bg-panel p-4">
      <h2 id="activity-heading" className="mb-4 flex items-center gap-2 text-sm font-semibold text-fg">
        <History aria-hidden="true" className="size-4 text-accent" />
        Activity
      </h2>
      {activity.isPending ? (
        <Spinner label="Loading activity…" />
      ) : activity.isError ? (
        <ErrorState title="Could not load activity" error={activity.error} onRetry={activity.refetch} />
      ) : (
        <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-3 before:w-px before:bg-line">
          {activity.data.map((a) => {
            const { icon: Icon, cls } = TYPES[a.type] ?? TYPES.updated;
            return (
              <li key={a.id} className="relative flex gap-3 text-sm">
                <span
                  aria-hidden="true"
                  className={`relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full bg-panel ring-1 ${cls}`}
                >
                  <Icon className="size-3" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-muted">
                    <span className="font-medium text-fg">{a.actor?.name ?? 'Someone'}</span>{' '}
                    {describeActivity(a)}
                  </p>
                  <time
                    dateTime={a.createdAt}
                    title={new Date(a.createdAt).toLocaleString()}
                    className="text-xs text-subtle"
                  >
                    {formatDistanceToNowStrict(new Date(a.createdAt))} ago
                  </time>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
