import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Layers, ShoppingCart } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/common/States.tsx';
import { InlineAlert } from '../components/common/InlineAlert.tsx';
import { useUiStore } from '../stores/uiStore.ts';
import { useProductProfile } from '../features/products/hooks/useProductProfile.ts';
import { useProductMutations } from '../features/products/hooks/useProductMutations.ts';
import {
  ProductPackagingsCard,
  ProductPriceHistoryCard,
  ProductSalesUnitsCard,
  ProductSummaryHeader,
} from '../features/products/components/ProductProfileSections.tsx';
import { ProductPricesModal } from '../features/products/components/ProductPricesModal.tsx';

/* ============================================================================
 * Fiche produit — /products/:id
 * ----------------------------------------------------------------------------
 * Trois prix explicitement distincts (achat fournisseur, CUMP, vente client),
 * les caractéristiques techniques, les conditionnements, les unités de vente
 * et l'historique des changements de prix. La fiche complète d'édition reste
 * dans la modale existante, sans duplication de règles métier.
 * ============================================================================ */

export function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const productId = Number(params.id);

  const [priceOpen, setPriceOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const clearCart = useUiStore((store) => store.clearCart);

  const profile = useProductProfile(Number.isFinite(productId) ? productId : null);
  const { updatePricesMutation } = useProductMutations({
    onSavedProduct: () => undefined,
    onSavedPackaging: () => undefined,
    onArchivedProduct: () => undefined,
    onCreatedCategory: () => undefined,
    onImportedCsv: () => undefined,
    onPricesUpdated: () => {
      setPriceOpen(false);
      setErrorMsg(null);
      setFeedback('Prix du produit mis à jour.');
      profile.refetch();
    },
    onError: setErrorMsg,
  });

  if (!Number.isFinite(productId) || productId <= 0) {
    return <Navigate to="/products" replace />;
  }

  if (profile.productQuery.isLoading) return <LoadingState rows={6} />;

  if (profile.productQuery.isError || !profile.product) {
    return (
      <ErrorState
        message={
          profile.productQuery.error instanceof Error
            ? profile.productQuery.error.message
            : 'Ce produit est introuvable ou a été supprimé.'
        }
        onRetry={profile.refetch}
      />
    );
  }

  const product = profile.product;

  return (
    <div className="space-y-5">
      {feedback && (
        <InlineAlert variant="success" message={feedback} onDismiss={() => setFeedback(null)} />
      )}
      {errorMsg && !priceOpen && <InlineAlert message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      <ProductSummaryHeader
        product={product}
        margin={profile.margin}
        onEditPrices={() => {
          setErrorMsg(null);
          setPriceOpen(true);
        }}
        onEditFull={() =>
          navigate('/products', { state: { info: `Modifiez « ${product.name} » depuis la fiche d’édition.` } })
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <ProductPackagingsCard product={product} />
          <ProductSalesUnitsCard product={product} />
        </div>
        <div className="space-y-5">
          <ProductPriceHistoryCard
            entries={profile.history}
            isLoading={profile.priceHistoryQuery.isLoading}
          />
          <div className="flex flex-wrap gap-2">
            <Link
              to="/sales/new"
              onClick={() => clearCart()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <ShoppingCart className="h-4 w-4" />
              Vendre ce produit
            </Link>
            <Link
              to="/stock"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#344054] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111A2E] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Layers className="h-4 w-4" />
              Voir les mouvements de stock
            </Link>
          </div>
        </div>
      </div>

      <ProductPricesModal
        product={priceOpen ? product : null}
        error={errorMsg}
        isPending={updatePricesMutation.isPending}
        onClose={() => {
          setPriceOpen(false);
          setErrorMsg(null);
        }}
        onSubmit={({ purchasePrice, retailPrice }) => {
          updatePricesMutation.mutate({ product, purchasePrice, retailPrice });
        }}
      />
    </div>
  );
}
