import { Outlet, useMatches } from 'react-router';
import AppHeader from '../components/AppHeader';
import BottomNav from '../components/BottomNav';
import SideNav from '../components/SideNav';

export default function AppLayout() {
  // Routes with handle.fullScreen (the voice assistant) bring their own header and
  // bottom controls, so the phone header and tab bar step aside.
  const fullScreen = useMatches().some((match) => match.handle?.fullScreen);

  return (
    <div className="min-h-dvh md:pl-60">
      <SideNav />
      {fullScreen ? (
        <Outlet />
      ) : (
        <>
          <AppHeader />
          {/* Bottom padding keeps the last item clear of the fixed tab bar. */}
          <main className="mx-auto max-w-lg px-4 pt-4 pb-32 md:max-w-3xl md:px-8 md:pt-8 md:pb-12">
            <Outlet />
          </main>
          <BottomNav />
        </>
      )}
    </div>
  );
}
