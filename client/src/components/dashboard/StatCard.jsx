import { Link } from 'react-router-dom';

const TONES = {
  default: { value: 'text-fg', icon: 'bg-accent/10 text-accent ring-accent/25' },
  alert: { value: 'text-red-300', icon: 'bg-red-500/15 text-red-300 ring-red-500/30' },
  calm: { value: 'text-fg', icon: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25' },
};

/** A headline number. `tone="alert"` turns red only while the value is above zero. */
export function StatCard({ label, value, hint, to, icon: Icon, tone = 'default' }) {
  const t = tone === 'alert' && !(Number(value) > 0) ? TONES.default : (TONES[tone] ?? TONES.default);
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <dt className="text-xs font-medium tracking-wide text-muted uppercase">{label}</dt>
        {Icon && (
          <span className={`flex size-7 items-center justify-center rounded-md ring-1 ring-inset ${t.icon}`}>
            <Icon aria-hidden="true" className="size-4" />
          </span>
        )}
      </div>
      <dd className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${t.value}`}>{value}</dd>
      {hint && <dd className="mt-1 text-xs text-subtle">{hint}</dd>}
    </>
  );
  const cls = 'block rounded-lg border border-line bg-panel p-4';
  return to ? (
    <Link to={to} className={`${cls} transition-colors hover:border-accent/40 hover:bg-raised/60`}>
      <dl>{body}</dl>
    </Link>
  ) : (
    <dl className={cls}>{body}</dl>
  );
}
