import { Link } from 'react-router';

const variantClasses = {
  primary: 'bg-brand-700 text-white active:bg-brand-800',
  secondary: 'border border-line-strong bg-surface text-brand-700 active:bg-brand-50',
  ghost: 'text-brand-700 active:bg-brand-50',
  danger: 'bg-danger text-white active:brightness-90',
  voice: 'bg-marigold-400 text-ink active:bg-marigold-500',
};

const sizeClasses = {
  md: 'min-h-12 px-4 text-body',
  lg: 'min-h-14 px-5 text-heading',
};

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth = false } = {}) {
  return [
    'inline-flex items-center justify-center gap-2 rounded-md font-semibold',
    'disabled:pointer-events-none disabled:opacity-45',
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && 'w-full',
  ]
    .filter(Boolean)
    .join(' ');
}

function ButtonContent({ icon: Icon, children }) {
  return (
    <>
      {Icon && <Icon size={20} strokeWidth={2.2} aria-hidden className="shrink-0" />}
      {children}
    </>
  );
}

export default function Button({ variant, size, fullWidth, icon, className = '', type = 'button', children, ...props }) {
  return (
    <button type={type} className={`${buttonClasses({ variant, size, fullWidth })} ${className}`} {...props}>
      <ButtonContent icon={icon}>{children}</ButtonContent>
    </button>
  );
}

export function ButtonLink({ variant, size, fullWidth, icon, className = '', children, ...props }) {
  return (
    <Link className={`${buttonClasses({ variant, size, fullWidth })} ${className}`} {...props}>
      <ButtonContent icon={icon}>{children}</ButtonContent>
    </Link>
  );
}
