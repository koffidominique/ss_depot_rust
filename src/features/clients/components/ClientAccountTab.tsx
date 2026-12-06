import { useState } from 'react';
import { AlertTriangle, Banknote, PackageOpen, Wallet } from 'lucide-react';
import { EmptyState } from '../../../components/common/States.tsx';
import { MoneyInput } from '../../../components/common/MoneyInput.tsx';
import { ModalDialog } from '../../../components/dialogs/ModalDialog.tsx';
import type { PaymentMethodConfig, Receivable } from '../../../types/erp.ts';
import { formatDate, formatFcfa } from '../../../utils/format.ts';
import type { ClientBalanceItem, ClientObligationItem } from '../hooks/useClientProfile.ts';

/* ============================================================================
 * Onglet « Compte & casiers » — dettes commerciales + obligations de retour
 * ============================================================================ */

export function ClientAccountTab({
  receivables,
  balances,
  obligations,
  packagingDashboard,
  onPayReceivable,
  onPayPackaging,
  onOpenSale,
}: {
  receivables: Receivable[];
  balances: ClientBalanceItem[];
  obligations: ClientObligationItem[];
  packagingDashboard?: {
    client_id: number;
    commercial_debt: number;
    packaging_financial_debt: number;
    pending_pieces: number;
    pending_reference_value: number;
    total_financial_due: number;
  };
  onPayReceivable: (receivable: Receivable) => void;
  onPayPackaging: () => void;
  onOpenSale: (saleId: number) => void;
}) {
  const openReceivables = receivables.filter(
    (r) => r.status !== 'cancelled' && r.remaining_amount > 0
  );
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display inline-flex items-center gap-2 text-sm font-semibold">
            <Wallet className="h-4 w-4 text-[#D9901A]" aria-hidden="true" />
            Dettes commerciales
          </h3>
          <span className="font-mono-num text-xs font-semibold text-[#D9901A]">
            {formatFcfa(openReceivables.reduce((sum, r) => sum + r.remaining_amount, 0))}
          </span>
        </div>

        {openReceivables.length === 0 ? (
          <EmptyState
            title="Aucune dette commerciale"
            description="Toutes les factures de ce client sont réglées."
          />
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111A2E]">
            {openReceivables.map((receivable) => {
              const overdue =
                receivable.due_date && receivable.remaining_amount > 0 && receivable.due_date < today;
              return (
                <li key={receivable.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSale(receivable.sale_id)}
                        className="font-mono-num text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        {receivable.sale_reference}
                      </button>
                      {overdue && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#DC4545] dark:bg-rose-950/40">
                          <AlertTriangle className="h-3 w-3" />
                          En retard
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
                      Vente du {formatDate(receivable.sale_date)} · Échéance{' '}
                      {formatDate(receivable.due_date)} · Total {formatFcfa(receivable.sale_total)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-mono-num text-sm font-bold text-[#D9901A]">
                        {formatFcfa(receivable.remaining_amount)}
                      </div>
                      <div className="text-[11px] text-[#667085] dark:text-slate-400">
                        sur {formatFcfa(receivable.initial_amount)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPayReceivable(receivable)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A36A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Banknote className="h-3.5 w-3.5" />
                      Encaisser
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] text-[#667085] dark:border-slate-800 dark:bg-[#111A2E] dark:text-slate-400">
          La dette commerciale porte uniquement sur les marchandises. Les emballages (casiers) sont suivis
          séparément ci-contre et ne s&apos;ajoutent pas au solde de marchandises.
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display inline-flex items-center gap-2 text-sm font-semibold">
            <PackageOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            Casiers à récupérer
          </h3>
          <span className="font-mono-num text-xs font-semibold text-[#2563EB]">
            {balances.reduce((sum, b) => sum + b.balance_pieces, 0)} pièce(s)
          </span>
        </div>

        {balances.length === 0 ? (
          <EmptyState
            title="Aucun casier en circulation"
            description="Ce client ne détient aucun casier ou emballage consigné à ce jour."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[26rem] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[#667085] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                    <th className="px-4 py-2">Type de casier</th>
                    <th className="px-4 py-2 text-right">À récupérer</th>
                    <th className="px-4 py-2 text-right">Caution détenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {balances.map((balance) => (
                    <tr key={balance.id}>
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{balance.packaging_name}</div>
                        <div className="font-mono-num text-[11px] text-[#667085]">
                          {balance.packaging_code}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono-num font-semibold">
                        {balance.balance_pieces}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono-num">
                        {formatFcfa(balance.deposit_held_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {obligations.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
            <div className="border-b border-slate-200 px-4 py-2.5 text-xs font-semibold dark:border-slate-800">
              Obligations de retour par vente
            </div>
            <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800/80">
              {obligations.map((obligation) => (
                <li key={obligation.id} className="flex items-center justify-between gap-3 px-4 py-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenSale(obligation.sale_id)}
                      className="font-mono-num font-semibold text-[#2563EB] hover:underline"
                    >
                      {obligation.sale_reference ?? `Vente #${obligation.sale_id}`}
                    </button>
                    <div className="text-[11px] text-[#667085] dark:text-slate-400">
                      {obligation.returned_pieces}/{obligation.pieces} rendu(s) · Valeur indicative{' '}
                      {formatFcfa(obligation.total_reference_value)}
                    </div>
                  </div>
                  <span
                    className={`font-mono-num font-semibold ${
                      obligation.overdue ? 'text-[#DC4545]' : 'text-[#2563EB]'
                    }`}
                  >
                    {obligation.pending_pieces} à rendre
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {packagingDashboard && packagingDashboard.packaging_financial_debt > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 dark:border-rose-900/50 dark:bg-rose-950/20">
            <div>
              <div className="text-xs font-semibold text-[#182230] dark:text-rose-200">
                Créance d&apos;emballages exigible
              </div>
              <div className="text-[11px] text-[#667085] dark:text-rose-300/80">
                Casiers échus convertis en dette financière (séparée des marchandises).
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono-num text-sm font-bold text-[#DC4545]">
                {formatFcfa(packagingDashboard.packaging_financial_debt)}
              </span>
              <button
                type="button"
                onClick={onPayPackaging}
                className="rounded-lg bg-[#DC4545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Régler les casiers
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/** Modale d'encaissement multi-moyens partagée par la fiche client. */
export function ClientPaymentModal({
  open,
  receivable,
  activeMethods,
  error,
  isPending,
  onClose,
  onSubmit,
}: {
  open: boolean;
  receivable: Receivable | null;
  activeMethods: PaymentMethodConfig[];
  error: string | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (args: { parts: Array<{ method_code: string; amount: number }>; note?: string }) => void;
}) {
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [key, setKey] = useState(0);

  if (!open) return null;
  const max = receivable?.remaining_amount ?? 0;

  return (
    <ModalDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Enregistrer un paiement"
      subtitle={
        receivable
          ? `${receivable.client_name} · Facture ${receivable.sale_reference} · Reste ${formatFcfa(max)}`
          : undefined
      }
      maxWidthClass="max-w-md"
      error={error}
    >
      <form
        key={key}
        className="mt-4 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit({ parts: [{ method_code: method, amount }], note: note || undefined });
          setKey((k) => k + 1);
          setAmount(0);
          setNote('');
        }}
      >
        <MoneyInput
          label="Montant reçu (FCFA)"
          value={amount}
          onChange={setAmount}
          error={amount > max && max > 0 ? 'Le montant dépasse le reste dû.' : undefined}
        />
        <div>
          <label className="block text-xs font-medium">Moyen de paiement</label>
          <select
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {activeMethods.map((m) => (
              <option key={m.code} value={m.code}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium">Note (facultatif)</label>
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium dark:border-slate-700"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isPending || amount <= 0 || (max > 0 && amount > max)}
            className="rounded-lg bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            {isPending ? 'Enregistrement…' : 'Valider le paiement'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

