import { format } from 'date-fns';
import {
  CalendarClock,
  CheckCircle2,
  Pencil,
  Server,
  Trash2,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { BADGE_DOT, SeverityBadge, StatusBadge } from './Badges.jsx';

const when = (iso) => format(new Date(iso), 'MMM d yyyy, HH:mm');

function Meta({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon aria-hidden="true" className="size-3.5 text-subtle" />
      <dt className="text-subtle">{label}</dt>
      <dd className="font-medium text-muted">{children}</dd>
    </div>
  );
}

export function IncidentHeader({ incident, onEdit, onDelete }) {
  const live = incident.status !== 'Resolved';
  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-raised px-2 py-0.5 font-mono text-xs text-muted ring-1 ring-line-strong ring-inset">
              {live && (
                <span aria-hidden="true" className={`size-1.5 animate-pulse rounded-full ${BADGE_DOT[incident.severity]}`} />
              )}
              {incident.key}
            </span>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight break-words text-fg">{incident.title}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Pencil} onClick={onEdit}>
            Edit
          </Button>
          <Button variant="danger" icon={Trash2} onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
        <Meta icon={UserCheck} label="Assignee">
          {incident.assignee?.name ?? <span className="font-normal text-subtle italic">Unassigned</span>}
        </Meta>
        <Meta icon={UserRound} label="Reported by">
          {incident.reporter?.name ?? 'Unknown'}
        </Meta>
        <Meta icon={CalendarClock} label="Opened">
          {when(incident.createdAt)}
        </Meta>
        {incident.resolvedAt && (
          <Meta icon={CheckCircle2} label="Resolved">
            {when(incident.resolvedAt)}
          </Meta>
        )}
        {incident.service && (
          <Meta icon={Server} label="Service">
            <span className="font-mono">{incident.service}</span>
          </Meta>
        )}
      </dl>
      {incident.tags?.length > 0 && (
        <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
          {incident.tags.map((t) => (
            <li key={t} className="rounded bg-raised px-2 py-0.5 font-mono text-xs text-muted ring-1 ring-line ring-inset">
              #{t}
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
