import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  PackageOpen,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react';
import type { DashboardData } from '../../../types/erp.ts';
import { formatFcfa } from '../../../utils/format.ts';
import { cn } from '../../../utils/format.ts';

/* ============================================================================
 * Accueil — indicateurs essentiels du gérant
 * ----------------------------------------------------------------------------
 * 7 cartes : ventes du jour, encaissements, créances, clients, produits,
 * alertes de stock, casiers à récupérer. Les échéances en retard restent
 * signalées en bandeau au-dessus.
 * ============================================================================ */

export interface TodaySnapshot {
  count: number;
  revenue: number;
  collected: number;
}

export interface ClientPackagingSnapshot {
  clientsCount: number;
  productsCount: number;
  pendingCrates: number;
  cratesByType: Array<{ name: string; code: string; pieces: number }>;
}

interface AccueilMetrics {
  today: TodaySnapshot;
  clientsCount: number;
  productsCount: number;
  pendingCrates: number;
  cratesByType: Array<{ name: string; code: string; pieces: number }>;
}

function KpiTile({
  label,
  value,
  hint,
  tone = 'default',
  to,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'accent';
  to?: string;
  icon: typeof ShoppingCart;
}) {
  const toneClass =
    tone === 'success'
      ? 'text-[#16A36A] dark:text-emerald-400'
      : tone === 'warning'
        ? 'text-[#D9901A] dark:text-amber-400'
        : tone === 'danger'
          ? 'text-[#DC4545] dark:text-rose-400'
          : tone === 'accent'
            ? 'text-[#2563EB] dark:text-[#60A5FA]'
            : 'text-[#182230] dark:text-slate-100';

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#667085] dark:text-slate-400">{label}</span>
        <Icon className="h-4 w-4 text-slate-400 dark:text-slate-500" aria-hidden="true" />
      </div>
      <div className={cn('font-mono-num mt-1.5 text-xl font-bold tracking-tight', toneClass)}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">{hint}</div>}
    </>
  );

  const className =
    'block rounded-xl border border-slate-200 bg-white p-4 transition-colors dark:border-slate-800 dark:bg-[#111A2E]';

  return to ? (
    <Link to={to} className={cn(className, 'hover:border-[#2563EB]/40 hover:bg-blue-50/30 dark:hover:bg-slate-800/60')}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

export function DashboardOverdueAlerts({ kpis }: { kpis: DashboardData['kpis'] }) {
  const overdueReceivablesCount = kpis.overdueReceivablesCount ?? 0;
  const overdueReceivablesTotal = kpis.overdueReceivablesTotal ?? 0;
  const overdueSupplierDebtsCount = kpis.overdueSupplierDebtsCount ?? 0;
  const overdueSupplierDebtsTotal = kpis.overdueSupplierDebtsTotal ?? 0;

  if (overdueReceivablesCount === 0 && overdueSupplierDebtsCount === 0) return null;

  return (
    <div role="region" aria-label="Alertes d'échéances dépassées" className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {overdueReceivablesCount > 0 && (
        <Link
          to="/debts"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs hover:bg-amber-100/70 dark:border-amber-900/60 dark:bg-amber-950/30 dark:hover:bg-amber-950/50"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#D9901A]" />
            <div>
              <div className="font-semibold text-[#182230] dark:text-amber-200">
                {overdueReceivablesCount} créance(s) client en retard
              </div>
              <div className="font-mono-num text-[#667085] dark:text-amber-300/80">
                Encours échu : {formatFcfa(overdueReceivablesTotal)}
              </div>
            </div>
          </div>
          <span className="shrink-0 whitespace-nowrap font-semibold text-[#D9901A] dark:text-amber-300">
            Encaisser →
          </span>
        </Link>
      )}
      {overdueSupplierDebtsCount > 0 && (
        <Link
          to="/suppliers"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50/80 px-4 py-3 text-xs hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:hover:bg-rose-950/50"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC4545]" />
            <div>
              <div className="font-semibold text-[#182230] dark:text-rose-200">
                {overdueSupplierDebtsCount} dette(s) fournisseur échue(s)
              </div>
              <div className="font-mono-num text-[#667085] dark:text-rose-300/80">
                Solde à régler : {formatFcfa(overdueSupplierDebtsTotal)}
              </div>
            </div>
          </div>
          <span className="shrink-0 whitespace-nowrap font-semibold text-[#DC4545] dark:text-rose-300">
            Régler →
          </span>
        </Link>
      )}
    </div>
  );
}

export function DashboardEssentialGrid({
  kpis,
  metrics,
}: {
  kpis: DashboardData['kpis'];
  metrics: AccueilMetrics;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile
        label="Ventes du jour"
        value={formatFcfa(metrics.today.revenue)}
        hint={`${metrics.today.count} vente(s) aujourd'hui`}
        tone="accent"
        to="/sales"
        icon={ShoppingCart}
      />
      <KpiTile
        label="Encaissements du jour"
        value={formatFcfa(metrics.today.collected)}
        hint="Espèces et paiements numériques"
        tone="success"
        icon={Wallet}
      />
      <KpiTile
        label="Créances clients"
        value={formatFcfa(kpis.receivablesTotal)}
        hint={`${kpis.receivablesCount} facture(s) en attente`}
        tone={kpis.receivablesTotal > 0 ? 'warning' : 'default'}
        to="/debts"
        icon={Users}
      />
      <KpiTile
        label="Clients"
        value={String(metrics.clientsCount)}
        hint="Fiches clients enregistrées"
        to="/clients"
        icon={Users}
      />
      <KpiTile
        label="Produits"
        value={String(metrics.productsCount)}
        hint="Références actives au catalogue"
        to="/products"
        icon={ShoppingCart}
      />
      <KpiTile
        label="Alertes de stock"
        value={`${kpis.lowStockCount} faible(s)`}
        hint={
          kpis.outOfStockCount > 0
            ? `${kpis.outOfStockCount} rupture(s) à réapprovisionner`
            : 'Aucune rupture de stock'
        }
        tone={kpis.outOfStockCount > 0 ? 'danger' : kpis.lowStockCount > 0 ? 'warning' : 'success'}
        to="/stock"
        icon={AlertTriangle}
      />
      <KpiTile
        label="Casiers à récupérer"
        value={`${metrics.pendingCrates} pièce(s)`}
        hint={
          metrics.cratesByType.length > 0
            ? metrics.cratesByType
                .slice(0, 2)
                .map((crate) => `${crate.name} : ${crate.pieces}`)
                .join(' · ')
            : 'Aucun casier en circulation'
        }
        tone={metrics.pendingCrates > 0 ? 'accent' : 'success'}
        to="/consignments"
        icon={PackageOpen}
      />
      <KpiTile
        label="Caisse"
        value={kpis.cashSessionOpen ? formatFcfa(kpis.cashPhysicalTheoretical) : 'Fermée'}
        hint={
          kpis.cashSessionOpen
            ? `${kpis.cashSessionReference ?? ''} · Numérique ${formatFcfa(kpis.digitalSessionTotal)}`
            : 'Ouvrez une session pour encaisser'
        }
        tone={kpis.cashSessionOpen ? 'default' : 'warning'}
        to="/cash"
        icon={Wallet}
      />
    </div>
  );
}
