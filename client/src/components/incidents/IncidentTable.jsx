import { formatDistanceToNowStrict } from 'date-fns';
import { Link } from 'react-router-dom';
import { AssigneeLabel } from './AssigneeLabel.jsx';
import { BADGE_DOT, SeverityBadge, StatusBadge } from './Badges.jsx';

const ago = (iso) => `${formatDistanceToNowStrict(new Date(iso))} ago`;

function Updated({ iso }) {
  return (
    <time dateTime={iso} title={new Date(iso).toLocaleString()}>
      {ago(iso)}
    </time>
  );
}

/** Incident list: a table from md up, stacked cards on small screens. */
export function IncidentTable({ incidents }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-line bg-panel md:block">
        <table className="min-w-full text-sm">
          <thead className="border-b border-line bg-raised/60 text-left text-[11px] font-medium tracking-wider text-subtle uppercase">
            <tr>
              <th scope="col" className="py-2.5 pr-3 pl-4">
                Key
              </th>
              <th scope="col" className="px-3 py-2.5">
                Title
              </th>
              <th scope="col" className="px-3 py-2.5">
                Severity
              </th>
              <th scope="col" className="px-3 py-2.5">
                Status
              </th>
              <th scope="col" className="px-3 py-2.5">
                Assignee
              </th>
              <th scope="col" className="py-2.5 pr-4 pl-3 text-right">
                Updated
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {incidents.map((inc) => (
              <tr key={inc.id} className="group transition-colors hover:bg-raised/60">
                <td className="relative py-3 pr-3 pl-4 font-mono text-xs whitespace-nowrap text-subtle">
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-2 left-0 w-0.5 rounded-full ${
                      inc.status === 'Resolved' ? 'bg-transparent' : BADGE_DOT[inc.severity]
                    }`}
                  />
                  {inc.key}
                </td>
                <td className="max-w-md px-3 py-3">
                  <Link
                    to={`/incidents/${inc.key}`}
                    className="font-medium text-fg group-hover:text-accent hover:underline"
                  >
                    {inc.title}
                  </Link>
                  {inc.service && <div className="mt-0.5 font-mono text-xs text-subtle">{inc.service}</div>}
                </td>
                <td className="px-3 py-3">
                  <SeverityBadge severity={inc.severity} />
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={inc.status} />
                </td>
                <td className="max-w-48 px-3 py-3 whitespace-nowrap">
                  <AssigneeLabel member={inc.assignee} />
                </td>
                <td className="py-3 pr-4 pl-3 text-right text-xs whitespace-nowrap text-muted">
                  <Updated iso={inc.updatedAt} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label="Incidents" className="space-y-2 md:hidden">
        {incidents.map((inc) => (
          <li key={inc.id} className="relative rounded-lg border border-line bg-panel p-3">
            <span
              aria-hidden="true"
              className={`absolute inset-y-3 left-0 w-0.5 rounded-full ${
                inc.status === 'Resolved' ? 'bg-transparent' : BADGE_DOT[inc.severity]
              }`}
            />
            <div className="flex items-center justify-between gap-2 text-xs text-subtle">
              <span className="font-mono">{inc.key}</span>
              <Updated iso={inc.updatedAt} />
            </div>
            <Link
              to={`/incidents/${inc.key}`}
              className="mt-1 block font-medium text-fg after:absolute after:inset-0 hover:text-accent"
            >
              {inc.title}
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <SeverityBadge severity={inc.severity} />
              <StatusBadge status={inc.status} />
              <span className="ml-auto text-sm">
                <AssigneeLabel member={inc.assignee} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
