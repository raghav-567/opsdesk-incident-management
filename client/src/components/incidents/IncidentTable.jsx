import { formatDistanceToNowStrict } from 'date-fns';
import { Link } from 'react-router-dom';
import { AssigneeLabel } from './AssigneeLabel.jsx';
import { SeverityBadge, StatusBadge } from './Badges.jsx';

const ago = (iso) => `${formatDistanceToNowStrict(new Date(iso))} ago`;

export function IncidentTable({ incidents }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Key
            </th>
            <th scope="col" className="px-4 py-3">
              Title
            </th>
            <th scope="col" className="px-4 py-3">
              Severity
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Assignee
            </th>
            <th scope="col" className="px-4 py-3">
              Updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {incidents.map((inc) => (
            <tr key={inc.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-slate-500">
                {inc.key}
              </td>
              <td className="max-w-md px-4 py-3">
                <Link
                  to={`/incidents/${inc.key}`}
                  className="font-medium text-slate-900 hover:text-indigo-600 hover:underline"
                >
                  {inc.title}
                </Link>
                {inc.service && <div className="text-xs text-slate-500">{inc.service}</div>}
              </td>
              <td className="px-4 py-3">
                <SeverityBadge severity={inc.severity} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={inc.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <AssigneeLabel member={inc.assignee} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                <time dateTime={inc.updatedAt} title={new Date(inc.updatedAt).toLocaleString()}>
                  {ago(inc.updatedAt)}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
