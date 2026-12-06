import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Menu } from 'lucide-react';
import { usePwaInstall } from '../pwa/pwaManager.ts';
import { apiClient } from '../services/api/createApiClient.ts';
import { useUiStore } from '../stores/uiStore.ts';
import { resolveTopicIdFromPath } from '../data/businessTips.ts';
import { resolvePageMeta } from './navigation.ts';
import { GlobalSearchModal } from '../components/common/GlobalSearchModal.tsx';
import { ConfirmDialog } from '../components/dialogs/ConfirmDialog.tsx';
import { HeaderActions } from './HeaderActions.tsx';

/* ============================================================================
 * En-tête applicatif principal (fil d'Ariane, raccourcis clavier & état global)
 * ============================================================================ */


export function Header({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const token = useUiStore((s) => s.token);
  const currentUser = useUiStore((s) => s.currentUser);
  const setCurrentUser = useUiStore((s) => s.setCurrentUser);
  const setToken = useUiStore((s) => s.setToken);
  const openTips = useUiStore((s) => s.openTips);
  const { canInstall, isOnline, promptInstall } = usePwaInstall();
  const [searchOpen, setSearchOpen] = useState(false);
  const [isShuttingDown, setIsShuttingDown] = useState(false);
  const [shutdownConfirmOpen, setShutdownConfirmOpen] = useState(false);
  const [shutdownForceOpen, setShutdownForceOpen] = useState(false);
  const [shutdownError, setShutdownError] = useState<string | null>(null);

  /* --- Synchronisation du profil utilisateur courant --- */
  useEffect(() => {
    if (!token || currentUser || typeof apiClient.getMe !== 'function') return;
    let cancelled = false;
    apiClient
      .getMe()
      .then((res) => {
        if (!cancelled && res?.user) setCurrentUser(res.user);
      })
      .catch(() => {
        // Ignoré en environnement mock ; les 401 sont gérés par le client API
      });
    return () => {
      cancelled = true;
    };
  }, [token, currentUser, setCurrentUser]);

  /* --- Raccourci clavier Ctrl+K / Cmd+K pour la recherche globale --- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const meta = resolvePageMeta(location.pathname);
  const title = meta.title;
  const sectionLabel = meta.section?.label ?? 'DEPOTPRO';
  const topicId = resolveTopicIdFromPath(location.pathname);

  const { data: cash } = useQuery({
    queryKey: ['cash'],
    queryFn: () => apiClient.getCashStatus(),
    refetchInterval: 30000,
  });

  const { data: dash } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () =>
      typeof apiClient.getDashboard === 'function'
        ? apiClient.getDashboard().catch(() => null)
        : Promise.resolve(null),
    refetchInterval: 60000,
  });

  const overdueReceivables = dash?.kpis?.overdueReceivablesCount ?? 0;
  const overdueSuppliers = dash?.kpis?.overdueSupplierDebtsCount ?? 0;
  const totalOverdue = overdueReceivables + overdueSuppliers;

  const handleLock = async () => {
    try {
      await apiClient.lock();
    } catch {
      setToken(null);
    }
    navigate('/login');
  };

  const handleShutdown = async () => {
    if (isShuttingDown) return;
    setIsShuttingDown(true);
    setShutdownError(null);

    try {
      await apiClient.createBackup();
    } catch (err) {
      // La sauvegarde a échoué : on demande une confirmation explicite avant de fermer.
      setIsShuttingDown(false);
      setShutdownError(
        `La sauvegarde automatique a échoué : ${
          err instanceof Error ? err.message : 'erreur inconnue'
        }. Fermer quand même l'application ?`
      );
      setShutdownForceOpen(true);
      return;
    }

    await performShutdown();
  };

  const performShutdown = async () => {
    try {
      setToken(null);
      await apiClient.shutdownApp();
    } catch (err) {
      console.error('Erreur lors de la fermeture de l\'application:', err);
      setIsShuttingDown(false);
    }
  };

  return (
    <header className="no-print flex h-16 items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] dp-surface px-3 sm:px-6 shrink-0">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Ouvrir le menu de navigation"
            className="md:hidden rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#667085] dark:text-slate-400">
            <span>{sectionLabel}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{title}</span>
          </div>
          <h1 className="font-display text-sm sm:text-base font-semibold text-[#182230] dark:text-slate-100 truncate">
            {title}
          </h1>
        </div>
      </div>

      <HeaderActions
        isOnline={isOnline}
        canInstall={canInstall}
        onPromptInstall={() => void promptInstall()}
        totalOverdue={totalOverdue}
        overdueReceivables={overdueReceivables}
        onOpenSearch={() => setSearchOpen(true)}
        cash={cash}
        onOpenTips={() => openTips(topicId)}
        theme={theme}
        onToggleTheme={toggleTheme}
        currentUser={currentUser}
        onLock={handleLock}
        onShutdown={handleShutdown}
        isShuttingDown={isShuttingDown}
      />

      <GlobalSearchModal open={searchOpen} onOpenChange={setSearchOpen} />

      <ConfirmDialog
        open={shutdownConfirmOpen}
        title="Fermer DEPOTPRO ?"
        message="Une sauvegarde de sécurité est créée automatiquement avant la fermeture. Vous pourrez rouvrir l'application à tout moment."
        confirmLabel="Fermer l'application"
        tone="warning"
        isLoading={isShuttingDown}
        error={shutdownError}
        onClose={() => setShutdownConfirmOpen(false)}
        onConfirm={() => {
          setShutdownConfirmOpen(false);
          void handleShutdown();
        }}
      />

      <ConfirmDialog
        open={shutdownForceOpen}
        title="Sauvegarde échouée"
        message={shutdownError ?? 'La sauvegarde automatique a échoué.'}
        confirmLabel="Fermer sans sauvegarde"
        tone="danger"
        isLoading={isShuttingDown}
        onClose={() => {
          setShutdownForceOpen(false);
          setShutdownError(null);
        }}
        onConfirm={() => {
          setShutdownForceOpen(false);
          setIsShuttingDown(true);
          void performShutdown();
        }}
      />
    </header>
  );
}
