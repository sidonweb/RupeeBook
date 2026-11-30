import { Link } from 'react-router';
import { useLanguage } from '../i18n/LanguageContext';

export default function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 py-16 text-center">
      <p className="text-xl font-bold">{t.notFound.title}</p>
      <Link
        to="/"
        className="inline-flex min-h-12 items-center rounded-md bg-brand-700 px-5 font-semibold text-white"
      >
        {t.notFound.home}
      </Link>
    </div>
  );
}
