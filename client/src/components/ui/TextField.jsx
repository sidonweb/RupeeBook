import { useId } from 'react';

export default function TextField({ label, hint, error, leadingIcon: Icon, hideLabel = false, className = '', ...inputProps }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'block text-label font-semibold'}>
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle" />
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`block min-h-12 w-full rounded-md border bg-surface px-3.5 text-body placeholder:text-ink-subtle focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-100 ${
            error ? 'border-danger' : 'border-line-strong'
          } ${Icon ? 'pl-11' : ''}`}
          {...inputProps}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-label text-danger">{error}</p>
      ) : (
        hint && <p id={`${id}-hint`} className="text-label text-ink-muted">{hint}</p>
      )}
    </div>
  );
}
