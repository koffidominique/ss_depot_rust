# DEPOTPRO PREMIUM V3 — Analyse complète du dépôt `ss_depot_rust`

- **Date** : 6 décembre 2026
- **Dépôt** : `koffidominique/ss_depot_rust` (« sous depot rust »)
- **Branche analysée** : `arena/767532d6-ss-depot-rust`, basée sur `main` @ `2c7d604` (merge PR #13, 22 nov. 2026)
- **Périmètre** : code source (React/TypeScript, Rust, Tauri, SQL, scripts), CI GitHub Actions, PR ouvertes, connecteurs **Supabase** et **Vercel** (lecture seule)

## Méthodologie et limites

| Vérification | Méthode | Résultat exploitable |
|---|---|---|
| TypeScript strict | `npm ci` puis `npm run typecheck` (local) | ✅ exit 0 |
| ESLint | `npm run lint` (local, `--max-warnings 0`) | ✅ exit 0 |
| Build production | `npm run build` (local) | ✅ 1,15 s, `dist/` 3,8 Mo |
| Audit dépendances npm | `npm audit` (local) | 0 vulnérabilité en production |
| Tests Rust / Clippy / fmt | **Pas de toolchain Rust dans le sandbox** (hôtes `static.rust-lang.org` injoignables) → annotations du run CI GitHub `45031824193` sur `main` | ❌ voir §7 (P0) |
| Supabase / Vercel | Connecteurs Arena (listage projets, tables publiques en lecture) | Voir §9 et §10 |

> ⚠️ Les résultats Rust ci-dessous proviennent de la CI officielle du dépôt, pas d'une exécution locale. Toute correction P0 devra être validée par `cargo test --workspace` sur un poste équipé.

---

## 1. Résumé exécutif

**DEPOTPRO V3 est un ERP local-first mature et bien conçu pour la gestion d'un dépôt de boissons (FCFA entiers, stock multi-conditionnements, consignations d'emballages), mais `main` est actuellement cassé côté Rust et le dépôt n'est ni déployé sur Vercel ni branché sur Supabase.**

| Axe | État | Commentaire |
|---|---|---|
| Produit / métier | 🟢 Solide | 19 écrans, ~148 routes API, 145 commandes Tauri, règles exactes (voir §4) |
| Frontend | 🟢 Vert | typecheck + lint + build OK vérifiés le 06/12/2026 |
| Backend Rust | 🔴 **Bloqué (P0)** | Erreur de compilation sur `main` depuis la PR #13 ; 8 jobs CI sur 11 en échec |
| Base de données | 🟢 / 🟡 | SQLite V23 cohérent en interne, nommage de fichiers de migration trompeur |
| Sécurité | 🟢 Bon niveau local-first | bcrypt, RBAC, origine stricte, backups AES-256-GCM ; sessions en mémoire (assumé) |
| Tests | 🟡 Volumineux mais grossiers | ~55 tests Rust, mais des fichiers de 1 000+ lignes avec 1 à 4 fonctions de test géantes |
| Supabase | ⚪ Non utilisé | 3 projets connectés, aucun lié à ce dépôt (aucune référence dans le code) |
| Vercel | 🔴 Non déployé | Aucun projet Vercel pour `ss_depot_rust` ; l'architecture actuelle est incompatible avec un hébergement serverless seul |
| Documentation | 🟡 À jour partiellement | `README.md` et `ARCHITECTURE_V3.md` décrivent encore l'ancien serveur Node/Express supprimé au lot « Rust only » |
| Hygiène du dépôt | 🟡 | Doublons de fichiers catalogue à la racine, dépendances mortes, nom de package `react-example` |

**Le seul point bloquant P0 tient en 2 fichiers** (`pdf/mod.rs` + `commercial_documents.rs`) : un import manquant, 2 avertissements Clippy et un défaut de formatage. Le corriger débloque mécaniquement tests Rust, benchmark, E2E et les deux builds Tauri.

---

## 2. Vue d'ensemble technique

### 2.1 Volumétrie (code suivi par Git : 560 fichiers)

| Zone | Fichiers | Lignes approx. |
|---|---:|---:|
| `src/` (frontend React/TS) | 206 | ~31 000 |
| `crates/depotpro-core/src/` (métier Rust) | 152 | ~29 900 |
| `crates/depotpro-server/src/` (Axum) | 34 | ~6 300 |
| `src-tauri/src/` (desktop) | 17 | ~2 700 |
| `migrations/sqlite/` (23 SQL + JSON de schéma) | 37 | ~2 100 |
| `scripts/` (Python + dev) | 7 | ~1 100 |
| `tests/e2e/` (Playwright) | 2 | ~420 |

