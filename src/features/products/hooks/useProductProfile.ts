import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../services/api/createApiClient.ts';
import type { Product, ProductPriceHistoryEntry } from '../../../types/erp.ts';

/* ============================================================================
 * Fiche produit — chargement par identifiant
 * ----------------------------------------------------------------------------
 * `getProduct` renvoie le produit complet (conditionnements, unités de vente,
 * variantes). L'historique des prix provient de `price_history` (CatalogRead).
 * Aucune donnée n'est recalculée : uniquement de l'agrégation d'affichage.
 * ============================================================================ */

export function useProductProfile(productId: number | null) {
  const enabled = productId !== null && Number.isFinite(productId) && productId > 0;

  const productQuery = useQuery({
    queryKey: ['product', productId],
    queryFn: () => apiClient.getProduct(productId as number),
    enabled,
  });

  const priceHistoryQuery = useQuery({
    queryKey: ['product-price-history', productId],
    queryFn: () => apiClient.listProductPriceHistory(productId as number, { page: 1, pageSize: 25 }),
    enabled,
  });

  const product: Product | undefined = productQuery.data;
  const history = useMemo<ProductPriceHistoryEntry[]>(
    () => priceHistoryQuery.data?.items ?? [],
    [priceHistoryQuery.data]
  );

  const purchaseHistory = useMemo(
    () => history.filter((entry) => entry.price_type === 'PURCHASE'),
    [history]
  );
  const retailHistory = useMemo(
    () => history.filter((entry) => entry.price_type === 'RETAIL'),
    [history]
  );

  const lastPurchaseChange = purchaseHistory[0] ?? null;
  const lastRetailChange = retailHistory[0] ?? null;

  /** Marge unitaire calculée sur le prix de vente et le coût (CUMP si connu). */
  const margin = useMemo(() => {
    if (!product) return null;
    const cost = product.average_cost_fcfa ?? product.purchase_price;
    if (cost === null || cost === undefined) return null;
    if (product.retail_price === null || product.retail_price === undefined) return null;
    return product.retail_price - cost;
  }, [product]);

  return {
    productQuery,
    priceHistoryQuery,
    product,
    history,
    purchaseHistory,
    retailHistory,
    lastPurchaseChange,
    lastRetailChange,
    margin,
    refetch: () => {
      void productQuery.refetch();
      void priceHistoryQuery.refetch();
    },
  };
}
