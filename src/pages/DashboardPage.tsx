import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, PackagePlus, Plus, ShoppingCart, WalletCards } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/common/States.tsx';
import { useDashboardData } from '../features/reports/hooks/useDashboardData.ts';
import {
  OnboardingBanner,
  OnboardingModal,
} from '../features/reports/components/DashboardOnboarding.tsx';
import { MonthlySalesChart } from '../features/reports/components/MonthlySalesChart.tsx';
import {
  DashboardBottomPanels,
  DashboardEssentialGrid,
  DashboardOverdueAlerts,
  DashboardTopProductsCard,
} from '../features/reports/components/DashboardPanels.tsx';

/* ============================================================================
 * Accueil — le gérant voit en un écran l'essentiel de sa journée
 * ============================================================================ */

export function DashboardPage() {
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [obError, setObError] = useState<string | null>(null);
  const [analysisOpen, setAnalysisOpen] = useState(false);

  const {
    monthLabel,
    daysInMonth,
    dashboardQuery,
    settingsQuery,
    monthlyReportQuery,
    monthlyDailyRows,
    todaySnapshot,
    clientsCount,
    productsCount,
    packagingSnapshot,
    onboardingMutation,
  } = useDashboardData();

  if (dashboardQuery.isLoading) return <LoadingState rows={6} />;
  if (dashboardQuery.error || !dashboardQuery.data) {
    return (
      <ErrorState
        message={
          dashboardQuery.error instanceof Error
            ? dashboardQuery.error.message
            : 'Erreur de chargement de l’accueil.'
        }
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const { kpis, lowStockProducts, topProducts, recentAudit } = dashboardQuery.data;
  const monthlyReport = monthlyReportQuery.data;
  const activeDaysCount = (monthlyReport?.dailySales ?? []).filter((d) => d.count > 0).length;
  const monthlyRevenue = monthlyReport?.commercial?.merchandise_revenue ?? 0;
  const monthlyCollected = monthlyReport?.commercial?.paid_amount ?? 0;
  const monthlySalesCount = monthlyReport?.commercial?.count ?? 0;
  const avgPerActiveDay = activeDaysCount > 0 ? Math.round(monthlyRevenue / activeDaysCount) : 0;
  const needsOnboarding = settingsQuery.data?.settings?.setup_completed === 0;

  return (
    <div className="space-y-5">
      {needsOnboarding && (
        <OnboardingBanner
          onOpenSetup={() => {
            setObError(null);
            setOnboardingOpen(true);
          }}
          onSkip={() => onboardingMutation.mutate({ setup_completed: true })}
          isSkipping={onboardingMutation.isPending}
        />
      )}

      <OnboardingModal
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        settings={settingsQuery.data?.settings}
        isPending={onboardingMutation.isPending}
        serverError={obError}
        onSave={(payload) =>
          onboardingMutation.mutate(payload, {
            onSuccess: () => {
              setOnboardingOpen(false);
              setObError(null);
            },
            onError: (err) => {
              setObError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
            },
          })
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#182230] dark:text-slate-100">
            Bonjour, voici l&apos;essentiel
          </h2>
          <p className="text-xs text-[#667085] dark:text-slate-400">
            Ventes, encaissements, dettes et casiers en temps réel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/purchases"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#182230] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <PackagePlus className="h-4 w-4 text-[#2563EB]" />
            Approvisionnement
          </Link>
          <Link
            to="/debts"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#182230] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <WalletCards className="h-4 w-4 text-[#D9901A]" />
            Encaisser
          </Link>
          <Link
            to="/sales/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            <ShoppingCart className="h-4 w-4" />
            Nouvelle vente
          </Link>
        </div>
      </div>

      <DashboardOverdueAlerts kpis={kpis} />

      <DashboardEssentialGrid
        kpis={kpis}
        metrics={{
          today: todaySnapshot,
          clientsCount,
          productsCount,
          pendingCrates: packagingSnapshot.pendingCrates,
          cratesByType: packagingSnapshot.cratesByType,
        }}
      />

      <div>
        <button
          type="button"
          onClick={() => setAnalysisOpen((open) => !open)}
          aria-expanded={analysisOpen}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111A2E] dark:hover:bg-slate-800/60"
        >
          <span>Analyse du mois · {monthLabel}</span>
          <ChevronDown
            className={`h-4 w-4 text-[#667085] transition-transform ${analysisOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {analysisOpen && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <MonthlySalesChart
                  monthLabel={monthLabel}
                  daysInMonth={daysInMonth}
                  monthlyDailyRows={monthlyDailyRows}
                  monthlyRevenue={monthlyRevenue}
                  monthlyCollected={monthlyCollected}
                  monthlySalesCount={monthlySalesCount}
                  activeDaysCount={activeDaysCount}
                  avgPerActiveDay={avgPerActiveDay}
                  isLoading={monthlyReportQuery.isLoading}
                  error={monthlyReportQuery.error}
                  onRetry={() => monthlyReportQuery.refetch()}
                />
              </div>
              <DashboardTopProductsCard topProducts={topProducts} />
            </div>
            <DashboardBottomPanels lowStockProducts={lowStockProducts} recentAudit={recentAudit} />
          </div>
        )}
      </div>
    </div>
  );
}
