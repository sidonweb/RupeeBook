import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';

export default function Section({ title, linkTo, linkLabel, children }) {
  return (
    <section className="space-y-2">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 className="text-heading font-bold">{title}</h2>
        {linkTo && (
          <Link to={linkTo} className="-mr-2 flex min-h-12 items-center gap-0.5 px-2 text-label font-semibold text-brand-600">
            {linkLabel}
            <ChevronRight size={18} aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