### 2.2 Architecture réelle (vérifiée dans le code)

```
┌─────────────────────────────────────────────────────────────┐
│  Frontend React 19 + TypeScript strict + Vite 8 + Tailwind 4 │
│  19 pages · TanStack Query/Table · Zustand · Radix · Recharts│
│  PWA (vite-plugin-pwa, NetworkOnly sur /api)                 │
└──────────────┬──────────────────────────────┬───────────────┘
      mode navigateur (HTTP)          mode desktop (IPC Tauri)
               │                               │
┌──────────────▼──────────────┐   ┌────────────▼──────────────┐
│ depotpro-server (Axum 0.7)  │   │ src-tauri (Tauri 2)       │
│ 127.0.0.1:3000 par défaut   │   │ 145 commandes             │
│ sert dist/ + /api/* (148)   │   │ verrou mono-instance      │
└──────────────┬──────────────┘   └────────────┬──────────────┘
               └──────────────┬────────────────┘
                    ┌─────────▼──────────┐
                    │ depotpro-core      │  ← autorité métier unique
                    │ Money(i64) · Qty   │    SQLx/SQLite WAL
                    │ BEGIN IMMEDIATE    │    request_key (idempotence)
                    └─────────┬──────────┘
                    ┌─────────▼──────────┐
                    │ SQLite V23         │  data/depotpro_v3.db
                    │ VACUUM INTO backups│  AES-256-GCM (.dpbkp)
                    └────────────────────┘
```

- **Dev web** : `scripts/dev.mjs` lance Axum (:3000) + Vite (:5173, proxy `/api` → Axum).
- **Prod web** : Axum sert `dist/` et l'API sur le même port (pas de serveur Node métier — il a été supprimé au lot 1 « Rust only », `docs/LOT_01_RUST_ONLY.md`).
- **Desktop** : Tauri 2 + le même `depotpro-core`, stockage en `app_data_dir` OS, CSP stricte (`default-src 'self'`), capabilities minimales.

### 2.3 Frontend

- **Routes** (18 + login) : tableau de bord, POS (`/sales/new`), commandes clients, historique des ventes, documents commerciaux (validation 4 yeux), clients, dettes, produits, stock, inventaires, consignations, fournisseurs, achats, caisse, dépenses, rapports, paramètres, sauvegardes.
- **Client API unifié** (`src/services/api/ApiClient.ts`) : contrats par domaine (`commerce`, `orders`, `commercialDocuments`, `operations`) implémentés en HTTP (`httpTransport.ts`, `fetch` same-origin, token Bearer + `X-DepotPro-Token`). Le token est stocké en **`sessionStorage`** (bon choix), les paniers mis en attente en `localStorage`.
- **Code-splitting effectif** : le build produit un chunk par page + vendors séparés (`vendor-react`, `vendor-charts`, `vendor-tanstack`, `vendor-icons`, `vendor-ui`).
- **Build vérifié le 06/12/2026** : 1,15 s ; précache PWA 58 entrées / 2,7 Mo. Plus gros chunks : `vendor-ui` 408 Ko (gzip 129 Ko), `vendor-charts` 381 Ko (gzip 110 Ko), `ProductsPage` 97 Ko. Acceptable pour un ERP local, `vendor-charts`/`vendor-ui` restent les leviers d'optimisation.

### 2.4 Cœur métier Rust (`depotpro-core`)

Domaines (`src/application/`) : `auth` (PIN bcrypt coût 10, RBAC, sessions), `sales`, `purchases`, `orders`, `commercial_documents` (approbations), `cash` (sessions de caisse, créances, dépenses), `consignments` + `packaging_obligations` + `packaging_components` + `partial_returns` (le cœur « emballages consignés »), `catalogue` (producteurs, marques, variantes, conditionnements, listes de prix — catalogue V4 type BDBoisson), `inventory`, `products`, `reports`, `pdf` (rendu PDF maison, sans dépendance), `product_catalogue`.

Points forts vérifiés dans le code :

