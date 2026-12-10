import { Link } from 'react-router-dom';

export function StatCard({ label, value, hint, to, tone = 'default' }) {
  const toneClass = tone === 'alert' && Number(value) > 0 ? 'text-red-600' : 'text-slate-900';
  const body = (
    <>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className={`mt-1 text-3xl font-semibold tabular-nums ${toneClass}`}>{value}</dd>
      {hint && <dd className="mt-1 text-xs text-slate-500">{hint}</dd>}
    </>
  );
  const cls = 'block rounded-lg border border-slate-200 bg-white p-4';
  return to ? (
    <Link to={to} className={`${cls} transition hover:border-indigo-300 hover:shadow-sm`}>
      <dl>{body}</dl>
    </Link>
  ) : (
    <dl className={cls}>{body}</dl>
  );
}
