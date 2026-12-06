import type { ColumnDef } from '@tanstack/react-table';
import { Archive, Edit3, Image as ImageIcon, Layers, Power, Tag, Trash2 } from 'lucide-react';
import { DataTable } from '../../../components/tables/DataTable.tsx';
import type { Product } from '../../../types/erp.ts';
import { formatFcfa, formatQty } from '../../../utils/format.ts';
import {
  BEVERAGE_CATEGORY_LABELS,
  classifyBeverage,
} from '../utils/productCategory.ts';

/* ============================================================================
 * Liste produits — l'essentiel d'abord : nom, catégorie, prix d'achat,
 * prix de vente, stock. Les détails techniques restent dans la fiche.
 * ============================================================================ */

interface ProductsTableProps {
  items: Product[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onEdit: (product: Product) => void;
  onOpenDetail?: (product: Product) => void;
  onManagePackagings: (product: Product) => void;
  onEditPrices: (product: Product) => void;
  onToggleArchive: (product: Product) => void;
  canDelete?: boolean;
  onDelete?: (product: Product) => void;
  emptyMessage?: string;
}

function primaryPackaging(product: Product) {
  return (
    product.packagings.find((pkg) => pkg.is_active) ??
    product.packagings[0] ??
    null
  );
}

export function ProductsTable({
  items,
  page,
  totalPages,
  total,
  onPageChange,
  onEdit,
  onOpenDetail,
  onManagePackagings,
  onEditPrices,
  onToggleArchive,
  canDelete = false,
  onDelete,
  emptyMessage = 'Aucun produit ne correspond aux filtres sélectionnés.',
}: ProductsTableProps) {
  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: 'name',
      header: 'Produit',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          {row.original.image_path ? (
            <img
              src={row.original.image_path}
              alt=""
              loading="lazy"
              className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (onOpenDetail) onOpenDetail(row.original);
                else onEdit(row.original);
              }}
              title="Ouvrir la fiche produit"
              className="block max-w-[260px] truncate text-left font-medium text-[#182230] hover:text-[#2563EB] hover:underline dark:text-slate-100 dark:hover:text-[#60A5FA]"
            >
              {row.original.name}
            </button>
            <div className="font-mono-num text-[11px] text-[#667085] dark:text-slate-400">
              {row.original.reference}
              {row.original.is_active === 0 ? ' · archivé' : ''}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'beverage_category',
      header: 'Catégorie',
      cell: ({ row }) => {
        const category = classifyBeverage({
          is_alcoholic: row.original.is_alcoholic,
          category_name: row.original.category_name,
          subcategory_name: row.original.subcategory_name,
        });
        const styles =
          category === 'alcool'
            ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
            : category === 'sans_alcool'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
        return (
          <div className="space-y-1">
            <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${styles}`}>
              {BEVERAGE_CATEGORY_LABELS[category]}
            </span>
            <div className="truncate text-[11px] text-[#667085] dark:text-slate-400">
              {row.original.category_name}
            </div>
          </div>
        );
      },
    },
    {
      id: 'purchase_price',
      header: 'Prix d’achat',
      cell: ({ row }) => {
        const pkg = primaryPackaging(row.original);
        const price = pkg?.purchase_price ?? row.original.purchase_price;
        const averageCost = row.original.average_cost_fcfa;
        return (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEditPrices(row.original);
            }}
            title="Modifier les prix"
            className="block w-full rounded text-right hover:bg-blue-50/70 dark:hover:bg-slate-800/70"
          >
            <span className="font-mono-num block text-xs font-semibold">{formatFcfa(price)}</span>
            <span className="block text-[11px] text-[#667085] dark:text-slate-400">
              {pkg ? `le ${pkg.name}` : ''}
              {averageCost !== null && averageCost !== undefined
                ? ` · CUMP ${formatFcfa(averageCost)}`
                : ''}
            </span>
          </button>
        );
      },
    },
    {
      id: 'retail_price',
      header: 'Prix de vente',
      cell: ({ row }) => {
        const pkg = primaryPackaging(row.original);
        const price = pkg?.retail_price ?? row.original.retail_price;
        const margin =
          price !== null && price !== undefined
            ? price - (pkg?.purchase_price ?? row.original.purchase_price ?? 0)
            : null;
        return (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEditPrices(row.original);
            }}
            title="Modifier les prix"
            className="block w-full rounded text-right hover:bg-blue-50/70 dark:hover:bg-slate-800/70"
          >
            <span className="font-mono-num block text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
              {formatFcfa(price)}
            </span>
            <span
              className={`block text-[11px] ${
                margin !== null && margin < 0 ? 'text-[#DC4545]' : 'text-[#667085] dark:text-slate-400'
              }`}
            >
              {margin !== null ? `Marge ${formatFcfa(margin)}` : ''}
            </span>
          </button>
        );
      },
    },
    {
      accessorKey: 'stock_milli',
      header: 'Stock',
      cell: ({ row }) => {
        const low = row.original.stock_milli <= row.original.min_stock_milli;
        const out = row.original.stock_milli <= 0;
        return (
          <div className="text-right">
            <span
              className={`font-mono-num text-xs font-semibold ${
                out ? 'text-[#DC4545]' : low ? 'text-[#D9901A]' : 'text-[#16A36A] dark:text-emerald-400'
              }`}
            >
              {formatQty(row.original.stock_milli, row.original.base_unit)}
            </span>
            <div className="text-[11px] text-[#667085] dark:text-slate-400">
              Seuil {formatQty(row.original.min_stock_milli, row.original.base_unit)}
            </div>
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onEditPrices(row.original)}
            title="Modifier rapidement les prix"
            aria-label={`Modifier les prix de ${row.original.name}`}
            className="rounded-md border border-slate-200 p-1.5 text-[#2563EB] hover:bg-blue-50 dark:border-slate-700 dark:text-[#60A5FA] dark:hover:bg-slate-800"
          >
            <Tag className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(row.original)}
            title="Modifier la fiche complète"
            aria-label={`Modifier ${row.original.name}`}
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onManagePackagings(row.original)}
            title="Conditionnements et casiers"
            aria-label={`Conditionnements de ${row.original.name}`}
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Layers className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleArchive(row.original)}
            title={row.original.is_active ? 'Archiver' : 'Réactiver'}
            aria-label={row.original.is_active ? `Archiver ${row.original.name}` : `Réactiver ${row.original.name}`}
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {row.original.is_active ? <Archive className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
          </button>
          {canDelete && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(row.original)}
              title="Supprimer définitivement (Propriétaire)"
              aria-label={`Supprimer ${row.original.name}`}
              className="rounded-md border border-rose-200 p-1.5 text-[#DC4545] hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      data={items}
      columns={columns as ColumnDef<Product, unknown>[]}
      page={page}
      totalPages={totalPages}
      total={total}
      onPageChange={onPageChange}
      onRowClick={onOpenDetail ?? onEdit}
            emptyMessage={emptyMessage}
    />
  );
}
