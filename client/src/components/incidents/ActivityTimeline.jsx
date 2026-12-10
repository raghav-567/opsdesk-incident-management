import { formatDistanceToNowStrict } from 'date-fns';
import { useActivity } from '../../hooks/useIncidentDetail.js';
import { ErrorState, Spinner } from '../ui/States.jsx';
import { describeActivity } from './describeActivity.js';

const DOTS = {
  created: 'bg-slate-400',
  status_changed: 'bg-violet-500',
  severity_changed: 'bg-orange-500',
  assigned: 'bg-sky-500',
  unassigned: 'bg-sky-300',
  commented: 'bg-emerald-500',
  updated: 'bg-slate-300',
  deleted: 'bg-red-500',
};

export function ActivityTimeline({ incidentKey }) {
  const activity = useActivity(incidentKey);

  return (
    <section aria-labelledby="activity-heading" className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 id="activity-heading" className="mb-3 text-sm font-semibold">
        Activity
      </h2>
      {activity.isPending ? (
        <Spinner label="Loading activity…" />
      ) : activity.isError ? (
        <ErrorState title="Could not load activity" error={activity.error} onRetry={activity.refetch} />
      ) : (
        <ol className="relative space-y-3 border-l border-slate-200 pl-4">
          {activity.data.map((a) => (
            <li key={a.id} className="relative text-sm">
              <span
                aria-hidden="true"
                className={`absolute top-1.5 -left-[21px] size-2.5 rounded-full ring-2 ring-white ${DOTS[a.type] ?? 'bg-slate-300'}`}
              />
              <p className="text-slate-700">
                <span className="font-medium text-slate-900">{a.actor?.name ?? 'Someone'}</span>{' '}
                {describeActivity(a)}
              </p>
              <time
                dateTime={a.createdAt}
                title={new Date(a.createdAt).toLocaleString()}
                className="text-xs text-slate-500"
              >
                {formatDistanceToNowStrict(new Date(a.createdAt))} ago
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
