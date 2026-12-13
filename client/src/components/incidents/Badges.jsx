import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  CircleAlert,
  CircleDot,
  Flame,
  Search,
} from 'lucide-react';

/** Tuned for dark backgrounds: tinted fill, light text (AA), subtle ring. */
const SEVERITY = {
  Critical: { cls: 'bg-red-500/15 text-red-300 ring-red-500/40', icon: Flame },
  High: { cls: 'bg-orange-500/15 text-orange-300 ring-orange-500/35', icon: AlertTriangle },
  Medium: { cls: 'bg-amber-400/10 text-amber-200 ring-amber-400/30', icon: CircleAlert },
  Low: { cls: 'bg-slate-400/10 text-slate-300 ring-slate-400/30', icon: ArrowDown },
};

const STATUS = {
  Open: { cls: 'bg-sky-500/15 text-sky-300 ring-sky-500/35', icon: CircleDot },
  Investigating: { cls: 'bg-violet-500/15 text-violet-300 ring-violet-500/35', icon: Search },
  Resolved: { cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/35', icon: CheckCircle2 },
};

const DOT = {
  Critical: 'bg-red-500',
  High: 'bg-orange-500',
  Medium: 'bg-amber-400',
  Low: 'bg-slate-400',
  Open: 'bg-sky-500',
  Investigating: 'bg-violet-500',
  Resolved: 'bg-emerald-500',
};

const BASE =
  'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap';

function Badge({ value, styles, fallback }) {
  const { cls, icon: Icon } = styles[value] ?? styles[fallback];
  return (
    <span className={`${BASE} ${cls}`}>
      <Icon aria-hidden="true" className="size-3.5" />
      {value}
    </span>
  );
}

export const SeverityBadge = ({ severity }) => (
  <Badge value={severity} styles={SEVERITY} fallback="Low" />
);

export const StatusBadge = ({ status }) => <Badge value={status} styles={STATUS} fallback="Open" />;

/** Solid colour classes per severity/status, shared with dashboard bars. */
export const BADGE_DOT = DOT;

/** Icon component per severity/status, for places that show the icon alone. */
export const BADGE_ICON = Object.fromEntries(
  [...Object.entries(SEVERITY), ...Object.entries(STATUS)].map(([k, v]) => [k, v.icon]),
);
