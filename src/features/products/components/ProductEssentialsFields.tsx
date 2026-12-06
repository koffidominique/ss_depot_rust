import { Controller, type UseFormReturn } from 'react-hook-form';
import { AlertTriangle } from 'lucide-react';
import { MoneyInput } from '../../../components/common/MoneyInput.tsx';
import type { Category, Product } from '../../../types/erp.ts';
import { normalizeProductName, type ProductFormValues } from '../utils/productSchemas.ts';

/* ============================================================================
 * Champs essentiels d'un produit : nom, catégorie, alcool, prix, unite
 * ----------------------------------------------------------------------------
 * Affiches d'emblee dans la fiche. Les caracteristiques techniques restent
 * dans les sections repliables du formulaire.
 * ============================================================================ */

export function ProductEssentialsFields({
  form,
  categories,
  existingProducts,
  editingProductId = null,
}: {
  form: UseFormReturn<ProductFormValues>;
  categories?: Category[];
  existingProducts?: Product[];
  editingProductId?: number | null;
}) {
  const watchedName = form.watch('name') ?? '';
  const normalizedName = normalizeProductName(watchedName);
  const duplicateMatch =
    normalizedName.length > 0 && existingProducts
      ? existingProducts.find(
          (product) =>
            product.id !== editingProductId &&
            normalizeProductName(product.name) === normalizedName
        ) ?? null
      : null;
  const rootCategories = (categories ?? []).filter((category) => !category.parent_id);
  const purchasePrice = form.watch('purchase_price') || 0;
  const retailPrice = form.watch('retail_price') || 0;
  const isAlcoholic = form.watch('is_alcoholic');

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="product-name" className="block text-xs font-medium">
          Nom du produit *
        </label>
        <input
          id="product-name"
          type="text"
          autoComplete="off"
          {...form.register('name')}
          placeholder="Ex : Bock Solibra 65cl, Youki Cocktail 50cl"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        {form.formState.errors.name && (
          <p className="mt-1 text-xs text-[#DC4545]">{form.formState.errors.name.message}</p>
        )}
        {duplicateMatch && (
          <div
            role="status"
            className="mt-1.5 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9901A]" />
            <span>
              Doublon détecté : « {duplicateMatch.name} » ({duplicateMatch.reference}) existe déjà
              dans le catalogue.
            </span>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="product-category" className="block text-xs font-medium">
          Catégorie *
        </label>
        <Controller
          control={form.control}
          name="category_id"
          render={({ field }) => (
            <select
              id="product-category"
              value={field.value}
              onChange={(event) => {
                field.onChange(Number(event.target.value));
                form.setValue('subcategory_id', null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {(rootCategories.length > 0 ? rootCategories : categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        />
        {form.formState.errors.category_id && (
          <p className="mt-1 text-xs text-[#DC4545]">{form.formState.errors.category_id.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="product-base-unit" className="block text-xs font-medium">
          Unité de stock *
        </label>
        <select
          id="product-base-unit"
          {...form.register('base_unit')}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="bouteille">Bouteille</option>
          <option value="canette">Canette</option>
          <option value="casier">Casier</option>
          <option value="carton">Carton</option>
          <option value="pack">Pack</option>
        </select>
      </div>

      <fieldset className="sm:col-span-2">
        <legend className="block text-xs font-medium">Boisson</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          <label
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
              !isAlcoholic
                ? 'border-[#16A36A] bg-emerald-50 text-[#16A36A] dark:bg-emerald-950/30'
                : 'border-slate-200 text-[#667085] dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            <input
              type="radio"
              className="sr-only"
              name="beverage_family"
              checked={!isAlcoholic}
              onChange={() => form.setValue('is_alcoholic', false)}
            />
            Sans alcool
          </label>
          <label
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
              isAlcoholic
                ? 'border-[#D9901A] bg-amber-50 text-[#D9901A] dark:bg-amber-950/30'
                : 'border-slate-200 text-[#667085] dark:border-slate-700 dark:text-slate-400'
            }`}
          >
            <input
              type="radio"
              className="sr-only"
              name="beverage_family"
              checked={Boolean(isAlcoholic)}
              onChange={() => form.setValue('is_alcoholic', true)}
            />
            Alcool
          </label>
        </div>
      </fieldset>

      <Controller
        control={form.control}
        name="purchase_price"
        render={({ field, fieldState }) => (
          <MoneyInput
            label="Prix d'achat fournisseur (FCFA) *"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="retail_price"
        render={({ field, fieldState }) => (
          <MoneyInput
            label="Prix de vente client (FCFA) *"
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />

      <div className="sm:col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-[#667085] dark:bg-slate-900/60 dark:text-slate-400">
        <span>
          Marge brute :{' '}
          <strong className={retailPrice - purchasePrice >= 0 ? 'text-[#16A36A]' : 'text-[#DC4545]'}>
            {new Intl.NumberFormat('fr-FR').format(retailPrice - purchasePrice)} FCFA
          </strong>
        </span>
        <span>Le prix d&apos;achat n&apos;est jamais mélangé au prix de vente client.</span>
      </div>
    </div>
  );
}
