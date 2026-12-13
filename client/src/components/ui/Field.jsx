import { forwardRef, useId } from 'react';

const CONTROL_BASE =
  'block w-full rounded-md border-0 bg-raised px-3 text-sm text-fg ring-1 ring-inset placeholder:text-subtle focus:ring-2 focus:ring-inset focus:ring-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';
const CONTROL = `${CONTROL_BASE} h-9`;
const TEXTAREA = `${CONTROL_BASE} py-2`;

/** Label + control + hint/error, wired with htmlFor and aria-describedby. */
function Field({ label, error, hint, id, className = '', children }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
          {label}
        </label>
      )}
      {children({ describedBy, ring: error ? 'ring-red-400/70' : 'ring-line-strong' })}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input(
  { label, error, hint, className, id: idProp, ...props },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Field label={label} error={error} hint={hint} id={id} className={className}>
      {({ describedBy, ring }) => (
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${CONTROL} ${ring}`}
          {...props}
        />
      )}
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, id: idProp, rows = 4, ...props },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Field label={label} error={error} hint={hint} id={id} className={className}>
      {({ describedBy, ring }) => (
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${TEXTAREA} ${ring}`}
          {...props}
        />
      )}
    </Field>
  );
});

/** `options`: array of strings or `{ value, label }`. */
export const Select = forwardRef(function Select(
  { label, error, hint, className, id: idProp, options = [], placeholder, ...props },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Field label={label} error={error} hint={hint} id={id} className={className}>
      {({ describedBy, ring }) => (
        <select
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${CONTROL} ${ring} pr-8`}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o;
            return (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            );
          })}
        </select>
      )}
    </Field>
  );
});
