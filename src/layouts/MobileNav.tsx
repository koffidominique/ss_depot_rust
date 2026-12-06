import { NavLink, useLocation } from 'react-router-dom';
import { Boxes, Home, Package, ShoppingCart, Users } from 'lucide-react';
import { cn } from '../utils/format.ts';
import { normalizePath, resolvePageMeta } from './navigation.ts';

/* ============================================================================
 * Barre mobile — 5 raccourcis essentiels pour le gérant
 * ============================================================================ */

const ITEMS = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/sales/new', label: 'Vendre', icon: ShoppingCart },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/products', label: 'Produits', icon: Package },
  { to: '/stock', label: 'Gestion', icon: Boxes },
];

export function MobileNav() {
  const location = useLocation();
  const meta = resolvePageMeta(location.pathname);
  const activeSectionId = meta.section?.id ?? 'home';
  const path = normalizePath(location.pathname);

  return (
    <nav
      aria-label="Raccourcis mobiles"
      className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#111A2E]/95 md:hidden"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          (item.to === '/' && path === '/') ||
          (item.to === '/sales/new' && path === '/sales/new') ||
          (item.to === '/clients' && activeSectionId === 'clients') ||
          (item.to === '/products' && activeSectionId === 'products') ||
          (item.to === '/stock' && activeSectionId === 'manage');
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
              isActive
                ? 'text-[#2563EB] dark:text-[#60A5FA]'
                : 'text-[#667085] dark:text-slate-400'
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function MobileNavSpacer() {
  return <div className="no-print h-16 md:hidden" aria-hidden="true" />;
}

