# Refonte UX/UI DEPOTPRO — Audit, cartographie et compte rendu

**Date :** 2026-12-06
**Branche :** `arena/767532d6-ss-depot-rust`
**Périmètre :** frontend React/TypeScript uniquement (navigation, accueil, clients, produits, formulaires, design system).
**Hors périmètre respecté :** aucune migration d'architecture, backend Axum/SQLite et modèles Rust métier inchangés, endpoints conservés, documents PDF/reçus intacts.

---

## 1. Audit de l'interface existante

### 1.1 Constat général

L'application comptait **19 routes** et une sidebar de **6 groupes / 17 entrées**, avec des libellés techniques
(« Consignations & Emballages vides », « Créances clients », « Catalogue produits & conditionnements ») et des
notions mélangées (ventes, dettes, emballages, trésorerie). Le gérant devait connaître le vocabulaire de gestion
pour retrouver une action.

| Problème constaté | Exemple concret |
|---|---|
| Trop d'entrées de même niveau | 17 liens, dont 4 pour la seule vente |
| Doublons de parcours | La fiche client existait en **modale** ; les créances dans une **autre page** ; les casiers dans une **troisième** |
| Formulaires exhaustifs d'emblée | Création client : 10 champs affichés, dont crédit/plafond/échéance avant même le téléphone |
| Création produit : assistant 6 étapes | Identité → Contenant → Emballage → Unités → Tarifs → Stock, pour un simple prix d'achat/vente |
| Informations techniques en colonne principale | La liste produit affichait d'abord référence, SKU, brasseries, marques, fournisseur, conditionnements… avant les prix |
| KPI non orientés métier | 8 cartes, aucune « Ventes du jour », aucun « Casiers à récupérer » |
| Bruit visuel | Dégradés, ombres, animations d'apparition sur chaque ligne de tableau, cartes redondantes |

### 1.2 Inventaire des pages avant refonte

