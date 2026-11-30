import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import AppLayout from './layouts/AppLayout';
import DashboardPage from './pages/DashboardPage';
import VoiceAssistantPage from './pages/VoiceAssistantPage';
import InventoryPage from './pages/InventoryPage';
import CustomersPage from './pages/CustomersPage';
import TransactionsPage from './pages/TransactionsPage';
import NewSalePage from './pages/NewSalePage';
import PartyDetailPage from './pages/PartyDetailPage';
import ProductDetailPage from './pages/ProductDetailPage';
import SettingsPage from './pages/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';
import RouteErrorPage from './pages/RouteErrorPage';
import { useLanguage } from './i18n/LanguageContext';

const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('./pages/DesignSystemPage')) : null;

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'voice', element: <VoiceAssistantPage />, handle: { fullScreen: true } },
      { path: 'sales/new', element: <NewSalePage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'inventory/:id', element: <ProductDetailPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <PartyDetailPage kind="customer" /> },
      { path: 'suppliers/:id', element: <PartyDetailPage kind="supplier" /> },
      { path: 'transactions', element: <TransactionsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      // Component reference for development. Lazy so it never reaches the production bundle.
      ...(import.meta.env.DEV ? [{ path: 'design-system', element: <DesignSystemPage /> }] : []),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  const { lang } = useLanguage();
  // Remount the screens on a language switch so every label, date and unit
  // re-renders in the new language (the URL and router stay the same).
  return <RouterProvider key={lang} router={router} />;
}
