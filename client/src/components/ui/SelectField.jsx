import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

// Native <select>: on Android it opens the system picker, which is big, familiar
// and needs no typing.
export default function SelectField({ label, error, options, className = '', ...selectProps }) {
  const id = useId();
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-label font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`block min-h-12 w-full appearance-none rounded-md border bg-surface py-2 pr-10 pl-3.5 text-body focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none ${
            error ? 'border-danger' : 'border-line-strong'
          }`}
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={20} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted" />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-label text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
