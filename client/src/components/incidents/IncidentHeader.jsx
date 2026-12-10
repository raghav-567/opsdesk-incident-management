import { format } from 'date-fns';
import { Button } from '../ui/Button.jsx';
import { AssigneeLabel } from './AssigneeLabel.jsx';
import { SeverityBadge, StatusBadge } from './Badges.jsx';

const when = (iso) => format(new Date(iso), 'MMM d yyyy, HH:mm');

export function IncidentHeader({ incident, onEdit, onDelete }) {
  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs text-slate-500">{incident.key}</p>
          <h1 className="text-2xl font-semibold break-words">{incident.title}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="danger" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
        <SeverityBadge severity={incident.severity} />
        <StatusBadge status={incident.status} />
        <AssigneeLabel member={incident.assignee} />
        {incident.service && <span>Service: {incident.service}</span>}
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
        <div>
          <dt className="inline">Reported by </dt>
          <dd className="inline font-medium text-slate-700">{incident.reporter?.name}</dd>
        </div>
        <div>
          <dt className="inline">Opened </dt>
          <dd className="inline">{when(incident.createdAt)}</dd>
        </div>
        {incident.resolvedAt && (
          <div>
            <dt className="inline">Resolved </dt>
            <dd className="inline">{when(incident.resolvedAt)}</dd>
          </div>
        )}
      </dl>
      {incident.tags?.length > 0 && (
        <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
          {incident.tags.map((t) => (
            <li key={t} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              #{t}
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
