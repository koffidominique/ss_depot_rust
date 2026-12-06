import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';
import type { Client, ComposePreviewResult } from '../../../types/erp.ts';
import { formatFcfa } from '../../../utils/format.ts';
import { cn } from '../../../utils/format.ts';

/* ============================================================================
 * Panneau récapitulatif permanent de la commande
 * ----------------------------------------------------------------------------
 * Visible à chaque étape : le gérant voit toujours où il en est et ce qu'il
 * reste à compléter, sans avoir à revenir sur un écran « récapitulatif ».
 * ============================================================================ */

export interface OrderChecklist {
  client: boolean;
  lines: boolean;
  payment: boolean;
}

function CheckRow({
  done,
  label,
  detail,
}: {
  done: boolean;
  label: string;
  detail?: string;
}) {
  const Icon = done ? CheckCircle2 : Circle;
  return (
    <li className="flex items-start gap-2">
      <Icon
        className={cn(
          'mt-0.5 h-3.5 w-3.5 shrink-0',
          done ? 'text-[#16A36A]' : 'text-slate-300 dark:text-slate-600'
        )}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <div
          className={cn(
            'text-[11px] font-medium',
            done ? 'text-[#182230] dark:text-slate-200' : 'text-[#667085] dark:text-slate-400'
          )}
        >
          {label}
        </div>
        {detail && (
          <div className="truncate text-[11px] text-[#667085] dark:text-slate-400">{detail}</div>
        )}
      </div>
    </li>
  );
}

export function OrderSummaryPanel({
  client,
  checklist,
  preview,
  lineCount,
  paymentWarning,
}: {
  client: Client | null;
  checklist: OrderChecklist;
  preview: ComposePreviewResult;
  lineCount: number;
  paymentWarning?: string | null;
}) {
  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111A2E] lg:sticky lg:top-4">
      <h3 className="font-display text-sm font-semibold text-[#182230] dark:text-slate-100">
        Récapitulatif
      </h3>

      <ul className="mt-2.5 space-y-2">
        <CheckRow done={checklist.client} label="Client" detail={client?.name ?? 'Non sélectionné'} />
        <CheckRow
          done={checklist.lines}
          label="Produits"
          detail={lineCount === 0 ? 'Aucune ligne' : `${lineCount} ligne(s)`}
        />
        <CheckRow done={checklist.payment} label="Paiement et livraison" />
      </ul>

      <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <div className="flex justify-between">
          <dt className="text-[#667085] dark:text-slate-400">Marchandises</dt>
          <dd className="font-mono-num font-medium">{formatFcfa(preview.totals.total_xof)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#667085] dark:text-slate-400">Consignes (récupérables)</dt>
          <dd className="font-mono-num font-medium text-[#D9901A] dark:text-amber-400">
            {formatFcfa(preview.totals.deposit_due_xof)}
          </dd>
        </div>
        <div className="flex justify-between border-t border-slate-100 pt-1.5 text-sm font-bold dark:border-slate-800">
          <dt>Net à percevoir</dt>
          <dd className="font-mono-num text-[#2563EB] dark:text-[#60A5FA]">
            {formatFcfa(preview.totals.total_to_collect_xof)}
          </dd>
        </div>
      </dl>

      <p className="mt-2 text-[11px] leading-relaxed text-[#667085] dark:text-slate-400">
        Les consignes sont suivies séparément du chiffre d’affaires et restent récupérables auprès
        du client.
      </p>

      {paymentWarning && (
        <div
          role="alert"
          className="mt-2 flex items-start gap-1.5 rounded-lg bg-rose-50 px-2.5 py-2 text-[11px] text-[#DC4545] dark:bg-rose-950/30"
        >
          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{paymentWarning}</span>
        </div>
      )}
    </aside>
  );
}
