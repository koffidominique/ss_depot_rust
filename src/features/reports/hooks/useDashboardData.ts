import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { apiClient } from '../../../services/api/createApiClient.ts';

export interface MonthlyDayRow {
  day: string;
  dayNum: string;
  fullDateLabel: string;
  revenue: number;
  collected: number;
  count: number;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useDashboardData() {
  const qc = useQueryClient();

  const { monthFrom, monthTo, monthLabel, daysInMonth, yearMonth } = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const ym = `${year}-${String(month + 1).padStart(2, '0')}`;
    const rawLabel = format(now, 'MMMM yyyy', { locale: fr });
    return {
      yearMonth: ym,
      monthFrom: `${ym}-01`,
      monthTo: `${ym}-${String(lastDay).padStart(2, '0')}`,
      monthLabel: rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1),
      daysInMonth: lastDay,
    };
  }, []);

  const today = todayIso();

  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiClient.getDashboard(),
  });

  const settingsQuery = useQuery({
    queryKey: ['settings'],
    queryFn: () =>
      typeof apiClient.getSettings === 'function'
        ? apiClient.getSettings().catch(() => null)
        : Promise.resolve(null),
  });

  const monthlyReportQuery = useQuery({
    queryKey: ['reports', 'current-month', monthFrom, monthTo],
    queryFn: () => apiClient.getReports(monthFrom, monthTo),
  });

  /**
   * Ventes et encaissements du jour — mêmes données que l'écran Rapports.
   * La permission ReportsRead n'est pas accordée à tous les rôles (caissier) :
   * on retombe alors sur l'historique des ventes, seule source autorisée.
   */
  const todayReportQuery = useQuery({
    queryKey: ['reports', 'today', today],
    queryFn: () => apiClient.getReports(today, today),
    retry: false,
  });

  const todaySalesFallbackQuery = useQuery({
    queryKey: ['sales', 'today-fallback', today],
    queryFn: () => apiClient.listSales({ page: 1, pageSize: 100 }),
    enabled: todayReportQuery.isError,
  });

  const clientsQuery = useQuery({
    queryKey: ['clients', 'count'],
    queryFn: () => apiClient.listClients(),
    select: (clients) => clients.length,
  });

  const productsCountQuery = useQuery({
    queryKey: ['products', 'count'],
    queryFn: () => apiClient.listProducts({ page: 1, pageSize: 1 }),
    select: (page) => page.total,
  });

  const consignmentsQuery = useQuery({
    queryKey: ['consignments', 'dashboard'],
    queryFn: () => apiClient.getConsignmentsOverview(),
  });

  const onboardingMutation = useMutation({
    mutationFn: (payload: {
      company_name?: string;
      company_legal_name?: string;
      phone?: string;
      address?: string;
      city?: string;
      country?: string;
      setup_completed: boolean;
    }) => apiClient.updateSettings(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const monthlyDailyRows = useMemo<MonthlyDayRow[]>(() => {
    const byDay = new Map<string, { revenue: number; collected: number; count: number }>();
    for (const pt of monthlyReportQuery.data?.dailySales ?? []) {
      byDay.set(pt.day, {
        revenue: Number(pt.revenue || 0),
        collected: Number(pt.collected || 0),
        count: Number(pt.count || 0),
      });
    }
    const rows: MonthlyDayRow[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = String(d).padStart(2, '0');
      const isoDay = `${yearMonth}-${dd}`;
      const match = byDay.get(isoDay);
      const parsedDate = new Date(`${isoDay}T12:00:00`);
      rows.push({
        day: isoDay,
        dayNum: dd,
        fullDateLabel: format(parsedDate, 'dd MMM yyyy', { locale: fr }),
        revenue: match?.revenue ?? 0,
        collected: match?.collected ?? 0,
        count: match?.count ?? 0,
      });
    }
    return rows;
  }, [monthlyReportQuery.data, daysInMonth, yearMonth]);

  const todaySnapshot = useMemo(() => {
    if (todayReportQuery.data?.commercial) {
      const commercial = todayReportQuery.data.commercial;
      return {
        count: commercial.count ?? 0,
        revenue: commercial.merchandise_revenue ?? 0,
        collected: commercial.paid_amount ?? 0,
      };
    }
    const sales = todaySalesFallbackQuery.data?.items ?? [];
    let revenue = 0;
    let collected = 0;
    let count = 0;
    for (const sale of sales) {
      if (!sale.created_at?.startsWith(today)) continue;
      if (sale.status === 'cancelled') continue;
      count += 1;
      revenue += sale.total_merchandise ?? 0;
      collected += sale.paid_amount ?? 0;
    }
    return { count, revenue, collected };
  }, [todayReportQuery.data, todaySalesFallbackQuery.data, today]);

  const packagingSnapshot = useMemo(() => {
    const balances = (consignmentsQuery.data?.clientBalances ?? []) as unknown as Array<{
      packaging_name: string;
      packaging_code: string;
      balance_pieces: number;
    }>;
    const byType = new Map<string, { name: string; code: string; pieces: number }>();
    let pendingCrates = 0;
    for (const balance of balances) {
      pendingCrates += balance.balance_pieces;
      const key = balance.packaging_code;
      const current = byType.get(key);
      if (current) {
        current.pieces += balance.balance_pieces;
      } else {
        byType.set(key, {
          name: balance.packaging_name,
          code: balance.packaging_code,
          pieces: balance.balance_pieces,
        });
      }
    }
    return {
      pendingCrates,
      cratesByType: Array.from(byType.values())
        .filter((entry) => entry.pieces > 0)
        .sort((a, b) => b.pieces - a.pieces),
    };
  }, [consignmentsQuery.data]);

  return {
    monthLabel,
    daysInMonth,
    dashboardQuery,
    settingsQuery,
    monthlyReportQuery,
    monthlyDailyRows,
    todayReportQuery,
    todaySnapshot,
    clientsCount: clientsQuery.data ?? 0,
    productsCount: productsCountQuery.data ?? 0,
    packagingSnapshot,
    onboardingMutation,
  };
}
