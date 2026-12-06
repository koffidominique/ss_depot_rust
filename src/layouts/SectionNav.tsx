import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '../utils/format.ts';
import {
  normalizePath,
  resolvePageMeta,
  sectionForPath,
  sectionTabs,
  type NavLeaf,
} from './navigation.ts';

/* ============================================================================
 * Barre de section — onglets horizontaux de la section active
 * ============================================================================ */

export type SectionTab = NavLeaf & { isOverview: boolean };

export function sectionTabsForPath(pathname: string): {
  sectionLabel: string | null;
  tabs: SectionTab[];
} {
  const section = sectionForPath(pathname);
  if (!section) return { sectionLabel: null, tabs: [] };
  return {
    sectionLabel: section.label,
    tabs: sectionTabs(section).map((tab) => ({ ...tab, isOverview: tab.to === section.to })),
  };
}

export function SectionNav() {
  const location = useLocation();
  const path = normalizePath(location.pathname);
  const meta = resolvePageMeta(path);
  const { tabs } = sectionTabsForPath(path);

  if (!meta.section || tabs.length <= 1) return null;

  return (
    <div className="no-print border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-[#0F172A]/80">
      <nav
        aria-label={`Navigation section ${meta.section.label}`}
        className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-3 py-2 sm:px-6"
      >
        {tabs.map((tab) => {
          const active = meta.activePath === tab.to;
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475467] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {tab.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
