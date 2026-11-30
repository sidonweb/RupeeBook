import { Link } from 'react-router';
import { Settings } from 'lucide-react';
import BrandMark from './BrandMark';
import { getShopName } from '../utils/shop';
import { useLanguage } from '../i18n/LanguageContext';

// Phone-only top bar; SideNav carries the brand from md up.
export default function AppHeader() {
  const { t } = useLanguage();
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface md:hidden">
      <div className="mx-auto flex max-w-lg items-center gap-3 py-2 pr-2 pl-4">
        <BrandMark size={36} />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">RupeeBook</p>
          <p className="truncate text-caption text-ink-muted">{getShopName()}</p>
        </div>
        <Link
          to="/settings"
          aria-label={t.nav.settings}
          title={t.nav.settings}
          className="flex size-12 items-center justify-center rounded-md text-ink-muted active:bg-sunken"
        >
          <Settings size={22} aria-hidden />
        </Link>
      </div>
    </header>
  );
}
