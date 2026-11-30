// Single-choice filter with big targets. Scrolls sideways if labels outgrow a narrow phone.
export default function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`min-h-11 shrink-0 rounded-full border px-4 text-label font-semibold ${
              selected
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-line-strong bg-surface text-ink-muted active:bg-sunken'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
