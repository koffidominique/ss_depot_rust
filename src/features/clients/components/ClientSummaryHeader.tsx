import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  History,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldAlert,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { formatDate, formatFcfa } from '../../../utils/format.ts';
import type { Client } from '../../../types/erp.ts';
import type { ClientFinancialSummary } from '../hooks/useClientProfile.ts';

/* ============================================================================
 * En-tête de la fiche client unifiée : identité + situation du compte
 * ============================================================================ */

const CLIENT_TYPE_LABELS: Record<string, string> = {
  particulier: 'Particulier',
  professionnel: 'Professionnel (maquis, bar, hôtel)',
};

function creditPolicyLabel(client: Client): string {
  if (client.credit_policy === 'forbidden') return 'Comptant uniquement';
  if (client.credit_policy === 'unlimited') return 'Crédit sans plafond';
  return `Plafond ${formatFcfa(client.credit_limit)} · ${client.payment_terms_days} j`;
}

export function ClientSummaryHeader({
  client,
  summary,
  onNewSale,
  onRecordPayment,
  onOpenHistory,
  onEdit,
  onEditCredit,
}: {
  client: Client;
  summary: ClientFinancialSummary;
  onNewSale: () => void;
  onRecordPayment: () => void;
  onOpenHistory: () => void;
  onEdit: () => void;
  onEditCredit: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Link
            to="/clients"
            aria-label="Retour à la liste des clients"
            className="mt-0.5 rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display truncate text-lg font-semibold text-[#182230] dark:text-slate-100">
                {client.name}
              </h2>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#475467] dark:bg-slate-800 dark:text-slate-300">
                {client.code}
              </span>
              {client.is_active === 0 && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  Archivé
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085] dark:text-slate-400">
              <span>{CLIENT_TYPE_LABELS[client.client_type] ?? client.client_type}</span>
              {client.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  {client.phone}
                </span>
              )}
              {client.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {[client.address, client.city].filter(Boolean).join(', ')}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                Créé le {formatDate((client as Client & { created_at?: string }).created_at)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Modifier
          </button>
          <button
            type="button"
            onClick={onEditCredit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Crédit
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <History className="h-3.5 w-3.5" />
            Consulter l&apos;historique
          </button>
          <button
            type="button"
            onClick={() => void onRecordPayment()}
            disabled={summary.openReceivable <= 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#16A36A] hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <Wallet className="h-3.5 w-3.5" />
            Enregistrer un paiement
          </button>
          <button
            type="button"
            onClick={onNewSale}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <ShoppingCart className="h-3.5 w-3.5" />
            Nouvelle vente
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-[#667085] dark:text-slate-400">
            Dette commerciale
          </dt>
          <dd
            className={`font-mono-num mt-1 text-lg font-bold ${
              summary.openReceivable > 0 ? 'text-[#D9901A]' : 'text-[#16A36A]'
            }`}
          >
            {formatFcfa(summary.openReceivable)}
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            {creditPolicyLabel(client)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-[#667085] dark:text-slate-400">
            Paiements effectués
          </dt>
          <dd className="font-mono-num mt-1 text-lg font-bold text-[#16A36A]">
            {formatFcfa(summary.totalCollected)}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-[#667085] dark:text-slate-400">
            Total des achats
          </dt>
          <dd className="font-mono-num mt-1 text-lg font-bold">
            {formatFcfa(summary.totalPurchases)}
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            {summary.salesCount} vente(s)
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-[#667085] dark:text-slate-400">
            Casiers à récupérer
          </dt>
          <dd
            className={`font-mono-num mt-1 text-lg font-bold ${
              summary.pendingPieces > 0 ? 'text-[#2563EB]' : ''
            }`}
          >
            {summary.pendingPieces} pièce(s)
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            Caution détenue : {formatFcfa(summary.depositHeld)}
          </div>
        </div>
      </dl>
    </div>
  );
}
