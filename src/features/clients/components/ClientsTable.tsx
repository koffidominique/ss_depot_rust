import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { ChevronRight, Edit3, ShieldAlert } from 'lucide-react';
import { DataTable } from '../../../components/tables/DataTable.tsx';
import { StatusBadge } from '../../../components/common/StatusBadge.tsx';
import type { Client } from '../../../types/erp.ts';
import { formatFcfa } from '../../../utils/format.ts';

interface ClientsTableProps {
  clients: Client[];
  onEdit: (client: Client) => void;
  onDetail: (client: Client) => void;
  onEditCredit: (client: Client) => void;
}

const CLIENT_TYPE_LABELS: Record<string, string> = {
  particulier: 'Particulier',
  professionnel: 'Professionnel',
};

export function ClientsTable({
  clients,
  onEdit,
  onDetail,
  onEditCredit,
}: ClientsTableProps) {
  const columns = useMemo<ColumnDef<Client>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Client',
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-medium text-[#182230] dark:text-slate-100">
              <span className="max-w-[280px] truncate">{row.original.name}</span>
              {row.original.is_active === 0 && <StatusBadge status="archived" />}
            </div>
            <div className="font-mono-num text-[11px] text-[#667085] dark:text-slate-400">
              {row.original.code}
              {row.original.phone ? ` · ${row.original.phone}` : ''}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'client_type',
        header: 'Type',
        cell: ({ row }) => (
          <span className="text-xs text-[#182230] dark:text-slate-300">
            {CLIENT_TYPE_LABELS[row.original.client_type] ?? row.original.client_type}
            {row.original.city ? ` · ${row.original.city}` : ''}
          </span>
        ),
      },
      {
        accessorKey: 'credit_policy',
        header: 'Crédit autorisé',
        cell: ({ row }) => {
          const policy = row.original.credit_policy;
          if (policy === 'forbidden')
            return <span className="text-xs text-[#667085] dark:text-slate-400">Comptant</span>;
          if (policy === 'unlimited')
            return <span className="text-xs font-medium text-[#2563EB]">Sans plafond</span>;
          return (
            <span className="font-mono-num text-xs text-[#182230] dark:text-slate-300">
              {formatFcfa(row.original.credit_limit)} · {row.original.payment_terms_days} j
            </span>
          );
        },
      },
      {
        accessorKey: 'unpaid_balance',
        header: 'Dette client',
        cell: ({ row }) => (
          <div className="text-right">
            <span
              className={`font-mono-num text-xs font-semibold ${
                row.original.unpaid_balance > 0
                  ? 'text-[#D9901A] dark:text-amber-400'
                  : 'text-[#667085] dark:text-slate-400'
              }`}
            >
              {formatFcfa(row.original.unpaid_balance)}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'returnable_pieces_due',
        header: 'Casiers / vides dus',
        cell: ({ row }) => (
          <div className="text-right">
            <span className="font-mono-num text-xs text-[#182230] dark:text-slate-300">
              {row.original.returnable_pieces_due}
            </span>
            <span className="ml-1 text-[11px] text-[#667085] dark:text-slate-400">pièce(s)</span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onEdit(row.original);
              }}
              title="Modifier la fiche client"
              aria-label={`Modifier ${row.original.name}`}
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onEditCredit(row.original);
              }}
              title="Politique de crédit"
              aria-label={`Crédit de ${row.original.name}`}
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onDetail(row.original);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[#2563EB]/30 bg-blue-50/60 px-2.5 py-1.5 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-[#60A5FA]"
            >
              Fiche
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [onEdit, onDetail, onEditCredit]
  );

  return (
    <DataTable
      data={clients}
      columns={columns as ColumnDef<Client, unknown>[]}
      onRowClick={onDetail}
      emptyMessage="Aucun client. Créez la première fiche ou ajustez la recherche."
    />
  );
}
