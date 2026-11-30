import { NavLink } from 'react-router';
import { navItems } from './navigation';
import { useLanguage } from '../i18n/LanguageContext';

function VoiceTab({ item, label }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.to} className="flex min-h-16 flex-col items-center justify-end gap-0.5 pb-1.5 text-caption font-bold text-ink">
      {/* Raised above the bar so it's the easiest thing to hit with a thumb. */}
      <span className="-mt-7 flex size-15 items-center justify-center rounded-full border-4 border-page bg-marigold-400 shadow-raised">
        <Icon size={28} strokeWidth={2.4} aria-hidden />
      </span>
      {label}
    </NavLink>
  );
}

function Tab({ item, label }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex min-h-16 flex-col items-center justify-center gap-0.5 text-caption font-semibold ${
          isActive ? 'text-brand-700' : 'text-ink-muted'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-brand-50' : ''}`}>
            <Icon size={22} strokeWidth={isActive ? 2.4 : 2} aria-hidden />
          </span>
          {label}
        </>
      )}
    </NavLink>
  );
}

export default function BottomNav() {
  const { t } = useLanguage();
  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {navItems.map((item) => (
          <li key={item.to}>
            {item.isVoice ? <VoiceTab item={item} label={t.nav[item.key]} /> : <Tab item={item} label={t.nav[item.key]} />}
          </li>
        ))}
      </ul>
    </nav>
  );
}
