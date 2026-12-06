import { useState, type ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { ModalDialog } from '../../../components/dialogs/ModalDialog.tsx';
import type {
  BrandRef,
  Brewery,
  Category,
  ContainerTypeRef,
  PackagingTypeRef,
  Product,
  StockLocationRef,
  Supplier,
} from '../../../types/erp.ts';
import type { ProductFormValues } from '../utils/productSchemas.ts';
import { ProductEssentialsFields } from './ProductEssentialsFields.tsx';
import { ProductStepIdentity } from './ProductStepIdentity.tsx';
import { ProductStepSpecs } from './ProductStepSpecsAndUnits.tsx';
import { ProductStepPackaging } from './ProductStepPackaging.tsx';
import { ProductStepSalesUnits } from './ProductStepSalesUnits.tsx';
import { ProductStepUnitsAndPricing } from './ProductStepUnitsAndPricing.tsx';
import { ProductStepStockAndSupplier } from './ProductStepStockAndSupplier.tsx';
import { ProductPreviewCard } from './ProductPreviewCard.tsx';

interface ProductFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProduct: Product | null;
  existingProducts?: Product[];
  form: UseFormReturn<ProductFormValues>;
  categories?: Category[];
  breweries?: Brewery[];
  brands?: BrandRef[];
  containerTypes?: ContainerTypeRef[];
  packagingTypes?: PackagingTypeRef[];
  stockLocations?: StockLocationRef[];
  suppliers?: Supplier[];
  error: string | null;
  isPending: boolean;
  onSubmit: (values: ProductFormValues) => void;
  onImageFileChange: (file: File | undefined) => Promise<void>;
}

/* ============================================================================
 * Fiche produit — conception progressive
 * ----------------------------------------------------------------------------
 * L'essentiel (nom, catégorie, alcool, prix d'achat, prix de vente) est visible
 * immédiatement. Les sections techniques existantes sont conservées telles
 * quelles, simplement repliées dans des accordéons.
 * ============================================================================ */

function FormSection({
  title,
  description,
  children,
  defaultOpen = false,
  testId,
  expandSignal = 0,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  testId?: string;
  /** Incrémenté par le parent pour forcer le dépliage (erreurs de validation). */
  expandSignal?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [seenSignal, setSeenSignal] = useState(expandSignal);

  // Dépliage forcé (erreur de validation) : ajustement d'état pendant le rendu.
  if (expandSignal !== seenSignal) {
    setSeenSignal(expandSignal);
    if (expandSignal > 0) setOpen(true);
  }

  return (
    <details
      open={open}
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
      data-testid={testId}
      className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3">
        <div>
          <div className="text-xs font-semibold text-[#182230] dark:text-slate-100">{title}</div>
          {description && (
            <div className="text-[11px] text-[#667085] dark:text-slate-400">{description}</div>
          )}
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100 px-4 pb-2 dark:border-slate-800">{children}</div>
    </details>
  );
}

export function ProductFormModal({
  open,
  onOpenChange,
  editingProduct,
  existingProducts,
  form,
  categories,
  breweries,
  brands,
  containerTypes,
  packagingTypes,
  stockLocations,
  suppliers,
  error,
  isPending,
  onSubmit,
  onImageFileChange,
}: ProductFormModalProps) {
  const [expandSignal, setExpandSignal] = useState(0);
  const [advancedOpenNotice, setAdvancedOpenNotice] = useState(false);

  const firstError = Object.values(form.formState.errors)[0] as
    | { message?: string }
    | undefined;

  const handleInvalid = () => {
    setExpandSignal((signal) => signal + 1);
    setAdvancedOpenNotice(true);
  };

  const handleSubmit = form.handleSubmit(onSubmit, handleInvalid);

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingProduct ? `Modifier ${editingProduct.name}` : 'Nouveau produit'}
      subtitle={
        editingProduct
          ? 'Le prix d’achat, le prix de vente et le seuil de stock se modifient directement.'
          : 'Commencez par le nom, la catégorie et les deux prix. Le reste est facultatif.'
      }
      tipsTopicId="products"
      tipsLabel="Aide champs"
      maxWidthClass="max-w-4xl"
      scrollable
      error={error}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {advancedOpenNotice && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9901A]" />
                <span>
                  Certains champs obligatoires sont incomplets
                  {firstError?.message ? ` : ${firstError.message}` : '.'} Les sections concernées
                  ont été dépliées.
                </span>
              </div>
            )}
            <ProductEssentialsFields
              form={form}
              categories={categories}
              existingProducts={existingProducts}
              editingProductId={editingProduct?.id ?? null}
            />

            <FormSection
              title="Caractéristiques de la boisson et du contenant"
              description="Brasserie, marque, volume, type de contenant…"
              testId="product-section-specs"
              expandSignal={expandSignal}
            >
              <div className="pt-1">
                <ProductStepSpecs form={form} containerTypes={containerTypes} />
              </div>
            </FormSection>

            <FormSection
              title="Conditionnements & unités de vente"
              description="Casier, carton, bouteille, demi-casier, packs…"
              testId="product-section-packaging"
              expandSignal={expandSignal}
            >
              <ProductStepPackaging
                form={form}
                isEditing={Boolean(editingProduct)}
                packagingTypes={packagingTypes}
              />
              <ProductStepSalesUnits form={form} isEditing={Boolean(editingProduct)} />
            </FormSection>

            <FormSection
              title="Tarifs avancés, consignes et marges"
              description="Gros, demi-gros, prix minimum, consigne casier et bouteille"
              testId="product-section-pricing"
              expandSignal={expandSignal}
            >
              <ProductStepUnitsAndPricing
                form={form}
                isEditing={Boolean(editingProduct)}
                showCorePrices={false}
              />
            </FormSection>

            <FormSection
              title="Stock, seuils, fournisseur et options"
              description="Stock initial, seuil d’alerte, emplacement, fournisseur principal"
              defaultOpen={!editingProduct}
              testId="product-section-stock"
              expandSignal={expandSignal}
            >
              <ProductStepStockAndSupplier
                form={form}
                isEditing={Boolean(editingProduct)}
                locations={stockLocations}
                suppliers={suppliers}
              />
            </FormSection>

            <FormSection
              title="Informations complémentaires (identité technique)"
              description="Code-barres, SKU, brasserie, sous-catégorie, photo"
              defaultOpen={false}
              testId="product-section-identity"
              expandSignal={expandSignal}
            >
              <ProductStepIdentity
                form={form}
                isEditing={Boolean(editingProduct)}
                editingProductId={editingProduct?.id ?? null}
                existingProducts={existingProducts}
                categories={categories}
                breweries={breweries}
                brands={brands}
                onImageFileChange={onImageFileChange}
                hideName
              />
            </FormSection>
          </div>

          <div className="space-y-3 lg:col-span-1">
            <ProductPreviewCard form={form} breweries={breweries} categories={categories} />
            <button
              type="button"
              onClick={() => {
                setExpandSignal((signal) => signal + 1);
                setAdvancedOpenNotice(false);
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-medium text-[#667085] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Afficher tous les champs (technique, stock, tarifs avancés)
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="text-[11px] text-[#667085] dark:text-slate-400">
            Les contrôles métier (coefficients, consignes, casiers compatibles) restent actifs.
          </p>
          <div className="flex items-center gap-3">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium dark:border-slate-700"
              >
                Annuler
              </button>
            </Dialog.Close>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
