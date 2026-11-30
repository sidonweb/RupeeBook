const toneClasses = {
  neutral: 'bg-sunken text-ink-muted',
  brand: 'bg-brand-50 text-brand-700',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
};

export default function Badge({ tone = 'neutral', icon: Icon, children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-label font-semibold whitespace-nowrap ${toneClasses[tone]}`}>
      {Icon && <Icon size={14} strokeWidth={2.4} aria-hidden />}
      {children}
    </span>
  );
}
