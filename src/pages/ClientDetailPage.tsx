import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote, ListOrdered, RefreshCw, UserRound } from 'lucide-react';
import { apiClient } from '../services/api/createApiClient.ts';
import { useUiStore } from '../stores/uiStore.ts';
import { ErrorState, LoadingState } from '../components/common/States.tsx';
import { InlineAlert } from '../components/common/InlineAlert.tsx';
import { SaleDetailModal } from '../features/sales/components/SaleDetailModal.tsx';
import { SaleCancelModal } from '../features/sales/components/SaleCancelModal.tsx';
import { SaleReturnModal } from '../features/sales/components/SaleReturnModal.tsx';
import {
  DocumentPrintModal,
  type PrintableDocumentData,
} from '../components/documents/DocumentPrintModal.tsx';
import { useDebtsQueries } from '../features/clients/hooks/useDebtsData.ts';
import { useSalesHistoryMutations } from '../features/sales/hooks/useSalesHistoryData.ts';
import { ClientSummaryHeader } from '../features/clients/components/ClientSummaryHeader.tsx';
import { ClientOrdersTab } from '../features/clients/components/ClientOrdersTab.tsx';
import {
  ClientAccountTab,
  ClientPaymentModal,
} from '../features/clients/components/ClientAccountTab.tsx';
import { ClientEditModal } from '../features/clients/components/ClientEditModal.tsx';
import { ClientCreditModal } from '../features/clients/components/ClientCreditModal.tsx';
import {
  useClientPaymentMutations,
  useClientProfile,
} from '../features/clients/hooks/useClientProfile.ts';
import { editClientSchema, type EditClientValues } from '../features/clients/utils/clientSchemas.ts';
import type { Receivable, SaleDetail } from '../types/erp.ts';
import { cn } from '../utils/format.ts';

/* ============================================================================
 * Fiche client unifiée — Vue générale · Commandes · Compte & casiers
 * ============================================================================ */

type TabId = 'overview' | 'orders' | 'account';

const TABS: Array<{ id: TabId; label: string; icon: typeof UserRound }> = [
  { id: 'overview', label: 'Vue générale', icon: UserRound },
  { id: 'orders', label: 'Commandes', icon: ListOrdered },
  { id: 'account', label: 'Compte et casiers', icon: Banknote },
];

