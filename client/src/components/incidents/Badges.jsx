const SEVERITY_STYLES = {
  Critical: 'bg-red-100 text-red-800 ring-red-600/20',
  High: 'bg-orange-100 text-orange-800 ring-orange-600/20',
  Medium: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  Low: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

const STATUS_STYLES = {
  Open: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  Investigating: 'bg-violet-50 text-violet-800 ring-violet-600/20',
  Resolved: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
};

const DOT = {
  Critical: 'bg-red-500',
  High: 'bg-orange-500',
  Medium: 'bg-amber-500',
  Low: 'bg-slate-400',
  Open: 'bg-sky-500',
  Investigating: 'bg-violet-500',
  Resolved: 'bg-emerald-500',
};

const BASE =
  'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap';

export function SeverityBadge({ severity }) {
  return (
    <span className={`${BASE} ${SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.Low}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT[severity]}`} />
      {severity}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`${BASE} ${STATUS_STYLES[status] ?? STATUS_STYLES.Open}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT[status]}`} />
      {status}
    </span>
  );
}

/** Dot colour classes, shared with dashboard bars. */
export const BADGE_DOT = DOT;
