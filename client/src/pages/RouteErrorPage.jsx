import { useRouteError } from 'react-router';
import Button from '../components/ui/Button';
import { useLanguage } from '../i18n/LanguageContext';

// Catches render errors so a bug shows a way out instead of a blank screen.
export default function RouteErrorPage() {
  const error = useRouteError();
  const { t } = useLanguage();
  console.error(error);

  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 py-20 text-center">
      <p className="text-xl font-bold">{t.routeError.title}</p>
      <p className="text-ink-muted">{t.routeError.body}</p>
      <Button onClick={() => window.location.assign('/')}>{t.routeError.reopen}</Button>
    </div>
  );
}
