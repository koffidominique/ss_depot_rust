import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle } from 'lucide-react';
import { cn } from '../../utils/format.ts';

/* ============================================================================
 * Confirmation homogène — remplace window.confirm
 * ----------------------------------------------------------------------------
 * Une seule forme de confirmation dans toute l'application : titre, message,
 * conséquence explicite, bouton d'action nommé (jamais « OK »).
 * ============================================================================ */

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'default';
  isLoading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Annuler',
  tone = 'default',
  isLoading = false,
  error,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const confirmStyles =
    tone === 'danger'
      ? 'bg-[#DC4545] hover:bg-rose-700'
      : tone === 'warning'
        ? 'bg-[#D9901A] hover:bg-amber-600'
        : 'bg-[#2563EB] hover:bg-blue-700';

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-slate-200 bg-white p-5 shadow-xl focus:outline-none dark:border-slate-800 dark:bg-[#111A2E]">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                tone === 'danger'
                  ? 'bg-rose-50 text-[#DC4545] dark:bg-rose-950/40'
                  : tone === 'warning'
                    ? 'bg-amber-50 text-[#D9901A] dark:bg-amber-950/40'
                    : 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/40'
              )}
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <Dialog.Title className="font-display text-sm font-semibold text-[#182230] dark:text-slate-100">
                {title}
              </Dialog.Title>
              <Dialog.Description asChild>
                <div className="mt-1.5 text-xs leading-relaxed text-[#667085] dark:text-slate-400">
                  {message}
                </div>
              </Dialog.Description>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-[#DC4545] dark:bg-rose-950/30">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-[#344054] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onConfirm}
              className={cn(
                'rounded-lg px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50',
                confirmStyles
              )}
            >
              {isLoading ? 'En cours…' : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
