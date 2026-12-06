import { useMemo, useState } from 'react';
import { Printer, ReceiptText } from 'lucide-react';
import type { SaleSummary } from '../../../types/erp.ts';
import { formatDate, formatFcfa } from '../../../utils/format.ts';
import { StatusBadge } from '../../../components/common/StatusBadge.tsx';
import { EmptyState } from '../../../components/common/States.tsx';

/* ============================================================================
 * Onglet « Commandes » de la fiche client — historique lisible
 * ============================================================================ */

export function ClientOrdersTab({
  sales,
  onOpenSale,
  isLoading,
}: {
  sales: SaleSummary[];
  onOpenSale: (saleId: number) => void;
  isLoading: boolean;
}) {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(sales.length / pageSize));
  const visible = useMemo(
    () => sales.slice((page - 1) * pageSize, page * pageSize),
    [sales, page]
  );

  if (isLoading) {
    return <p className="py-8 text-center text-xs text-[#667085]">Chargement des commandes…</p>;
  }

  if (sales.length === 0) {
    return (
      <EmptyState
        title="Aucune commande"
        description="Ce client n'a pas encore de vente enregistrée. Créez une nouvelle vente pour démarrer l'historique."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-[#667085] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Référence</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5 text-right">Marchandises</th>
              <th className="px-4 py-2.5 text-right">Emballages</th>
              <th className="px-4 py-2.5 text-right">Total</th>
              <th className="px-4 py-2.5 text-right">Payé</th>
              <th className="px-4 py-2.5 text-right">Reste</th>
              <th className="px-4 py-2.5">Statut</th>
              <th className="px-4 py-2.5" aria-label="Actions" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {visible.map((sale) => (
              <tr
                key={sale.id}
                className="transition-colors hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
              >
                <td className="whitespace-nowrap px-4 py-2.5 font-mono-num text-xs">
                  {formatDate(sale.created_at)}
                </td>
                <td className="px-4 py-2.5 font-mono-num text-xs font-semibold">
                  {sale.reference}
                </td>
                <td className="px-4 py-2.5 text-xs">
                  {sale.sale_type === 'credit' ? 'À crédit' : 'Comptant'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num text-xs">
                  {formatFcfa(sale.total_merchandise)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num text-xs text-[#D9901A]">
                  {formatFcfa(sale.total_deposit)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num text-xs font-semibold">
                  {formatFcfa(sale.total_amount)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num text-xs text-[#16A36A]">
                  {formatFcfa(sale.paid_amount)}
                </td>
                <td
                  className={`px-4 py-2.5 text-right font-mono-num text-xs font-semibold ${
                    sale.remaining_amount > 0 ? 'text-[#D9901A]' : 'text-[#667085]'
                  }`}
                >
                  {formatFcfa(sale.remaining_amount)}
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={sale.status} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => onOpenSale(sale.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <ReceiptText className="h-3 w-3" />
                    Détail
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2.5 text-xs text-[#667085] dark:border-slate-800 dark:text-slate-400">
        <span>
          {sales.length} commande(s) · Page {page} sur {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700"
          >
            Précédent
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-md border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700"
          >
            Suivant
          </button>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-slate-200 px-4 py-2 text-[11px] text-[#667085] dark:border-slate-800 dark:text-slate-400">
        <Printer className="h-3 w-3" aria-hidden="true" />
        Ouvrez le détail d&apos;une vente pour imprimer le reçu ou le bon.
      </div>
    </div>
  );
}