| Route | Page | Contenu |
|---|---|---|
| `/` | Dashboard | 8 KPI globaux, graphe mensuel, top produits, stock faible, audit |
| `/sales/new` | POS | Catalogue + panier + encaissement |
| `/orders` | Commandes mixtes | Assistant 5 étapes (client, lignes, casiers, récap, confirmation) |
| `/sales` | Historique ventes | Table + détail + retour/annulation |
| `/commercial-documents` | Reçus & bons | Registre documentaire + approbations |
| `/clients` | Clients | Table + modales créer/éditer/crédit/**fiche** |
| `/debts` | Créances | Table des encaissements |
| `/products` | Produits | Table + assistant 6 étapes + conditionnements + CSV + presets |
| `/stock`, `/inventories` | Stocks, inventaires | Mouvements et comptages |
| `/consignments` | Emballages | Casiers, soldes clients, retours |
| `/suppliers`, `/purchases` | Fournisseurs, achats | CMD/REC |
| `/cash`, `/expenses`, `/reports` | Caisse, dépenses, rapports | Trésorerie |
| `/settings`, `/backups` | Paramètres, sauvegardes | Société, RBAC, PIN, backups |

### 1.3 Réutilisation décidée (avant toute création)

Composants et hooks conservés tels quels : `DataTable`, `MetricCard`, `ModalDialog`, `MoneyInput`,
`QuantityInput`, `SearchInput`, `InlineAlert`, `StatusBadge`, `States` (Loading/Error/Empty), `DocumentPrintModal`,
`DebtPayModal`, `DebtHistoryModal`, `ClientCreateModal`/`ClientEditModal` (simplifiés), `useClientsQueries`,
`useDebtsQueries`, `useProductsQueries`, `useProductMutations`, `useSettingsQueries`, `apiClient` (HTTP + Tauri).
Aucun endpoint ni contrat d'API modifié.

---

## 2. Nouvelle architecture de navigation

Sept entrées, une seule source de vérité : `src/layouts/navigation.ts` (sidebar, fil d'Ariane, titres,
recherche globale et barre mobile lisent ce fichier).

| # | Section | Sous-pages | Rôle |
|---|---|---|---|
| 1 | **Accueil** | — | Ventes du jour, encaissements, créances, clients, produits, alertes, casiers |
| 2 | **Ventes** | Nouvelle vente · Commandes mixtes · Historique · Reçus & bons | Tout le cycle de vente |
| 3 | **Clients** | Clients · Créances | Fiche client unifiée, dettes et casiers |
| 4 | **Produits** | — | Catalogue, prix d'achat/vente, conditionnements |
| 5 | **Approvisionnement** | Commandes & réceptions · Fournisseurs | Achats et dettes fournisseurs |
| 6 | **Gestion** | Stocks · Inventaires · Casiers · Caisse · Dépenses · Rapports · Sauvegardes | Fonctions secondaires regroupées |
| 7 | **Paramètres** | — | Dépôt, paiement, sécurité, préférences |

Mécanique d'interface :

- **Sidebar compacte** : 7 lignes toujours visibles ; les sous-pages de la section active se déplient
  automatiquement (pas de menu à trois niveaux).
- **Barre de section** (`SectionNav`) sous l'en-tête : onglets horizontaux des sous-pages, scrollables sur mobile.
- **Barre mobile** (5 raccourcis) : Accueil · Vendre · Clients · Produits · Gestion.
- **Recherche globale (Ctrl+K)** mise à jour avec les nouveaux libellés.
- Routes et URL **inchangées** (aucun lien profond cassé) + nouvelle route `/clients/:id`.

---

## 3. Refonte du tableau de bord (Accueil)

Sept indicateurs demandés, calculés sans modification backend :

| Indicateur | Source existante |
|---|---|
| Ventes du jour (CA + nb) | `getReports(today, today)` → `commercial` |
| Encaissements du jour | `getReports(today, today)` → `paid_amount` |
| Créances clients | `getDashboard()` → `receivablesTotal` |
| Nombre de clients | `listClients()` |
| Nombre de produits | `listProducts({pageSize:1})` → `total` |
| Alertes stock | `getDashboard()` → `lowStockCount` / `outOfStockCount` + liste |
| Casiers à récupérer | `getConsignmentsOverview()` → Σ `balance_pieces` |

Le graphique mensuel et le top produits sont conservés dans un bloc secondaire « Analyse du mois », et les
échéances en retard restent signalées en haut. Actions rapides : Nouvelle vente, Approvisionnement, Encaisser.

## 4. Fiche client unifiée

Nouvelle page `/clients/:id` (remplace la modale) avec trois onglets :

1. **Vue générale** — identité, téléphone, adresse, date de création, situation du compte (dette commerciale,
   paiements, total achats, solde, casiers dus), alertes, actions.
2. **Commandes** — historique des ventes (date, produits, quantités, prix, montants, paiements, retours) ;
   accès au détail/impression.
3. **Compte & casiers** — créances avec encaissement et historique des paiements ; obligations de retour par
   type de casier ; règlement de dettes d'emballage (séparé de la dette commerciale).

Actions visibles : **Nouvelle vente** (pré-sélectionne le client dans le POS), **Enregistrer un paiement**,
**Consulter l'historique**, Modifier, Paramètres de crédit.

## 5. Catalogue produits

La liste affiche en priorité : **Produit** (nom + référence), **Catégorie** (Alcool / Sans alcool), **Prix d'achat**,
**Prix de vente**, **Stock**. Les caractéristiques (brasserie, marque, type, contenant, volume, conditionnement,
capacité casier, règles d'emballage, seuil) restent dans la fiche. Le prix d'achat, le prix de vente et le seuil sont
modifiables directement via la fiche.

## 6. Formulaires progressifs

- **Nouveau client** : Nom + Téléphone visibles ; « Informations complémentaires » (type, adresse, ville, e-mail,
  contact) et « Crédit » (politique, plafond, échéance) repliés.
- **Nouveau produit** : Nom, Catégorie, Alcool/Sans alcool, Prix d'achat, Prix de vente, Unité de base visibles ;
  accordéons « Caractéristiques », « Conditionnements & unités de vente », « Tarifs avancés & consignes »,
  « Stock, seuils & fournisseur ».
- Les contrôles métier existants sont **tous conservés** (schémas Zod inchangés, validations Rust intactes).

## 7. Règles métier préservées

- Casiers plastiques : suivi physique et financier séparé de la dette commerciale (`listPackagingObligations`,
  `getPackagingDashboard`, `payPackagingDebt`).
- Compatibilité casier/produit, ventes à crédit, paiements espèces et numériques, réceptions fournisseurs,
  reçus et bons, traçabilité, contrôles de validation : **aucune modification** de ces flux.
- Verre/canettes/PET : aucune transformation en objet de retour financier.
- Aucune donnée historique supprimée, backend SQLite intact.

---

## 8. Rapport de modifications (implémentation réelle)

### 8.1 Navigation et structure

| Fichier | Nature | Contenu |
|---|---|---|
| `src/layouts/navigation.ts` | **créé** | Source unique : `NAV_SECTIONS` (7 sections), `PAGE_TITLES`, `resolvePageMeta`, `sectionTabs`, `searchableScreens`, `isClientDetailPath`. |
| `src/layouts/Sidebar.tsx` | réécrit | 7 entrées toujours visibles, sous-pages de la section active dépliées, mode réduit (70 px) et tiroir mobile conservés. |
| `src/layouts/SectionNav.tsx` | **créé** | Barre d'onglets horizontale de la section active (défilement horizontal sur mobile). |
| `src/layouts/MobileNav.tsx` | **créé** | Barre inférieure : Accueil · Vendre · Clients · Produits · Gestion. |
| `src/layouts/AppLayout.tsx` | réécrit | Intègre sidebar, en-tête, onglets de section, navigation mobile ; verrou d'inactivité et tips métier conservés. |
| `src/layouts/Header.tsx` | modifié | Fil d'Ariane `section / page` et titre `h1` issus de `navigation.ts` (plus de table de titres en double). |
| `src/components/common/GlobalSearchModal.tsx` | modifié | Écrans issus de `searchableScreens()`, les résultats clients ouvrent `/clients/{id}`. |

### 8.2 Accueil (tableau de bord)

| Fichier | Nature | Contenu |
|---|---|---|
| `src/pages/DashboardPage.tsx` | réécrit | En-tête + 3 actions rapides, bandeau échéances, grille des 7 indicateurs, bloc repliable « Analyse du mois » (graphe, top produits, stock faible, audit). |
| `src/features/reports/components/DashboardKpiGrid.tsx` | réécrit | `DashboardEssentialGrid` (ventes du jour, encaissements, créances, clients, produits, alertes stock, casiers, caisse), `DashboardOverdueAlerts`. |
| `src/features/reports/components/DashboardPanels.tsx` | modifié | Barrel mis à jour (nouvelle grille, suppression de l'ancienne grille 8 cartes devenue morte). |
| `src/features/reports/hooks/useDashboardData.ts` | modifié | Ajoute ventes/encaissements du jour (`getReports(today,today)`) + repli sur l'historique des ventes si le rôle n'a pas `ReportsRead` (caissier), comptage clients/produits et agrégation des casiers dus. |

Totaux vérifiés : 7 indicateurs métier + 1 carte « Caisse » d'appoint, aucune donnée financière recalculée côté backend.

### 8.3 Fiche client unique

| Fichier | Nature | Contenu |
|---|---|---|
| `src/pages/ClientDetailPage.tsx` | **créé** | Route `/clients/:id`, 3 onglets (Vue générale, Commandes, Compte et casiers), actions Nouvelle vente / Enregistrer un paiement / Consulter l'historique / Modifier / Crédit, détail vente + impression + retour + annulation. |
| `src/features/clients/hooks/useClientProfile.ts` | **créé** | Agrège `listClients`, `listSales` (p.1 ×100, filtré client, ventes annulées exclues), `listReceivables`, `getConsignmentsOverview`, `listPackagingObligations`, `getPackagingDashboard` ; `summarizeClient` et mutations de paiement (créance et emballages, séparées). |
| `src/features/clients/components/ClientSummaryHeader.tsx` | **créé** | Identité + 4 synthèses (dette commerciale, paiements, total achats, casiers à récupérer + caution détenue). |
| `src/features/clients/components/ClientOrdersTab.tsx` | **créé** | Historique paginé et triable (référence, date, type, montants, statut) + accès au détail. |
| `src/features/clients/components/ClientAccountTab.tsx` | **créé** | Dettes commerciales (encaissement), casiers par type, obligations de retour et règlement de la dette d'emballage — **jamais fusionnées**. |
| `src/features/clients/components/ClientsTable.tsx` | réécrit | Nom, type, crédit autorisé, dette client, casiers dus, actions compactes, ligne cliquable → fiche. |
| `src/pages/ClientsPage.tsx` | réécrit | 4 compteurs de synthèse, recherche, création rapide, édition, crédit ; plus de modale de fiche. |
| `src/components/common/MetricCard.tsx` | modifié | Carte KPI statique : fondu d'apparition et effets de survol animés retirés, survol par bordure uniquement. |
| `src/components/tables/DataTable.tsx` | modifié | Animations décoratives retirées (apparition ligne par ligne, wrapper animé, boutons animés) : lignes statiques, survol CSS, séparateurs discrets. |
| `src/layouts/AppLayout.tsx` | modifié | Transition de page réduite à un fondu de 140 ms (plus de glissement vertical). |
| `src/features/clients/components/ClientDetailModal.tsx` | **supprimé** | Remplacé par la fiche unique (aucune autre référence). |

### 8.4 Produits

| Fichier | Nature | Contenu |
|---|---|---|
| `src/features/products/components/ProductsTable.tsx` | réécrit | Colonnes prioritaires : **Produit**, **Catégorie Alcool / Sans alcool**, **Prix d'achat** (avec rappel CUMP), **Prix de vente** (avec marge), **Stock** (avec seuil). Actions : fiche complète, **édition rapide des prix**, conditionnements, archivage, suppression Owner. Les cellules de prix sont elles-mêmes cliquables. |
| `src/features/products/utils/productCategory.ts` | **créé** | Classement d'affichage Alcool / Sans alcool : `is_alcoholic` prioritaire, sinon familles du catalogue. Lecture seule. |
| `src/features/products/components/ProductEssentialsFields.tsx` | **créé** | Nom, catégorie, unité de stock, Alcool/Sans alcool, prix d'achat fournisseur, prix de vente client + marge et alerte anti-doublon. |
| `src/features/products/components/ProductFormModal.tsx` | réécrit | Fiche progressive : essentiels visibles, 5 accordéons (Aperçu boisson/contenant, Conditionnements & unités, Tarifs avancés & consignes, Stock/seuils/fournisseur, Identité technique), ouverture automatique des sections si la validation échoue. |
| `src/features/products/components/ProductStepIdentity.tsx` | modifié | Option `hideName` (le nom n'est plus saisi deux fois). |
| `src/features/products/components/ProductStepPackaging.tsx` | modifié | Suppression du doublon « unité de base ». |
| `src/features/products/components/ProductStepUnitsAndPricing.tsx` | modifié | Option `showCorePrices` : les deux prix principaux ne sont plus dupliqués dans l'accordéon technique. |
| `src/features/products/components/ProductPricesModal.tsx` | **créé** | Modification directe des prix depuis la liste (2 champs : prix d'achat fournisseur, prix de vente client), rappel du CUMP en lecture, marge calculée en direct et alerte si marge négative. Les tarifs gros/demi-gros restent dans la fiche complète. |
| `src/features/products/hooks/useProductMutations.ts` | modifié | Ajout de `updatePricesMutation` (`updateProduct` avec `purchase_price` + `retail_price` uniquement), callback `onPricesUpdated`. Aucun contrat d'API modifié. |

### 8.4 bis Fiche produit dédiée `/products/:id`

| Fichier | Nature | Contenu |
|---|---|---|
| `src/pages/ProductDetailPage.tsx` | **créé** | Fiche produit lisible : 4 indicateurs séparés (**prix d'achat fournisseur**, **CUMP**, **prix de vente client** + marge, **stock** / seuil), bloc repliable « Informations générales et caractéristiques », table des conditionnements (achat / gros / demi-gros / détail / consigne), unités de vente, historique des changements de prix, actions « Modifier les prix », « Modifier la fiche », « Vendre ce produit », « Mouvements de stock ». |
| `src/features/products/hooks/useProductProfile.ts` | **créé** | Charge `getProduct(id)` + `listProductPriceHistory(id)` ; dérive marge, dernier changement d'achat et de vente. Lecture seule. |
| `src/features/products/components/ProductProfileSections.tsx` | **créé** | Blocs d'affichage de la fiche (en-tête, conditionnements, unités, historique). |
| `src/pages/ProductsPage.tsx` / `ProductsTable.tsx` | modifiés | Le nom du produit et la ligne ouvrent la fiche `/products/:id` ; l'édition complète reste accessible par l'icône crayon. |
| `src/layouts/navigation.ts` | modifié | `/products/:id` résolu comme « Fiche produit », section Produits active. |
| `src/App.tsx` | modifié | Route lazy `/products/:id`. |

Ajout technique minimal côté desktop (aucun changement de modèle ni d'endpoint serveur) :

| Fichier | Nature | Contenu |
|---|---|---|
| `src/services/api/contracts/commerceContracts.ts` | modifié | `getProduct(id)`, `listProductPriceHistory(productId, {page,pageSize})`. |
| `src/services/api/http/httpCommerceRoutes.ts` | modifié | `GET /api/products/:id` (déjà existant côté Axum) et `GET /api/price-history?search=product&entityId=…` (déjà existant, permission `CatalogRead`). |
| `src/services/api/tauri/tauriCatalogApi.ts` | modifié | Invocations `get_product` et `list_product_price_history`. |
| `src-tauri/src/commands/products.rs` | modifié | Commande `get_product` (délègue à `products::get_product_by_id`, permission `CatalogRead`). |
| `src-tauri/src/commands/catalogue_v4.rs` | modifié | Commande `list_product_price_history` (délègue à `catalogue::list_price_history`). |
| `src-tauri/src/lib.rs` | modifié | Enregistrement des deux commandes dans `invoke_handler`. |

Aucune table, migration ou requête métier nouvelle : les deux commandes desktop appellent des fonctions core déjà
utilisées par le serveur HTTP.

### 8.5 Design system : confirmations, états et rythme visuel

| Fichier | Nature | Contenu |
|---|---|---|
| `src/components/dialogs/ConfirmDialog.tsx` | **créé** | Confirmation unique et réutilisable (titre, conséquence, bouton nommé, ton danger/avertissement, état de chargement, erreur). Remplace `window.confirm`. |
| `src/layouts/Header.tsx` | modifié | Fermeture de l'application : confirmation passée en `ConfirmDialog` (« Fermer DEPOTPRO ? »), puis second dialogue explicite si la sauvegarde automatique échoue (« Fermer sans sauvegarde », ton danger). |
| `src/layouts/HeaderActions.tsx` | modifié | Boutons de la barre d'actions statiques (plus de zoom/ombre animés), libellé « Éteindre » devenu « Fermer » et infobulle « sauvegarde automatique ». |
| `src/components/common/States.tsx` | modifié | `EmptyState`, `LoadingState` et `ErrorState` statiques avec rôles ARIA (`status`, `alert`) et libellés d'état concrets. |
| `src/features/sales/components/HeldSalesModal.tsx` | modifié | État vide explicatif (titre + aide) au lieu d'une ligne grise. |

Rythme vertical unifié : toutes les pages racine utilisent `space-y-5` (les marges `space-y-6` isolées de
Cash, Dépenses, Sauvegardes, Clients, Fournisseurs, Commandes, Paramètres et Rapports ont été alignées).

### 8.6 Formulaires progressifs et divers

| Fichier | Nature | Contenu |
|---|---|---|
| `src/features/clients/components/ClientCreateModal.tsx` | réécrit | Nom + téléphone visibles, « Informations complémentaires » et « Crédit et échéances » repliés (politique, plafond, échéance uniquement si utiles). |
| `src/features/purchases/components/PurchaseOrderModal.tsx` | modifié | État vide explicite, aide sur les emballages vides compatibles, total estimé hors réception. |
| `src/features/sales/components/PosPaymentPanel.tsx` | modifié | Remise globale masquée derrière « Options avancées » (sauf vente à crédit) : encaissement simple/mixte, total et bouton F9 inchangés. |
| `src/pages/{Cash,Expenses,Backups,Suppliers,Orders,Reports,Settings}Page.tsx` | modifiés | Rythme vertical aligné sur `space-y-5` (aucun changement fonctionnel). |
| `src/App.tsx` | modifié | Ajout de la route lazy `/clients/:id`. |
| `tests/e2e/app.spec.ts` | modifié | Titres `h1` synchronisés avec les nouveaux libellés (Accueil, Produits, Clients, Caisse, Paramètres, Sauvegardes, Rapports, Stocks, Inventaires, Approvisionnement, Casiers & emballages). Les sélecteurs métiers (doublons, presets, suppression Owner, POS, commandes mixtes) sont conservés. Le scénario commandes mixtes suit désormais 4 étapes et vérifie les totaux (9 600 / 10 600 FCFA) sur l'étape « Casiers & paiement ». |

### 8.7 Assistant « Commandes mixtes » (`/orders`)

Le parcours de prise de commande passe de **5 à 4 étapes** ; la logique métier (composition, allocations de casiers,
paiement mixte, reçus, actions de statut) n'est pas modifiée.

| Avant | Après | Effet |
|---|---|---|
| 1. Client → 2. Lignes → 3. Emballages → 4. Récapitulatif → 5. Confirmation | 1. Client → 2. Produits → 3. **Casiers & paiement** → 4. Confirmation | Le récapitulatif n'est plus un écran à part : les totaux CA / consignes / net à percevoir sont visibles en permanence dans un panneau latéral (colonne droite ≥ `lg`, ligne compacte sous les boutons en mobile). |
| Boutons d'étape purement textuels, cliquables sans condition | Fil d'étapes numérotées avec coche de complétion, `aria-current="step"` | Le gérant lit sa progression d'un coup d'œil ; les étapes non atteignables sont verrouillées avec une raison au survol. |
| « Suivant » sans aucun contrôle | « Suivant » désactivé tant que le prérequis de l'étape n'est pas rempli, message d'aide sous le formulaire | Plus de commande vide : client obligatoire à l'étape 1, au moins une ligne valide à l'étape 2. |
| Récapitulatif consultable seulement à l'étape 4 | Panneau `OrderSummaryPanel` permanent : client, nombre de lignes, avancement, marchandises, consignes, net à percevoir, alerte crédit | Les décisions se prennent sans aller-retour entre écrans. |

Points d'attention conservés à l'identique : impression / historique des accusés de commande, édition d'un brouillon
(`Modifier brouillon` ramène à l'étape 2), enchaînement brouillon → confirmation → livraison → encaissement → retour
casier, table « Commandes récentes » et tous les appels API (`createCustomerOrder`, `updateCustomerOrder`,
`confirmCustomerOrder`, `deliverCustomerOrder`, `payCustomerOrder`, `returnOrderPackaging`, `issueCustomerOrderReceipt`…).
Le scénario E2E « commandes mixtes » a été réaligné sur les 4 étapes (aucun sélecteur métier renommé).

### 8.8 Cohérence transversale : animations, mobile, accessibilité

Cette passe ne touche aucune règle métier : elle traite les trois exigences transverses du brief restées ouvertes
(« animations décoratives discrètes », « utilisable sur mobile », « cohérence visuelle »).

**1. Animations décoratives supprimées.** `motion` (Framer Motion) a été retiré du projet ; il n'animait que du
décor. Tous les composants concernés utilisent désormais des classes CSS sobres.

| Zone | Avant | Après |
|---|---|---|
| Cartes du tableau de bord, alertes, journal d'audit | apparition + survol qui soulève la carte | cartes statiques, simple changement de fond au survol |
| Catalogue POS, panier, bouton « Valider la vente (F9) » | ressorts, apparition/disparition des lignes, survols qui grossissent | rendu statique, transitions de couleur uniquement |
| Modales, déconnexion, écran de connexion, pavé PIN | apparition à ressort, survols `scale(1.05)`, halo animé | fondu CSS de 160 ms, survols de couleur |
| Barre latérale (accordéon, volet mobile) | hauteur et translation animées en JS | `dp-collapse` / `dp-drawer-in` en CSS |
| Chaque changement de page | fondu JS au remontage | `dp-page` (fondu CSS 160 ms) |

Effet mesurable : `vendor-ui` passe de **408 kB à 282 kB** (−126 kB) et la dépendance `motion` est déinstallée.
Les seules animations restantes sont des indicateurs d'état (spinner, `animate-pulse` de chargement, `animate-shake`
d'erreur de PIN), tous désactivés automatiquement par `prefers-reduced-motion`.

**2. Mobile.**

| Correctif | Fichier |
|---|---|
| Les lignes de commande fournisseur s'empilent en une colonne sous 640 px (au lieu de 5 colonnes de 12) et le bouton de suppression reçoit un libellé accessible | `PurchaseOrderModal.tsx` |
| Le tableau des casiers du client défile horizontalement au lieu de déborder | `ClientAccountTab.tsx` |
| Barre de recherche des ventes et des fournisseurs pleine largeur sur mobile (`w-full sm:w-72`) | `SalesHistoryPage.tsx`, `SuppliersPage.tsx` |
| Le récapitulatif de commande affiche le net à percevoir sous les boutons quand la colonne latérale est masquée | `OrdersPage.tsx` |

**3. Accessibilité et cohérence.**

- Anneau de focus clavier uniforme (`:focus-visible` bleu, offset 2 px) sur tous les boutons, liens et éléments
  interactifs — auparavant seul le pavé PIN en avait un.
- `aria-sort` sur les en-têtes triables et `aria-label` « Trier par … » sur les boutons de tri de `DataTable`.
- Libellés manquants ajoutés sur les boutons de fermeture (aperçu document, détail de vente, dette fournisseur,
  dialogue de confirmation) et sur la suppression d'article d'une commande fournisseur.
- `prefers-reduced-motion` respecté globalement ; les entrées de modales conservent une animation CSS très courte.
- Le détail d'une vente attrape désormais les erreurs de chargement au lieu de laisser une promesse non gérée.

Seule exception backend : deux commandes Tauri de **lecture** ajoutées (`get_product`, `list_product_price_history`)
pour que la fiche produit fonctionne aussi en mode desktop. Elles délèguent aux fonctions core existantes, avec la
permission `CatalogRead`. Aucune migration SQLite, aucun endpoint supprimé ou modifié, aucun builder PDF touché.

---

## 9. Validation

| Contrôle | Résultat |
|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** — 0 erreur |
| `npm run lint` (`eslint . --max-warnings 0`) | **PASS** — 0 erreur, 0 avertissement |
| `npm run build` (`vite build` + PWA) | **PASS** |
| `npm run test` (Rust, `cargo test --workspace`) | non exécutable dans cet environnement (toolchain Rust absent) — deux commandes Tauri ajoutées, sans modification de modèle ni de requête métier |
| `npm run test:e2e` (Playwright) | non exécutable ici (moteurs Playwright non installables) — sélecteurs synchronisés avec les nouveaux libellés |

### Couverture fonctionnelle attendue des parcours (vérifiée par lecture du code)

| Parcours | Statut |
|---|---|
| Création / édition client (progressive) | couvert, contrôles Zod inchangés |
| Vente à crédit, paiement mixte, reçu | inchangé (POS + `PosPaymentPanel`) |
| Obligations de retour casiers, compatibilité casiers/produits | inchangé, affichage séparé de la dette commerciale |
| Approvisionnements, réceptions et bons fournisseurs | inchangé, formulaire clarifié |
| Prix d'achat / prix de vente / CUMP | affichés séparément ; édition rapide depuis la liste, CUMP rappelé en lecture et présenté comme un calcul de stock |
| Thème clair et sombre | toutes les nouvelles surfaces utilisent les variantes `dark:` existantes |
| Animations décoratives | supprimées ; dépendance `motion` retirée, `prefers-reduced-motion` respecté |
| Usage mobile | lignes de formulaire empilées, tableaux défilants, recherche pleine largeur, total visible sous les boutons |
| Prise de commande clientèle (4 étapes) | couvert : garde-fous d'étape, récapitulatif permanent, casiers + paiement regroupés, actions de statut et reçus inchangés |

### Limites connues

- L'historique d'un client est filtré côté client sur les 100 ventes les plus récentes (`/api/sales` n'accepte pas de
  filtre `client_id`) : aucun endpoint n'a été ajouté conformément au périmètre.
- La fiche client est en lecture seule pour les obligations de retour : l'enregistrement d'un retour de casiers
  reste sur `/consignments` (payload métier complet `issue_id`/`pieces`/`condition_state`), pour ne pas contourner
  les règles de validation existantes.
