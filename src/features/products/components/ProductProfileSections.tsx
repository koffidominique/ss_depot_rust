import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Layers,
  Package,
  Pencil,
  Tag,
  Wine,
} from 'lucide-react';
import { StatusBadge } from '../../../components/common/StatusBadge.tsx';
import type { Product } from '../../../types/erp.ts';
import { formatDateTime, formatFcfa, formatQty, packagingContentsLabel } from '../../../utils/format.ts';
import {
  BEVERAGE_CATEGORY_LABELS,
  classifyBeverage,
} from '../utils/productCategory.ts';
import type { ProductPriceHistoryEntry } from '../../../types/erp.ts';

/* ============================================================================
 * Fiche produit — en-tête : identité, catégorie métier et actions
 * ============================================================================ */

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-start justify-between gap-3 px-3.5 py-2">
      <dt className="shrink-0 text-[11px] text-[#667085] dark:text-slate-400">{label}</dt>
      <dd className="text-right text-xs font-medium text-[#182230] dark:text-slate-200">
        {value && String(value).trim() !== '' ? value : '—'}
      </dd>
    </div>
  );
}

export function ProductSummaryHeader({
  product,
  margin,
  onEditPrices,
  onEditFull,
}: {
  product: Product;
  margin: number | null;
  onEditPrices: () => void;
  onEditFull: () => void;
}) {
  const category = classifyBeverage({
    is_alcoholic: product.is_alcoholic,
    category_name: product.category_name,
    subcategory_name: product.subcategory_name,
  });
  const volume = product.variants?.[0]?.volume_ml ?? null;
  const container = product.variants?.[0]?.container_type ?? null;
  const lowStock = product.stock_milli <= product.min_stock_milli;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Link
            to="/products"
            aria-label="Retour au catalogue"
            className="mt-0.5 rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          {product.image_path ? (
            <img
              src={product.image_path}
              alt=""
              className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display truncate text-lg font-semibold text-[#182230] dark:text-slate-100">
                {product.name}
              </h2>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                  category === 'alcool'
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                    : category === 'sans_alcool'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {BEVERAGE_CATEGORY_LABELS[category]}
              </span>
              {product.is_active === 0 && <StatusBadge status="archived" />}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#667085] dark:text-slate-400">
              <span className="font-mono-num">{product.reference}</span>
              <span>{product.category_name}</span>
              {volume && <span>{volume} ml</span>}
              {container && <span className="capitalize">{container.replace(/_/g, ' ')}</span>}
              {product.brewery_name && <span>{product.brewery_name}</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEditPrices}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Tag className="h-3.5 w-3.5" />
            Modifier les prix
          </button>
          <button
            type="button"
            onClick={onEditFull}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Pencil className="h-3.5 w-3.5" />
            Modifier la fiche
          </button>
        </div>
      </div>

      {/* Trois prix clairement séparés */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium text-[#667085] dark:text-slate-400">
            Prix d’achat fournisseur
          </dt>
          <dd className="font-mono-num mt-1 text-lg font-bold text-[#182230] dark:text-slate-100">
            {product.purchase_price !== null ? formatFcfa(product.purchase_price) : '—'}
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            Tarif négocié avec la brasserie
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium text-[#667085] dark:text-slate-400">
            Coût moyen pondéré (CUMP)
          </dt>
          <dd className="font-mono-num mt-1 text-lg font-bold text-[#182230] dark:text-slate-100">
            {product.average_cost_fcfa !== null ? formatFcfa(product.average_cost_fcfa) : 'Non calculé'}
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            Calcul de stock, remis à jour à chaque réception
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium text-[#667085] dark:text-slate-400">
            Prix de vente client
          </dt>
          <dd className="font-mono-num mt-1 text-lg font-bold text-[#2563EB] dark:text-[#60A5FA]">
            {product.retail_price !== null ? formatFcfa(product.retail_price) : '—'}
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            {margin !== null ? (
              <span className={margin >= 0 ? 'text-[#16A36A]' : 'text-[#DC4545]'}>
                Marge {formatFcfa(margin)}
              </span>
            ) : (
              'Marge non calculable'
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <dt className="text-[11px] font-medium text-[#667085] dark:text-slate-400">Stock disponible</dt>
          <dd
            className={`font-mono-num mt-1 text-lg font-bold ${
              lowStock ? 'text-[#D9901A] dark:text-amber-400' : 'text-[#16A36A] dark:text-emerald-400'
            }`}
          >
            {formatQty(product.stock_milli, product.base_unit)}
          </dd>
          <div className="mt-0.5 text-[11px] text-[#667085] dark:text-slate-400">
            Seuil {formatQty(product.min_stock_milli, product.base_unit)}
          </div>
        </div>
      </dl>

      <details className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
        <summary className="cursor-pointer list-none px-3.5 py-2.5 text-xs font-semibold text-[#182230] dark:text-slate-100">
          Informations générales et caractéristiques
        </summary>
        <dl className="grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800 sm:grid-cols-2 sm:divide-y-0">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <InfoRow label="Fournisseur principal" value={product.supplier_name} />
            <InfoRow label="Brasserie" value={product.brewery_name ?? null} />
            <InfoRow label="Marque" value={product.brand_id ? product.brand : product.brand} />
            <InfoRow label="Sous-catégorie" value={product.subcategory_name ?? null} />
            <InfoRow label="Code-barres" value={product.barcode} />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <InfoRow
              label="Degré d’alcool"
              value={
                product.alcohol_degree_milli
                  ? `${(product.alcohol_degree_milli / 1000).toFixed(1)} %`
                  : null
              }
            />
            <InfoRow label="Couleur" value={product.beverage_color ?? null} />
            <InfoRow label="Conservation" value={product.storage_temp ?? null} />
            <InfoRow
              label="Durée de conservation"
              value={product.shelf_life_days ? `${product.shelf_life_days} jours` : null}
            />
            <InfoRow label="Emplacement par défaut" value={product.default_location_id ? 'Renseigné' : null} />
          </div>
        </dl>
      </details>
    </div>
  );
}

/* ------------------------------------------------------------------------- */

export function ProductPackagingsCard({ product }: { product: Product }) {
  if (product.packagings.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-[#667085] dark:border-slate-700 dark:text-slate-400">
        Aucun conditionnement configuré. Ouvrez la fiche pour en ajouter (casier, carton, pack, bouteille).
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
      <header className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <Layers className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold">Conditionnements</h3>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/80 text-[11px] font-semibold text-[#667085] dark:bg-slate-900/50 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2">Conditionnement</th>
              <th className="px-4 py-2 text-right">Achat</th>
              <th className="px-4 py-2 text-right">Gros</th>
              <th className="px-4 py-2 text-right">Demi-gros</th>
              <th className="px-4 py-2 text-right">Détail</th>
              <th className="px-4 py-2 text-right">Consigne</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {product.packagings.map((pkg) => (
              <tr key={pkg.id}>
                <td className="px-4 py-2">
                  <div className="font-medium capitalize text-[#182230] dark:text-slate-100">
                    {packagingContentsLabel(pkg.name, pkg.base_unit, pkg.coefficient_milli)}
                  </div>
                  <div className="text-[11px] text-[#667085] dark:text-slate-400">
                    {pkg.deposit_mode === 'deposit' ? 'Consigné' : 'Non consigné'}
                    {pkg.is_reusable ? ' · réutilisable' : ''}
                    {pkg.is_active === 0 ? ' · inactif' : ''}
                  </div>
                </td>
                <td className="font-mono-num px-4 py-2 text-right">
                  {pkg.purchase_price !== null ? formatFcfa(pkg.purchase_price) : '—'}
                </td>
                <td className="font-mono-num px-4 py-2 text-right">
                  {pkg.wholesale_price !== null ? formatFcfa(pkg.wholesale_price) : '—'}
                </td>
                <td className="font-mono-num px-4 py-2 text-right">
                  {pkg.semi_wholesale_price !== null ? formatFcfa(pkg.semi_wholesale_price) : '—'}
                </td>
                <td className="font-mono-num px-4 py-2 text-right font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                  {pkg.retail_price !== null ? formatFcfa(pkg.retail_price) : '—'}
                </td>
                <td className="font-mono-num px-4 py-2 text-right">
                  {pkg.package_deposit_amount ? formatFcfa(pkg.package_deposit_amount) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ProductSalesUnitsCard({ product }: { product: Product }) {
  const units = product.sales_units ?? [];
  if (units.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
      <header className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <Wine className="h-4 w-4 text-[#D9901A]" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold">Unités de vente</h3>
      </header>
      <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
        {units.map((unit) => (
          <li key={unit.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div>
              <div className="font-medium text-[#182230] dark:text-slate-100">{unit.label}</div>
              <div className="text-[11px] text-[#667085] dark:text-slate-400">
                ×{unit.conversion_factor} · {unit.unit_type.replace(/_/g, ' ')}
                {unit.is_default_sale ? ' · vente par défaut' : ''}
              </div>
            </div>
            <div className="font-mono-num text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {unit.retail_price !== null ? formatFcfa(unit.retail_price) : '—'}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProductPriceHistoryCard({
  entries,
  isLoading,
}: {
  entries: ProductPriceHistoryEntry[];
  isLoading: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
      <header className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <BadgeCheck className="h-4 w-4 text-[#16A36A]" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold">Historique des prix</h3>
      </header>
      {isLoading ? (
        <p className="px-4 py-6 text-xs text-[#667085] dark:text-slate-400">Chargement…</p>
      ) : entries.length === 0 ? (
        <p className="px-4 py-6 text-xs text-[#667085] dark:text-slate-400">
          Aucun changement de prix enregistré. Chaque modification du prix d’achat ou de vente
          apparaîtra ici avec son motif et sa date.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
              <div>
                <div className="font-medium text-[#182230] dark:text-slate-100">
                  {entry.price_type === 'PURCHASE' ? 'Prix d’achat' : 'Prix de vente'}
                </div>
                <div className="text-[11px] text-[#667085] dark:text-slate-400">
                  {formatDateTime(entry.created_at)}
                  {entry.reason ? ` · ${entry.reason}` : ''}
                </div>
              </div>
              <div className="font-mono-num text-[11px] text-[#667085] dark:text-slate-400">
                {entry.old_price !== null ? formatFcfa(entry.old_price) : '—'}
                <span className="mx-1.5">→</span>
                <span className="font-semibold text-[#182230] dark:text-slate-100">
                  {entry.new_price !== null ? formatFcfa(entry.new_price) : '—'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
