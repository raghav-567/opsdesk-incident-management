export const BUTTON_VARIANTS = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover shadow-sm shadow-cyan-500/10',
  secondary: 'bg-raised text-fg ring-1 ring-inset ring-line-strong hover:bg-line hover:ring-slate-500',
  danger: 'bg-red-500/90 text-white hover:bg-red-500',
  ghost: 'text-muted hover:bg-raised hover:text-fg',
};

export const BUTTON_SIZES = { sm: 'h-8 px-2.5 text-xs', md: 'h-9 px-3.5 text-sm', icon: 'size-9' };

const BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors';

/** Classes for a button, or for a react-router <Link> styled as one. */
export const buttonClasses = (variant = 'primary', size = 'md') =>
  `${BASE} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]}`;
