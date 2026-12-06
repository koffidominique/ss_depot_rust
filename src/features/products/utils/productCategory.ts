/* ============================================================================
 * Catégorie métier lisible : Alcool / Sans alcool
 * ----------------------------------------------------------------------------
 * Règle d'affichage dérivée du catalogue existant :
 *   1. Le drapeau produit `is_alcoholic` fait foi lorsqu'il est présent.
 *   2. Sinon, le libellé de la famille/catégorie est interprété.
 * Aucune écriture : ce classement ne modifie pas les données produit.
 * ============================================================================ */

const ALCOHOL_KEYWORDS = [
  'alcool',
  'bière',
  'biere',
  'brasserie',
  'vin',
  'spiritueux',
  'whisky',
  'whiskey',
  'liqueur',
  'cocktail',
  'rhum',
  'gin',
  'vodka',
  'cognac',
  'champagne',
  'mousseux',
  'cidre',
  'malt',
];

const NON_ALCOHOL_KEYWORDS = [
  'sans alcool',
  'boisson non alcool',
  'soda',
  'eau',
  'jus',
  'énergie',
  'energie',
  'énergétique',
  'energetique',
];

export type BeverageCategory = 'alcool' | 'sans_alcool' | 'mixte';

export function classifyBeverage(input: {
  is_alcoholic?: number | null;
  category_name?: string | null;
  subcategory_name?: string | null;
  ingredients?: string | null;
}): BeverageCategory {
  if (input.is_alcoholic === 1) return 'alcool';
  if (input.is_alcoholic === 0) return 'sans_alcool';

  const haystack = `${input.category_name ?? ''} ${input.subcategory_name ?? ''}`.toLowerCase();
  if (NON_ALCOHOL_KEYWORDS.some((word) => haystack.includes(word))) return 'sans_alcool';
  if (ALCOHOL_KEYWORDS.some((word) => haystack.includes(word))) return 'alcool';
  return 'mixte';
}

export const BEVERAGE_CATEGORY_LABELS: Record<BeverageCategory, string> = {
  alcool: 'Alcool',
  sans_alcool: 'Sans alcool',
  mixte: 'Non classé',
};