- `Money(i64)` en FCFA entiers, arithmétique `checked_*` (via i128 intermédiaire) — aucun `f64` monétaire.
- `Quantity { milli_units: i64 }` : parsing décimal sans flottant, refus au-delà de 3 décimales (pas d'arrondi silencieux).
- Écritures : verrou applicatif + `BEGIN IMMEDIATE`, idempotence par `request_key` sur les opérations sensibles (ventes, achats, caisse, retours…), journal d'audit (`audit_log_tx`).
- Sauvegardes : `wal_checkpoint(TRUNCATE)` + `VACUUM INTO`, `integrity_check`/`foreign_key_check`, archives chiffrées AES-256-GCM + PBKDF2-HMAC-SHA256 (`.dpbkp`).

### 2.5 Serveur Axum (`depotpro-server`)

- **148 chemins `/api/*` uniques** déclarés dans les routeurs (`commerce_routes`, `catalogue_routes`, `orders_routes`), handlers découpés par domaine.
- Bind **`127.0.0.1:3000` par défaut** (`DEPOTPRO_HOST`/`PORT` surchargeables), DB par `DEPOTPRO_DB_PATH`, backups par `DEPOTPRO_BACKUP_DIR`.
- `security.rs` : validation d'origine très stricte (parsing hostile — rejet `@ ? # \ /`, normalisation des ports par défaut, hôtes loopback uniquement sauf configuration explicite), en-têtes de sécurité, rate-limiter d'authentification.
- ⚠️ **Dérive documentaire** : `docs/api/openapi.yaml` ne documente que **20 chemins** (279 lignes) sur 148. Le contrat réel est dans les routeurs Rust et les contrats TypeScript, pas dans l'OpenAPI.

### 2.6 Base de données SQLite — migrations V1 → V23

- Le registre Rust (`sql_defs.rs`) déclare **23 migrations séquentielles** (`CURRENT_SCHEMA_VERSION = 23`, `MIN_SUPPORTED = 1`), chacune `include_str!` de son fichier SQL, appliquées en transaction avec détection des colonnes déjà présentes.
- ⚠️ **Nommage trompeur des fichiers** : il existe deux fichiers `0007_*` (`0007_inactivity_timeout.sql` = V7, et `0007_packaging_components.sql` = **V11** dans le registre) et **aucun fichier `0011_*.sql`**. Fonctionnel (le registre fait foi), mais piège pour tout nouvel arrivant et pour les scripts externes.
- Les `expected_schema_v*.json` présents (v4, v5, v7, v10, v12–v15, v18–v23) sont incomplets ; seul **v23** est consommé par le test `lot4_migrations.rs` (`gen_schema.rs` régénère v23 en dur).
- Migration V2 (Python) → V3 : `scripts/migrate_v2_to_v3.py --strict`, testée en CI (job 5, actuellement bloqué par le P0 Rust, pas par le script).

---

## 3. Sécurité

**Points forts**

- PIN à 6 chiffres hachés **bcrypt (coût 10)**, verrouillage après échecs, RBAC par permissions (`cash:operate`, etc.), rôles propriétaire/admin/opérateur.
- Sessions : tokens UUID doubles, expiration par inactivité **et** durée de vie max (configurables par env), révocation, purge des expirées. Token côté navigateur en `sessionStorage` uniquement.
- Origine stricte + bind loopback par défaut : le serveur n'est pas exposé au réseau en configuration standard.
- Tauri : CSP `default-src 'self'`, capabilities minimales, verrou d'instance unique.
- Aucun secret en dur trouvé dans le code scanné (le seul `GEMINI_API_KEY` est dans `.env.example`, voir §8).

**Points d'attention**

- **Sessions en mémoire** (`SessionStore` HashMap) : perdues à chaque redémarrage du serveur, mono-instance obligatoire. Cohérent avec le modèle local-first mono-poste, mais à assumer explicitement (déconnexion forcée de tous les utilisateurs à chaque restart) et incompatible avec tout déploiement multi-instances.
- Pas de scan de secrets en CI (ex. `gitleaks`) malgré un historique de dépôts multiples chez le même auteur.
- Côté Vercel (autre projet, §10) : une clé `anon` Supabase est exposée en variable d'environnement `plain` — normal pour une clé anon **si** la RLS est active, mais la variable `SUPABASE_SERVICE_ROLE_KEY` (vide à ce jour) ne doit jamais fuiter côté client.

---

## 4. Tests et CI — 🔴 P0 : `main` ne compile plus

### 4.1 Inventaire des tests

- **Rust** : ~55 annotations `#[test]`/`#[tokio::test]` (40 dans `crates/depotpro-core/tests/` — 15 fichiers `lot1…lot11`, `scenarios`, `bdboisson_v4`… — + 5 côté serveur + unitaires dans les modules `domain`, `pdf`…).
- ⚠️ **Granularité très faible** : `scenarios.rs` fait 1 628 lignes pour 4 fonctions de test, `lot9_parity.rs` 1 070 lignes pour 1 fonction. Un échec = tout le scénario tombe, sans localisation fine. C'est le principal facteur de risque de régression silencieuse.
- **E2E Playwright** : 7 tests (`tests/e2e/app.spec.ts`, mode sérial), nécessitent Axum + build.
- **Benchmark** : 10k produits / 100k lignes (job CI 5).

### 4.2 État CI sur `main` (run 45031824193, commit `2c7d604`)

| # | Job | Statut |
|---|---|---|
| 1 | TypeScript typecheck | ✅ |
| 2 | ESLint (max-warnings 0) | ✅ |
| 3 | Build production Vite | ✅ |
| 4 | Playwright E2E | ❌ (cascade P0) |
| 5 | Migration SQLite + benchmark | ❌ (cascade P0) |
| 6 | Tests Rust core | ❌ **P0** |
| 7 | Tests Axum server | ❌ **P0** |
| 8 | Clippy `-D warnings` | ❌ **P0 + 2 warnings** |
| 9 | `cargo fmt --check` | ❌ format |
| 10 | Tauri Windows | ❌ (cascade P0) |
| 11 | Tauri macOS | ❌ (cascade P0) |

### 4.3 Causes racines (annotations CI)

1. **Erreur de compilation E0425** — `crates/depotpro-core/src/application/pdf/mod.rs:159` :
   `let company: AppSettingsDto = serde_json::from_value(...)` utilise le type en code **non-test**, alors que l'import `use crate::application::reports::AppSettingsDto;` n'existe qu'à la ligne 186, dans le module `#[cfg(test)]`. Introduit par la PR #13 (reçu de commande PDF). **Correctif (1 ligne)** : ajouter l'import en tête de fichier, à côté de `use crate::application::reports::get_settings;`.
2. **Clippy `-D warnings`** — `commercial_documents.rs:654` (`let mut rows_query` jamais muté ensuite) et `:381` (`notes` assigné dans la branche `customer_order` mais jamais relu — à vérifier : bug de DTO ou variable morte ?).
3. **`cargo fmt`** — 8 diffs, tous dans `commercial_documents.rs` (lignes 97, 104, 117, 124, 128, 134, 139, 168).

> À noter : les jobs 1–3 (frontend) sont verts — vérifiés aussi localement le 06/12/2026 (`typecheck` ✅, `lint` ✅, `build` ✅). Les warnings « Node 20 deprecated » sur `actions/checkout@v4` sont cosmétiques (forçage Node 24 côté GitHub).

**La PR #14 ouverte** (« supplier document PDF renderer… », non-draft, fusionnable) échoue sur la même CI — elle ne doit pas être mergée avant le correctif P0, et les PR draft #9 et #5 attendent depuis le 21–22 novembre.

---

## 5. Git et processus

- Historique : `main` alimenté par PRs numérotées (#11, #12, #13 mergées en novembre 2026), branches `arena/*` et `feature/*`.
- **3 PR ouvertes** : #14 (ouverte, CI rouge), #9 (draft, archive documents/recherche avancée), #5 (draft, formulaire catalogue V18).
- La CI est exemplaire sur le papier (11 jobs : TS, lint, build, E2E, migration, tests ×2, clippy, fmt, Tauri ×2 plateformes) — mais **rouge sur `main` depuis le merge #13**, ce qui invalide le « 17 binaires vertes » affirmé dans le `README.md` (« État de production, novembre 2026 »).

---

## 6. Supabase — connecté, mais non utilisé par ce dépôt

Projets accessibles via le connecteur (région `eu-west-1`, organisation unique) :

| Projet | Statut | Contenu public (lecture) | Lien avec `ss_depot_rust` |
|---|---|---|---|
| `barbercut` (`bdqfqekj…`) | ⏸️ INACTIVE | — | Aucun |
| `pro_ivoire` (`pmxcwicro…`) | ✅ ACTIVE_HEALTHY | 55 tables : marketplace de services (interventions, professionnels, prestations, avis, géographie CI…) | Aucun |
| `ivoirepro-services` (`qnvuobjo…`) | ✅ ACTIVE_HEALTHY | 55 tables (même famille fonctionnelle) | Aucun |

- **Zéro référence** à Supabase dans le code (`grep -ri supabase` sur `.ts/.tsx/.rs/.toml/.json` : aucun résultat), aucun dossier `supabase/`, aucune migration Postgres. L'application est **SQLite mono-poste par conception** (`BEGIN IMMEDIATE`, `VACUUM INTO`, verrou d'instance).
- Conclusion : les connecteurs sont actifs dans Arena, mais **ce dépôt n'utilise ni Supabase Auth, ni la base, ni le storage**. Brancher Supabase = chantier de réarchitecture (Postgres + RLS + résolution des écritures concurrentes), à ne lancer que si le besoin multi-dépôts synchronisés devient réel.

## 7. Vercel — non déployé, et incompatible en l'état

- Projets Vercel trouvés : `dept-ss-recu` (repo `dept_ss_recu`) et `depot-boisson-gros` (repo `depot_boisson_gros`, avec variables `USE_SUPABASE`/`SUPABASE_URL`/`VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`). Recherche `ss_depot` : **0 projet**. Ce dépôt (`ss_depot_rust`) n'a **aucun déploiement Vercel**.
- **Incompatibilité structurelle** : Vercel héberge du statique/serverless éphémère ; DEPOTPRO exige un processus Axum persistant + un fichier SQLite durable, et le frontend appelle `/api/*` en relatif same-origin (`httpTransport.ts`). Déployer le seul `dist/` sur Vercel donnerait une SPA qui échoue sur toutes les données.
- Options réalistes, par ordre de cohérence avec le design actuel :
  1. **Garder le local-first** (recommandé) : Axum/Tauri sur le poste du dépôt ; Vercel éventuellement pour une page vitrine/statique.
  2. **VPS/conteneur** pour `depotpro-server` (bind `0.0.0.0` + reverse-proxy TLS), Vercel en frontal avec rewrite `/api/*` → backend. Attention : sessions en mémoire = 1 seule instance.
  3. **Réécriture backend Postgres/Supabase** : hors périmètre raisonnable sans nouveau cahier des charges.

---

## 8. Hygiène, documentation et dette technique

| Constat | Détail |
|---|---|
| 📄 Docs obsolètes | `README.md` (l.8, 16, 87) et `docs/ARCHITECTURE_V3.md` décrivent un serveur **Node/Express + `node:sqlite`** supprimé au lot « Rust only » (`server.ts`/`server/**` retirés). Le `README` annonce aussi des tests Rust verts, contredit par la CI. |
| 📦 Doublons racine | `brassivoire_catalog.json` ≡ `product_model.json` (MD5 identiques, 39 Ko) ; 8 gros `.md` de travail à la racine (`Prompt.md` 59 Ko, `syst_emballages.md` 57 Ko, `Remediation.md` 51 Ko, `BDBoisson.md` 52 Ko, `MAJ.md` 46 Ko…) + 35 fichiers dans `docs/`. À ranger dans `docs/` ou un dossier `data/catalogs/`. |
| 🧹 Dépendances mortes | `@google/genai`, `dotenv`, `react-is` : **0 référence** dans `src/`/`crates/`/`scripts/`. `.env.example` parle encore de l'AI Studio/Gemini alors qu'aucun appel Gemini n'existe. |
| 🏷️ Identité package | `package.json` : nom `react-example`, version `0.0.0`, alors que Cargo/Tauri sont en `3.0.0`. |
| 🔒 Vulnérabilités dev | `npm audit` : 0 en production ; 5 en dev (`minimatch`/`glob` via `vite-plugin-pwa`, correctif = downgrade breaking `vite-plugin-pwa@1.1.0`). Risque faible (outillage build), à traiter à la prochaine montée de version. |
| 🗂️ Migrations | Fichier `0007_packaging_components.sql` enregistré comme V11 ; `expected_schema` JSON partiels (seul v23 testé). Renommer le fichier V11 serait un changement risqué (déjà appliqué en bases clientes) : préférer un `README` de mapping plutôt qu'un renommage. |
| 📐 OpenAPI | 20 chemins documentés / 148 réels. Régénérer depuis les routeurs ou marquer le fichier comme partiel. |
| ✅ Bonnes pratiques présentes | 0 `TODO`/`FIXME` dans le code, 0 `unsafe` Rust relevé, `unwrap()` concentrés dans les handlers/tests (à auditer sur les chemins d'erreur réseau/DB), tests de sécurité dédiés (`lot6_security.rs`, `security_tests.rs`). |

---

## 9. Plan d'action priorisé

### P0 — Débloquer `main` (estimation : 2 fichiers, < 1 h avec un poste Rust)

1. `pdf/mod.rs` : ajouter `use crate::application::reports::AppSettingsDto;` en tête (fusionner avec l'import `get_settings` existant, retirer celui du module de test devenu redondant si Clippy le signale).
2. `commercial_documents.rs:654` : retirer `mut` à `rows_query` (ou corriger l'usage) ; `:381` : déterminer si `notes` doit alimenter le DTO de détail (bug fonctionnel potentiel : notes de commande absentes du document commercial) ou être supprimé.
3. `cargo fmt --all` (8 diffs dans `commercial_documents.rs`).
4. Relancer la CI complète ; ne merger la PR #14 qu'après retour au vert. Ajouter la protection de branche `main` (CI obligatoire) pour éviter qu'un merge casse la compilation.

### P1 — Fiabiliser (1–2 jours)

5. Granulariser les tests géants (`scenarios.rs`, `lot9_parity.rs`) ou au minimum nommer les étapes pour localiser les échecs ; viser un test = un comportement.
6. Mettre à jour `README.md` + `ARCHITECTURE_V3.md` (architecture Rust-only réelle, état CI honnête).
7. Régénérer/compléter `openapi.yaml` (148 chemins) ou le déprécier au profit des contrats TS.
8. Ajouter un scan de secrets (`gitleaks`) en CI ; monter `actions/checkout@v4` → version Node 24 native.

### P2 — Hygiène (quelques heures)

9. Supprimer les doublons (`product_model.json` ≡ `brassivoire_catalog.json`), déplacer les `.md`/catalogues de travail racine vers `docs/`/`catalog/`, retirer `@google/genai`/`dotenv`/`react-is` et réécrire `.env.example` (variables réelles : `PORT`, `DEPOTPRO_HOST`, `DEPOTPRO_DB_PATH`, `DEPOTPRO_BACKUP_DIR`, `DEPOTPRO_SESSION_*`).
10. Aligner `package.json` (nom `depotpro`, version `3.0.0`).
11. Documenter le mapping migrations fichier↔version (V11 = fichier `0007_packaging_components.sql`) ; compléter ou purger les `expected_schema_v*.json` intermédiaires.

### P3 — Stratégique (décision produit, pas un correctif)

12. **Hébergement** : trancher entre local-first assumé (recommandé), VPS+Axum derrière Vercel en frontal, ou chantier Postgres/Supabase multi-dépôts. Ne pas déployer le frontend seul sur Vercel.
13. **Sessions persistées** (en DB) si le passage multi-instance/multi-poste devient un objectif.
14. Signer les builds Tauri (macOS notarisation, installateur Windows) — déjà identifié dans `docs/INSTALLATION_*.md`, toujours en attente sur postes cibles.

---

## 10. Verdict

DEPOTPRO V3 est un produit **réel, structuré et métier-complet** (80k lignes, règles financières exactes, sécurité pensée pour le mono-poste), dont le frontend est en parfait état vérifiable. Sa seule urgence est un **incident de compilation d'une ligne** introduit le 22 novembre et resté sans correction deux semaines, qui rend toute la chaîne Rust/Tauri/E2E rouge. Corrigé, le dépôt retrouve une CI à 11 jobs verte. Supabase et Vercel sont connectés à l'environnement de travail mais **étrangers à ce dépôt** : aucun code, aucun déploiement — et l'architecture local-first actuelle n'a pas vocation à y être portée sans décision produit explicite.

---

## Annexe — Inventaire rapide

- **Pages** : Backups, Cash, Clients, CommercialDocuments, Consignments, Dashboard, Debts, Expenses, Inventory, Login, Orders, Products, Purchases, Reports, Sales, SalesHistory, Settings, Stock, Suppliers (19).
- **API** : 148 chemins `/api/*` (Axum), ~105 références `/api` côté client HTTP, 145 commandes Tauri.
- **Données** : SQLite WAL, schéma V23, 23 migrations, backups `VACUUM INTO` + `.dpbkp` AES-256-GCM.
- **CI** : `.github/workflows/ci.yml`, 11 jobs, Node 22, Rust stable.
- **Scripts** : `dev.mjs` (Axum+Vite), `migrate_v2_to_v3.py`, `seed_catalog*.py`, `seed_stock_workflow.py`.
