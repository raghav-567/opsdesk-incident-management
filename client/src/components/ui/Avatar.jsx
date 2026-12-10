import { initials } from '../../utils/format.js';

const COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
];

const colorFor = (name = '') =>
  COLORS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];

/** Initials in a coloured circle; colour is stable per name. Pass `member={null}` for unassigned. */
export function Avatar({ member, size = 'md' }) {
  const dims = size === 'sm' ? 'size-6 text-[10px]' : 'size-8 text-xs';
  if (!member) {
    return (
      <span
        aria-hidden="true"
        className={`${dims} inline-flex items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400`}
      >
        –
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      title={member.name}
      className={`${dims} ${colorFor(member.name)} inline-flex shrink-0 items-center justify-center rounded-full font-semibold`}
    >
      {initials(member.name)}
    </span>
  );
}
