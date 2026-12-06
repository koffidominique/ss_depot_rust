import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  DatabaseBackup,
  FileText,
  Home,
  Landmark,
  Package,
  Receipt,
  ReceiptText,
  Repeat,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';

/* ============================================================================
 * Référentiel de navigation DEPOTPRO — source unique de vérité
 * ----------------------------------------------------------------------------
 * Sept sections maximum, un seul niveau de sous-pages. La sidebar, la barre
 * d'onglets, le fil d'Ariane, la recherche globale et la barre mobile lisent
 * tous ce fichier : les intitulés restent cohérents partout.
 * ============================================================================ */

export interface NavLeaf {
  to: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  description: string;
  leaves: NavLeaf[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'home',
    label: 'Accueil',
    to: '/',
    icon: Home,
    description: "Ventes, encaissements, dettes et casiers du jour",
    leaves: [],
  },
  {
    id: 'sales',
    label: 'Ventes',
    to: '/sales/new',
    icon: ShoppingCart,
    description: 'Vendre, enregistrer une commande et retrouver les reçus',
    leaves: [
      { to: '/sales/new', label: 'Nouvelle vente', icon: ShoppingCart },
      { to: '/orders', label: 'Commandes mixtes', icon: ClipboardCheck },
      { to: '/sales', label: 'Historique des ventes', icon: ReceiptText },
      { to: '/commercial-documents', label: 'Reçus & bons de commande', icon: FileText },
    ],
  },
  {
    id: 'clients',
    label: 'Clients',
    to: '/clients',
    icon: Users,
    description: 'Fiches clients, dettes commerciales et casiers',
    leaves: [{ to: '/debts', label: 'Créances clients', icon: WalletCards }],
  },
  {
    id: 'products',
    label: 'Produits',
    to: '/products',
    icon: Package,
    description: "Catalogue, prix d'achat et de vente, conditionnements",
    leaves: [],
  },
  {
    id: 'supply',
    label: 'Approvisionnement',
    to: '/purchases',
    icon: Truck,
    description: 'Commandes fournisseurs, réceptions et dettes fournisseurs',
    leaves: [
      { to: '/purchases', label: 'Commandes & réceptions', icon: ClipboardList },
      { to: '/suppliers', label: 'Fournisseurs', icon: Truck },
    ],
  },
  {
    id: 'manage',
    label: 'Gestion',
    to: '/stock',
    icon: Boxes,
    description: 'Stocks, casiers, caisse, dépenses, rapports et sauvegardes',
    leaves: [
      { to: '/stock', label: 'Stocks', icon: Boxes },
      { to: '/inventories', label: 'Inventaires', icon: ClipboardCheck },
      { to: '/consignments', label: 'Casiers & emballages', icon: Repeat },
      { to: '/cash', label: 'Caisse', icon: Landmark },
      { to: '/expenses', label: 'Dépenses', icon: Receipt },
      { to: '/reports', label: 'Rapports', icon: BarChart3 },
      { to: '/backups', label: 'Sauvegardes', icon: DatabaseBackup },
    ],
  },
  {
    id: 'settings',
    label: 'Paramètres',
    to: '/settings',
    icon: Settings,
    description: 'Informations du dépôt, moyens de paiement, sécurité et PIN',
    leaves: [],
  },
];

/** Titres affichés dans l'en-tête de page (h1). */
export const PAGE_TITLES: Record<string, string> = {
  '/': 'Accueil',
  '/sales/new': 'Nouvelle vente',
  '/orders': 'Commandes mixtes',
  '/sales': 'Historique des ventes',
  '/commercial-documents': 'Reçus & bons de commande',
  '/clients': 'Clients',
  '/debts': 'Créances clients',
  '/products': 'Produits',
  '/purchases': 'Approvisionnement',
  '/suppliers': 'Fournisseurs',
  '/stock': 'Stocks',
  '/inventories': 'Inventaires',
  '/consignments': 'Casiers & emballages',
  '/cash': 'Caisse',
  '/expenses': 'Dépenses',
  '/reports': 'Rapports',
  '/backups': 'Sauvegardes',
  '/settings': 'Paramètres',
};

export function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function isClientDetailPath(pathname: string): boolean {
  return /^\/clients\/\d+$/.test(normalizePath(pathname));
}

export function isProductDetailPath(pathname: string): boolean {
  return /^\/products\/\d+$/.test(normalizePath(pathname));
}

export function sectionForPath(pathname: string): NavSection | null {
  const path = normalizePath(pathname);
  if (isClientDetailPath(path)) {
    return NAV_SECTIONS.find((section) => section.id === 'clients') ?? null;
  }
  if (isProductDetailPath(path)) {
    return NAV_SECTIONS.find((section) => section.id === 'products') ?? null;
  }
  return (
    NAV_SECTIONS.find(
      (section) => section.to === path || section.leaves.some((leaf) => leaf.to === path)
    ) ?? null
  );
}

export interface PageMeta {
  title: string;
  section: NavSection | null;
  activePath: string;
}

export function resolvePageMeta(pathname: string): PageMeta {
  const path = normalizePath(pathname);
  if (isClientDetailPath(path)) {
    return { title: 'Fiche client', section: sectionForPath(path), activePath: '/clients' };
  }
  if (isProductDetailPath(path)) {
    return { title: 'Fiche produit', section: sectionForPath(path), activePath: '/products' };
  }
  return {
    title: PAGE_TITLES[path] ?? 'DEPOTPRO',
    section: sectionForPath(path),
    activePath: path,
  };
}

/** Onglets horizontaux d'une section (page d'entrée + sous-pages, dédoublonnés). */
export function sectionTabs(section: NavSection): NavLeaf[] {
  const entry = section.leaves.find((leaf) => leaf.to === section.to);
  const tabs: NavLeaf[] = [{ to: section.to, label: entry?.label ?? section.label, icon: entry?.icon ?? section.icon }];
  for (const leaf of section.leaves) {
    if (leaf.to !== section.to) tabs.push(leaf);
  }
  return tabs;
}

/** Liste plate utilisée par la recherche globale (écrans). */
export function searchableScreens(): Array<{
  title: string;
  subtitle: string;
  to: string;
  keywords: string;
}> {
  const screens: Array<{ title: string; subtitle: string; to: string; keywords: string }> = [];
  for (const section of NAV_SECTIONS) {
    screens.push({
      title: section.label,
      subtitle: section.description,
      to: section.to,
      keywords: `${section.label} ${section.description}`.toLowerCase(),
    });
    for (const leaf of section.leaves) {
      if (leaf.to === section.to) continue;
      screens.push({
        title: leaf.label,
        subtitle: section.label,
        to: leaf.to,
        keywords: `${leaf.label} ${section.label}`.toLowerCase(),
      });
    }
  }
  return screens;
}
