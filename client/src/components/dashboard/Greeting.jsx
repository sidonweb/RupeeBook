import { getShopName } from '../../utils/shop';
import { formatTodayLong } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

export default function Greeting() {
  const { t } = useLanguage();
  return (
    <div>
      <p className="text-label text-ink-muted">{t.dashboard.greeting} · {formatTodayLong()}</p>
      <h1 className="text-title font-bold">{getShopName()}</h1>
    </div>
  );
}
