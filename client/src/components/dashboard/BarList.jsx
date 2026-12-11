import { Link } from 'react-router-dom';

/**
 * Horizontal CSS bars with the value printed beside each, so the numbers stay readable without
 * a chart library. `rows`: `{ label, value, color, to?, icon? }`.
 */
export function BarList({ rows, emptyText = 'Nothing to show' }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-subtle">{emptyText}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const label = (
          <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
            {r.icon}
            <span className="truncate">{r.label}</span>
          </span>
        );
        return (
          <li key={r.key ?? r.label}>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              {r.to ? (
                <Link to={r.to} className="min-w-0 hover:text-accent [&:hover_span]:text-accent">
                  {label}
                </Link>
              ) : (
                label
              )}
              <span className="text-sm font-medium tabular-nums text-fg">{r.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-raised" aria-hidden="true">
              <div
                className={`h-1.5 rounded-full ${r.color}`}
                style={{ width: `${(r.value / max) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
