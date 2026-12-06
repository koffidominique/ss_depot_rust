import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.tsx';
import { Header } from './Header.tsx';
import { SectionNav } from './SectionNav.tsx';
import { MobileNav, MobileNavSpacer } from './MobileNav.tsx';
import { BusinessTipsModal } from '../components/common/BusinessTipsModal.tsx';
import { useUiStore } from '../stores/uiStore.ts';
import { useSettingsQueries } from '../features/settings/hooks/useSettingsData.ts';

export function AppLayout() {
  const location = useLocation();
  const token = useUiStore((s) => s.token);
  const setToken = useUiStore((s) => s.setToken);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastActivityRef = useRef<number>(0);
  useEffect(() => {
    lastActivityRef.current = Date.now();
  }, []);
  const { settingsQuery } = useSettingsQueries();

  const inactivityTimeoutMinutes = settingsQuery.data?.settings.inactivity_timeout_minutes ?? 10;
  const inactivityTimeoutMs = inactivityTimeoutMinutes * 60 * 1000;

  useEffect(() => {
    if (!token) return;

    const updateLastActivity = () => {
      lastActivityRef.current = Date.now();
    };

    window.addEventListener('mousemove', updateLastActivity);
    window.addEventListener('mousedown', updateLastActivity);
    window.addEventListener('keydown', updateLastActivity);
    window.addEventListener('touchstart', updateLastActivity);
    window.addEventListener('scroll', updateLastActivity);

    const checkInactivity = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= inactivityTimeoutMs) {
        setToken(null);
      }
    }, 1000);

    return () => {
      window.removeEventListener('mousemove', updateLastActivity);
      window.removeEventListener('mousedown', updateLastActivity);
      window.removeEventListener('keydown', updateLastActivity);
      window.removeEventListener('touchstart', updateLastActivity);
      window.removeEventListener('scroll', updateLastActivity);
      clearInterval(checkInactivity);
    };
  }, [token, setToken, inactivityTimeoutMs]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F5F7FB] text-[#182230] dark:bg-[#0B1220] dark:text-slate-100">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        logoPath={settingsQuery.data?.settings.logo_path}
        companyName={settingsQuery.data?.settings.company_name}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <SectionNav />
        <main className="flex-1 overflow-y-auto">
          <div
            key={location.pathname}
            className="dp-page mx-auto max-w-[1400px] p-4 pb-24 sm:p-6 sm:pb-6"
          >
            <Outlet />
          </div>
          <MobileNavSpacer />
        </main>
      </div>
      <MobileNav />
      <BusinessTipsModal />
    </div>
  );
}
