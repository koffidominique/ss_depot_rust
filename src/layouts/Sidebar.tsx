import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Logo } from '../components/common/Logo.tsx';
import { useUiStore } from '../stores/uiStore.ts';
import { cn } from '../utils/format.ts';
import { NAV_SECTIONS, normalizePath, resolvePageMeta, type NavSection } from './navigation.ts';

/* ============================================================================
 * Sidebar — 7 sections principales, sous-pages dépliées pour la section active
 * ============================================================================ */

function isLeafActive(pathname: string, to: string): boolean {
  const path = normalizePath(pathname);
  if (to === '/') return path === '/';
  return path === to;
}

function SidebarSection({
  section,
  active,
  collapsed,
  onNavigate,
}: {
  section: NavSection;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const Icon = section.icon;
  const showChildren = active && !collapsed && section.leaves.length > 0;
  const collapsedTitle = collapsed ? section.label : undefined;

  return (
    <li>
      <NavLink
        to={section.to}
        end
        title={collapsedTitle}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
          active
            ? 'bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
            : 'text-[#344054] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
        )}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!collapsed && <span className="truncate">{section.label}</span>}
      </NavLink>

      {showChildren && (
          <ul className="dp-collapse">
            {section.leaves.map((leaf) => {
              const leafActive = isLeafActive(location.pathname, leaf.to);
              return (
                <li key={leaf.to}>
                  <NavLink
                    to={leaf.to}
                    end
                    onClick={onNavigate}
                    aria-current={leafActive ? 'page' : undefined}
                    className={cn(
                      'ml-[22px] mt-0.5 flex items-center gap-2 rounded-lg border-l-2 py-1.5 pl-3 pr-2 text-[12.5px] transition-colors',
                      leafActive
                        ? 'border-[#2563EB] font-semibold text-[#2563EB] dark:border-[#60A5FA] dark:text-[#60A5FA]'
                        : 'border-slate-200 text-[#475467] hover:border-slate-300 hover:text-[#182230] dark:border-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                    )}
                  >
                    <span className="truncate">{leaf.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
      )}
    </li>
  );
}

export function Sidebar({
  mobileOpen = false,
  onCloseMobile,
  logoPath,
  companyName,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  logoPath?: string | null;
  companyName?: string;
}) {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const location = useLocation();
  const meta = resolvePageMeta(location.pathname);
  const activeSectionId = meta.section?.id ?? null;

  const navContent = (isDrawer: boolean) => (
    <>
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-3 dark:border-slate-800">
        <Logo collapsed={!isDrawer && collapsed} src={logoPath} alt={companyName || 'Logo DEPOTPRO'} />
        {isDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fermer le menu"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Déplier la barre latérale' : 'Réduire la barre latérale'}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Navigation principale">
        <ul className="space-y-0.5">
          {NAV_SECTIONS.map((section) => (
            <SidebarSection
              key={section.id}
              section={section}
              active={activeSectionId === section.id}
              collapsed={!isDrawer && collapsed}
              onNavigate={isDrawer ? onCloseMobile : undefined}
            />
          ))}
        </ul>
      </nav>

      {!isDrawer && !collapsed && (
        <div className="border-t border-slate-200 px-3 py-3 text-[11px] leading-relaxed text-[#667085] dark:border-slate-800 dark:text-slate-500">
          <div className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#16A36A]" />
            <span>Données locales · SQLite</span>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      <aside
        className={cn(
          'no-print hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-200 dark:border-slate-800 dark:bg-[#111A2E] md:flex',
          collapsed ? 'w-[70px]' : 'w-[228px]'
        )}
      >
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Fermer le menu latéral"
            onClick={onCloseMobile}
            className="dp-overlay-in fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          />
          <aside className="dp-drawer-in relative z-10 flex h-screen w-[248px] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
