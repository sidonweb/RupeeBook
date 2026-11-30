export default function EmptyState({ icon: Icon, message, children }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line-strong px-4 py-8 text-center text-ink-muted">
      {Icon && <Icon size={28} aria-hidden className="text-ink-subtle" />}
      <p>{message}</p>
      {children}
    </div>
  );
}
