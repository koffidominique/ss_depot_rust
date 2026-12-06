import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ModalDialog } from '../../../components/dialogs/ModalDialog.tsx';
import { MoneyInput } from '../../../components/common/MoneyInput.tsx';
import type { Product } from '../../../types/erp.ts';
import { formatFcfa } from '../../../utils/format.ts';

/* ============================================================================
 * Modification rapide des prix (liste produits)
 * ----------------------------------------------------------------------------
 * Deux champs seulement : prix d'achat fournisseur et prix de vente client.
 * Le CUMP est rappelé en lecture pour éviter toute confusion avec le prix
 * d'achat saisi. Les tarifs gros / demi-gros restent dans la fiche complète.
 * ============================================================================ */

function PricesBody({
  product,
  isPending,
  onClose,
  onSubmit,
}: {
  product: Product;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (args: { purchasePrice: number; retailPrice: number }) => void;
}) {
  const [purchasePrice, setPurchasePrice] = useState(product.purchase_price ?? 0);
  const [retailPrice, setRetailPrice] = useState(product.retail_price ?? 0);
  const margin = retailPrice - purchasePrice;

  return (
    <div className="mt-4 space-y-3">
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#667085] dark:text-slate-400">Coût moyen pondéré (CUMP)</span>
          <strong className="font-mono-num text-[#182230] dark:text-slate-200">
            {product.average_cost_fcfa !== null ? formatFcfa(product.average_cost_fcfa) : 'Non calculé'}
          </strong>
        </div>
        <p className="mt-1 text-[#667085] dark:text-slate-400">
          Le CUMP est un calcul de stock. Il ne remplace pas le prix d’achat négocié ci-dessous.
        </p>
      </div>

      <MoneyInput
        label="Prix d'achat fournisseur (FCFA)"
        value={purchasePrice}
        onChange={setPurchasePrice}
      />
      <MoneyInput label="Prix de vente client (FCFA)" value={retailPrice} onChange={setRetailPrice} />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] dark:bg-slate-900/70">
        <span className="text-[#667085] dark:text-slate-400">Marge brute unitaire</span>
        <span
          className={`font-mono-num font-semibold ${
            margin >= 0 ? 'text-[#16A36A]' : 'text-[#DC4545]'
          }`}
        >
          {formatFcfa(margin)}
        </span>
      </div>

      {margin < 0 && (
        <p role="alert" className="text-[11px] font-medium text-[#DC4545]">
          Le prix de vente est inférieur au prix d’achat : vérifiez la saisie.
        </p>
      )}

      <div className="flex justify-end gap-3 pt-1">
        <Dialog.Close asChild>
          <button
            type="button"
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium dark:border-slate-700"
          >
            Annuler
          </button>
        </Dialog.Close>
        <button
          type="button"
          disabled={isPending || purchasePrice < 0 || retailPrice < 0}
          onClick={() => onSubmit({ purchasePrice, retailPrice })}
          className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
        >
          Enregistrer les prix
        </button>
      </div>
      <button type="button" onClick={onClose} className="sr-only">
        Fermer
      </button>
    </div>
  );
}

export function ProductPricesModal({
  product,
  error,
  isPending,
  onClose,
  onSubmit,
}: {
  product: Product | null;
  error: string | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (args: { purchasePrice: number; retailPrice: number }) => void;
}) {
  return (
    <ModalDialog
      open={Boolean(product)}
      onOpenChange={(open) => !open && onClose()}
      title={product ? `Prix · ${product.name}` : 'Prix du produit'}
      subtitle="Prix d’achat fournisseur et prix de vente client, modifiables directement."
      maxWidthClass="max-w-md"
      error={error}
    >
      {product && (
        <PricesBody
          key={product.id}
          product={product}
          isPending={isPending}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </ModalDialog>
  );
}
