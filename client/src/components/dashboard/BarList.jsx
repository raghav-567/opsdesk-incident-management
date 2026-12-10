import { Link } from 'react-router-dom';

/**
 * Horizontal CSS bars with the value printed beside each, so the numbers stay readable without
 * a chart library. `rows`: `{ label, value, color, to?, icon? }`.
 */
export function BarList({ rows, emptyText = 'Nothing to show' }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-slate-500">{emptyText}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => {
        const label = (
          <span className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
            {r.icon}
            <span className="truncate">{r.label}</span>
          </span>
        );
        return (
          <li key={r.key ?? r.label}>
            <div className="mb-1 flex items-center justify-between gap-3">
              {r.to ? (
                <Link to={r.to} className="min-w-0 hover:text-indigo-600 hover:underline">
                  {label}
                </Link>
              ) : (
                label
              )}
              <span className="text-sm font-medium tabular-nums text-slate-900">{r.value}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100" aria-hidden="true">
              <div
                className={`h-2 rounded-full ${r.color}`}
                style={{ width: `${(r.value / max) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
