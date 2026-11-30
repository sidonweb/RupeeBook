import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';

export function List({ children, className = '' }) {
  return (
    <ul className={`divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface ${className}`}>
      {children}
    </ul>
  );
}

function RowBody({ icon, title, subtitle, trailing, showChevron }) {
  return (
    <>
      {icon && <div className="shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1">
        {/* Wrap rather than truncate: a cut-off name is hard to recognise. */}
        <p className="font-semibold leading-snug break-words">{title}</p>
        {subtitle && <div className="text-label text-ink-muted">{subtitle}</div>}
      </div>
      {trailing && <div className="shrink-0 text-right">{trailing}</div>}
      {showChevron && <ChevronRight size={20} aria-hidden className="-mr-1 shrink-0 text-ink-subtle" />}
    </>
  );
}

const rowClasses = 'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left';

// Pass `to` for navigation or `onSelect` for an action; the whole row becomes the
// tap target. `action` is a separate control at the end (e.g. a call button).
export function ListRow({ to, onSelect, action, ...body }) {
  let content;
  if (to) {
    content = (
      <Link to={to} className={`${rowClasses} active:bg-sunken`}>
        <RowBody {...body} showChevron />
      </Link>
    );
  } else if (onSelect) {
    content = (
      <button type="button" onClick={onSelect} className={`${rowClasses} active:bg-sunken`}>
        <RowBody {...body} />
      </button>
    );
  } else {
    content = (
      <div className={rowClasses}>
        <RowBody {...body} />
      </div>
    );
  }

  return (
    <li className="flex items-center">
      <div className="min-w-0 flex-1">{content}</div>
      {action && <div className="pr-2">{action}</div>}
    </li>
  );
}
