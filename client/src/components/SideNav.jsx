import { NavLink } from 'react-router';
import { navItems, settingsItem } from './navigation';
import BrandMark from './BrandMark';
import { getShopName } from '../utils/shop';
import { useLanguage } from '../i18n/LanguageContext';

// Tablet/desktop navigation. Phones use BottomNav.
export default function SideNav() {
  const { t } = useLanguage();
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-surface md:flex">
      <div className="flex items-center gap-3 px-5 py-5">
        <BrandMark />
        <div className="min-w-0">
          <p className="text-heading font-bold leading-tight">RupeeBook</p>
          <p className="truncate text-caption text-ink-muted">{getShopName()}</p>
        </div>
      </div>
      <nav aria-label={t.nav.label} className="flex-1 px-3">
        <ul className="space-y-1">
          {[...navItems, settingsItem].map(({ to, key, icon: Icon, end, isVoice }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-md px-3 font-semibold ${
                    isVoice
                      ? 'my-2 bg-marigold-400 text-ink'
                      : isActive
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-ink-muted hover:bg-sunken'
                  }`
                }
              >
                <Icon size={22} aria-hidden />
                {isVoice ? t.nav.voiceEntry : t.nav[key]}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
