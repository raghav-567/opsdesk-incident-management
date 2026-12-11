import { initials } from '../../utils/format.js';

const COLORS = [
  'bg-cyan-500/15 text-cyan-200 ring-cyan-400/30',
  'bg-emerald-500/15 text-emerald-200 ring-emerald-400/30',
  'bg-amber-500/15 text-amber-200 ring-amber-400/30',
  'bg-rose-500/15 text-rose-200 ring-rose-400/30',
  'bg-sky-500/15 text-sky-200 ring-sky-400/30',
  'bg-violet-500/15 text-violet-200 ring-violet-400/30',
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
        className={`${dims} inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-line-strong text-subtle`}
      >
        –
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      title={member.name}
      className={`${dims} ${colorFor(member.name)} inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset`}
    >
      {initials(member.name)}
    </span>
  );
}