export function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const clientId = Number(params.id);
  const [tab, setTab] = useState<TabId>('overview');
  const [selectedSale, setSelectedSale] = useState<SaleDetail | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SaleDetail | null>(null);
  const [returnTarget, setReturnTarget] = useState<SaleDetail | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintableDocumentData | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Receivable | null>(null);
  const [packagingPayOpen, setPackagingPayOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);

  const setPosClientId = useUiStore((store) => store.setPosClientId);
  const clearCart = useUiStore((store) => store.clearCart);

  const profile = useClientProfile(Number.isFinite(clientId) ? clientId : null);
  const { payReceivableMutation, payPackagingMutation } = useClientPaymentMutations(
    Number.isFinite(clientId) ? clientId : null
  );

  const { activeMethods } = useDebtsQueries(null);
  const refundMethods = useMemo(
    () =>
      activeMethods.length > 0
        ? activeMethods
        : [{ code: 'cash', label: 'Espèces', is_cash: 1, active: 1 }],
    [activeMethods]
  );
  const defaultRefundMethodFor = (sale: SaleDetail | null) => {
    const firstCode = sale?.payments?.[0]?.method_code;
    if (firstCode && refundMethods.some((m) => m.code === firstCode)) return firstCode;
    return refundMethods[0]?.code || 'cash';
  };

  const { cancelMutation, returnMutation } = useSalesHistoryMutations({
    onCancelled: (updated) => {
      setCancelTarget(null);
      setSelectedSale(updated);
      setErrorMsg(null);
      profile.refetch();
    },
    onReturned: (updated) => {
      setReturnTarget(null);
      setSelectedSale(updated);
      setErrorMsg(null);
      profile.refetch();
    },
    onError: setErrorMsg,
  });

  const editForm = useForm<EditClientValues>({
    resolver: zodResolver(editClientSchema),
    defaultValues: {
      name: '',
      client_type: 'particulier',
      phone: '',
      address: '',
      city: '',
      email: '',
      contact_person: '',
      is_active: true,
    },
  });

  if (!Number.isFinite(clientId) || clientId <= 0) {
    return <Navigate to="/clients" replace />;
  }

  if (profile.isLoading) return <LoadingState rows={7} />;

  if (profile.isError || !profile.client) {
    return (
      <ErrorState
        message="Ce client est introuvable ou a été supprimé. Revenez à la liste des clients pour continuer."
        onRetry={profile.refetch}
      />
    );
  }

  const client = profile.client;
  const summary = profile.summary;
  const openReceivables = profile.receivables.filter(
    (r) => r.status !== 'cancelled' && r.remaining_amount > 0
  );

  const openNewSale = () => {
    clearCart();
    setPosClientId(client.id);
    navigate('/sales/new');
  };

  const openEdit = () => {
    editForm.reset({
      name: client.name,
      client_type: client.client_type,
      phone: client.phone || '',
      address: client.address || '',
      city: client.city || '',
      email: client.email || '',
      contact_person: client.contact_person || '',
      is_active: client.is_active === 1,
    });
    setErrorMsg(null);
    setEditOpen(true);
  };

  const openPayment = async () => {
    setErrorMsg(null);
    if (openReceivables.length === 0) return;
    const first = openReceivables[0];
    try {
      // Le détail de la vente charge les moyens de paiement réellement disponibles.
      await apiClient.getSaleDetail(first.sale_id);
    } catch {
      // Ignoré : la sélection du moyen reste locale.
    }
    setPaymentTarget(first);
  };

  const openSaleDetail = async (saleId: number) => {
    setErrorMsg(null);
    try {
      const detail = await apiClient.getSaleDetail(saleId);
      setSelectedSale(detail);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de charger la vente.');
    }
  };

  return (
    <div className="space-y-5">
      {errorMsg && (
        <InlineAlert message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      <ClientSummaryHeader
        client={client}
        summary={summary}
        onNewSale={openNewSale}
        onRecordPayment={() => void openPayment()}
        onOpenHistory={() => setTab('orders')}
        onEdit={openEdit}
        onEditCredit={() => setCreditOpen(true)}
      />

      <div
        role="tablist"
        aria-label="Sections de la fiche client"
        className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800"
      >
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                '-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors',
                active
                  ? 'border-[#2563EB] text-[#2563EB] dark:text-[#60A5FA]'
                  : 'border-transparent text-[#667085] hover:text-[#182230] dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-sm font-semibold">Dernières commandes</h3>
            <ClientOrdersTab
              sales={profile.sales.slice(0, 5)}
              onOpenSale={(id) => void openSaleDetail(id)}
              isLoading={profile.salesQuery.isLoading}
            />
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Voir toutes les commandes →
            </button>
          </section>

          <aside className="space-y-3">
            <h3 className="font-display text-sm font-semibold">Informations</h3>
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111A2E]">
              {[
                ['Type de client', client.client_type === 'professionnel' ? 'Professionnel' : 'Particulier'],
                ['Téléphone', client.phone || '—'],
                ['Adresse', [client.address, client.city].filter(Boolean).join(', ') || '—'],
                ['E-mail', client.email || '—'],
                ['Contact', client.contact_person || '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="text-[#667085] dark:text-slate-400">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] text-[#667085] dark:border-slate-800 dark:bg-[#111A2E] dark:text-slate-400">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-semibold text-[#182230] dark:text-slate-200">Situation</span>
                <button
                  type="button"
                  onClick={profile.refetch}
                  className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  Actualiser
                </button>
              </div>
              Dette commerciale {summary.openReceivable > 0 ? 'en cours' : 'soldée'} ·{' '}
              {summary.pendingPieces} casier(s) à récupérer ·{' '}
              {openReceivables.length} facture(s) ouverte(s).
            </div>
          </aside>
        </div>
      )}

      {tab === 'orders' && (
        <ClientOrdersTab
          sales={profile.sales}
          onOpenSale={(id) => void openSaleDetail(id)}
          isLoading={profile.salesQuery.isLoading}
        />
      )}

      {tab === 'account' && (
        <ClientAccountTab
          receivables={profile.receivables}
          balances={profile.balances}
          obligations={profile.obligations}
          packagingDashboard={profile.packagingDashboard}
          onPayReceivable={(receivable) => setPaymentTarget(receivable)}
          onPayPackaging={() => setPackagingPayOpen(true)}
          onOpenSale={(id) => void openSaleDetail(id)}
        />
      )}

      <ClientPaymentModal
        open={Boolean(paymentTarget)}
        receivable={paymentTarget}
        activeMethods={activeMethods}
        error={payReceivableMutation.isError ? (payReceivableMutation.error as Error).message : null}
        isPending={payReceivableMutation.isPending}
        onClose={() => setPaymentTarget(null)}
        onSubmit={(args) => {
          if (!paymentTarget) return;
          payReceivableMutation.mutate(
            { receivableId: paymentTarget.id, note: args.note, parts: args.parts },
            {
              onSuccess: () => {
                setPaymentTarget(null);
                profile.refetch();
              },
            }
          );
        }}
      />

      <ClientPaymentModal
        open={packagingPayOpen}
        receivable={
          profile.packagingDashboard && profile.packagingDashboard.packaging_financial_debt > 0
            ? ({
                id: 0,
                sale_id: 0,
                sale_reference: 'Emballages',
                sale_date: new Date().toISOString(),
                sale_total: profile.packagingDashboard.packaging_financial_debt,
                client_id: client.id,
                client_name: client.name,
                client_code: client.code,
                client_phone: client.phone,
                initial_amount: profile.packagingDashboard.packaging_financial_debt,
                remaining_amount: profile.packagingDashboard.packaging_financial_debt,
                due_date: null,
                status: 'open',
                created_at: new Date().toISOString(),
              } satisfies Receivable)
            : null
        }
        activeMethods={activeMethods}
        error={payPackagingMutation.isError ? (payPackagingMutation.error as Error).message : null}
        isPending={payPackagingMutation.isPending}
        onClose={() => setPackagingPayOpen(false)}
        onSubmit={(args) => {
          payPackagingMutation.mutate(
            { parts: args.parts, note: args.note },
            {
              onSuccess: () => {
                setPackagingPayOpen(false);
                profile.refetch();
              },
            }
          );
        }}
      />

      <ClientEditModal
        target={editOpen ? client : null}
        onClose={() => setEditOpen(false)}
        form={editForm}
        error={errorMsg}
        isPending={false}
        onSubmit={(values) => {
          void apiClient
            .updateClient(client.id, {
              name: values.name,
              client_type: values.client_type,
              phone: values.phone,
              address: values.address,
              city: values.city,
              email: values.email,
              contact_person: values.contact_person,
              is_active: values.is_active,
            })
            .then(() => {
              setEditOpen(false);
              profile.refetch();
            })
            .catch((err: unknown) =>
              setErrorMsg(err instanceof Error ? err.message : 'Erreur mise à jour client.')
            );
        }}
      />

      <ClientCreditModal
        target={creditOpen ? client : null}
        onClose={() => setCreditOpen(false)}
        error={errorMsg}
        isPending={false}
        onSubmit={(values) => {
          void apiClient
            .updateClientCredit(client.id, {
              credit_policy: values.credit_policy,
              credit_limit: values.credit_policy === 'limited' ? values.credit_limit : null,
              payment_terms_days: values.credit_policy === 'forbidden' ? 0 : values.payment_terms_days,
            })
            .then(() => {
              setCreditOpen(false);
              profile.refetch();
            })
            .catch((err: unknown) =>
              setErrorMsg(err instanceof Error ? err.message : 'Erreur mise à jour crédit.')
            );
        }}
      />

      <SaleDetailModal
        sale={selectedSale}
        actionError={errorMsg}
        onClose={() => setSelectedSale(null)}
        onPrint={setPrintDoc}
        onOpenReturn={setReturnTarget}
        onOpenCancel={setCancelTarget}
      />
      <SaleCancelModal
        sale={cancelTarget}
        defaultMethodCode={defaultRefundMethodFor(cancelTarget)}
        refundMethods={refundMethods}
        serverError={errorMsg}
        isPending={cancelMutation.isPending}
        onClose={() => setCancelTarget(null)}
        onConfirm={(args) => {
          setErrorMsg(null);
          cancelMutation.mutate(args);
        }}
      />
      <SaleReturnModal
        sale={returnTarget}
        defaultMethodCode={defaultRefundMethodFor(returnTarget)}
        refundMethods={refundMethods}
        serverError={errorMsg}
        isPending={returnMutation.isPending}
        onClose={() => setReturnTarget(null)}
        onConfirm={(args) => {
          setErrorMsg(null);
          returnMutation.mutate(args);
        }}
      />
      <DocumentPrintModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </div>
  );
}
