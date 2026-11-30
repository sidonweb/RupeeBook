// Icon-only control. `label` is required because there is no visible text.
export default function IconButton({ icon: Icon, label, as: Component = 'button', className = '', ...props }) {
  const buttonProps = Component === 'button' ? { type: 'button' } : {};
  return (
    <Component
      aria-label={label}
      title={label}
      className={`inline-flex size-12 shrink-0 items-center justify-center rounded-md text-ink-muted active:bg-sunken ${className}`}
      {...buttonProps}
      {...props}
    >
      <Icon size={22} aria-hidden />
    </Component>
  );
}
