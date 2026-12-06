import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../services/api/createApiClient.ts';
import { newRequestKey } from '../../../utils/format.ts';
import type { Client, SaleSummary } from '../../../types/erp.ts';

/* ============================================================================
 * Fiche client unifiée — données, agrégats et actions
 * ----------------------------------------------------------------------------
 * Réutilise exclusivement des endpoints existants :
 *   listClients / listSales / listReceivables / getConsignmentsOverview /
 *   listPackagingObligations / getPackagingDashboard / payReceivable /
 *   payPackagingDebt
 * ============================================================================ */

export interface ClientBalanceItem {
  id: number;
  client_id: number;
  packaging_name: string;
  packaging_code: string;
  balance_pieces: number;
  deposit_held_amount: number;
}

export interface ClientObligationItem {
  id: number;
  sale_id: number;
  sale_reference: string | null;
  client_id: number | null;
  returnable_id: number;
  pieces: number;
  returned_pieces: number;
  pending_pieces: number;
  unit_value: number;
  total_reference_value: number;
  due_date: string | null;
  overdue: boolean;
  status: string;
}

export interface ClientFinancialSummary {
  totalPurchases: number;
  totalCollected: number;
  openReceivable: number;
  pendingPieces: number;
  depositHeld: number;
  salesCount: number;
}

export function summarizeClient(
  sales: SaleSummary[],
  receivables: Array<{ status: string; remaining_amount: number }>,
  balances: ClientBalanceItem[]
): ClientFinancialSummary {
  const validSales = sales.filter((sale) => sale.status !== 'cancelled');
  return {
    salesCount: validSales.length,
    totalPurchases: validSales.reduce((sum, sale) => sum + sale.total_merchandise, 0),
    totalCollected: validSales.reduce((sum, sale) => sum + sale.paid_amount, 0),
    openReceivable: receivables
      .filter((r) => r.status !== 'cancelled')
      .reduce((sum, r) => sum + r.remaining_amount, 0),
    pendingPieces: balances.reduce((sum, b) => sum + b.balance_pieces, 0),
    depositHeld: balances.reduce((sum, b) => sum + b.deposit_held_amount, 0),
  };
}

export function useClientProfile(clientId: number | null) {
  const enabled = clientId !== null && Number.isFinite(clientId) && clientId > 0;

  const clientsQuery = useQuery({
    queryKey: ['clients'],
    queryFn: () => apiClient.listClients(),
    staleTime: 30_000,
  });

  const salesQuery = useQuery({
    queryKey: ['sales', 'client-profile', clientId],
    queryFn: () => apiClient.listSales({ page: 1, pageSize: 100 }),
    enabled,
    placeholderData: { items: [], total: 0, page: 1, pageSize: 100, totalPages: 1 },
  });

  const receivablesQuery = useQuery({
    queryKey: ['receivables'],
    queryFn: () => apiClient.listReceivables(),
    enabled,
  });

  const consignmentsQuery = useQuery({
    queryKey: ['consignments'],
    queryFn: () => apiClient.getConsignmentsOverview(),
    enabled,
  });

  const obligationsQuery = useQuery({
    queryKey: ['packaging-obligations', clientId],
    queryFn: () => apiClient.listPackagingObligations(clientId ?? undefined),
    enabled,
  });

  const packagingDashboardQuery = useQuery({
    queryKey: ['packaging-dashboard', clientId],
    queryFn: () => apiClient.getPackagingDashboard(clientId as number),
    enabled,
  });

  const client: Client | undefined = (clientsQuery.data ?? []).find((c) => c.id === clientId);
  const sales: SaleSummary[] = (salesQuery.data?.items ?? []).filter(
    (sale) => sale.client_id === clientId
  );
  const receivables = (receivablesQuery.data ?? []).filter((r) => r.client_id === clientId);
  const balances = ((consignmentsQuery.data?.clientBalances ?? []) as unknown as ClientBalanceItem[])
    .filter((b) => b.client_id === clientId);
  const obligations = (obligationsQuery.data ?? []).filter(
    (o) => o.client_id === clientId && o.pending_pieces > 0
  ) as ClientObligationItem[];

  const summary = summarizeClient(sales, receivables, balances);

  const payments = sales.flatMap((sale) => {
    // Les paiements détaillés sont chargés à la demande (getSaleDetail) ;
    // pour la synthèse, on se base sur le cumul de la vente.
    return sale.paid_amount > 0
      ? [{ sale, amount: sale.paid_amount, date: sale.created_at }]
      : [];
  });

  return {
    enabled,
    client,
    clientQuery: clientsQuery,
    sales,
    salesQuery,
    receivables,
    receivablesQuery,
    balances,
    consignmentsQuery,
    obligations,
    obligationsQuery,
    packagingDashboard: packagingDashboardQuery.data,
    packagingDashboardQuery,
    summary,
    payments,
    isLoading: clientsQuery.isLoading,
    isError: clientsQuery.isError,
    refetch: () => {
      void clientsQuery.refetch();
      void salesQuery.refetch();
      void receivablesQuery.refetch();
      void consignmentsQuery.refetch();
      void obligationsQuery.refetch();
      void packagingDashboardQuery.refetch();
    },
  };
}

export function useClientPaymentMutations(clientId: number | null) {
  const qc = useQueryClient();

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['receivables'] });
    qc.invalidateQueries({ queryKey: ['clients'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['cash'] });
    qc.invalidateQueries({ queryKey: ['sales'] });
    qc.invalidateQueries({ queryKey: ['packaging-dashboard'] });
    qc.invalidateQueries({ queryKey: ['packaging-obligations'] });
    qc.invalidateQueries({ queryKey: ['consignments'] });
  };

  const payReceivableMutation = useMutation({
    mutationFn: (args: {
      receivableId: number;
      note?: string;
      parts: Array<{ method_code: string; amount: number }>;
    }) =>
      apiClient.payReceivable(args.receivableId, {
        request_key: newRequestKey('recpay'),
        note: args.note,
        parts: args.parts.filter((part) => part.amount > 0),
      }),
    onSuccess: invalidate,
  });

  const payPackagingMutation = useMutation({
    mutationFn: (args: { parts: Array<{ method_code: string; amount: number }>; note?: string }) =>
      apiClient.payPackagingDebt({
        client_id: clientId as number,
        parts: args.parts.filter((part) => part.amount > 0),
        request_key: newRequestKey('pkgpay'),
        note: args.note,
      }),
    onSuccess: invalidate,
  });

  return { payReceivableMutation, payPackagingMutation };
}
