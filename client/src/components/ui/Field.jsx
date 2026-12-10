import { forwardRef, useId } from 'react';

const CONTROL =
  'block w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 disabled:bg-slate-50';

/** Label + control + hint/error, wired with htmlFor and aria-describedby. */
function Field({ label, error, hint, id, className = '', children }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      {children({ describedBy, ring: error ? 'ring-red-400' : 'ring-slate-300' })}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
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
          className={`${CONTROL} ${ring}`}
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
