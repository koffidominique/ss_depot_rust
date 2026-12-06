import { Controller, type UseFormReturn } from 'react-hook-form';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronDown } from 'lucide-react';
import { ModalDialog } from '../../../components/dialogs/ModalDialog.tsx';
import { MoneyInput } from '../../../components/common/MoneyInput.tsx';
import type { CreateClientValues } from '../utils/clientSchemas.ts';

/* ============================================================================
 * Nouveau client — conception progressive
 * ----------------------------------------------------------------------------
 * Deux champs obligatoires visibles (nom, téléphone). Les informations
 * complémentaires et la politique de crédit sont repliées mais intégralement
 * conservées : les contrôles métier restent inchangés.
 * ============================================================================ */

export function ClientCreateModal({
  open,
  onOpenChange,
  form,
  error,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<CreateClientValues>;
  error: string | null;
  isPending: boolean;
  onSubmit: (values: CreateClientValues) => void;
}) {
  const watchPolicy = form.watch('credit_policy');

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Nouveau client"
      subtitle="Le nom et le téléphone suffisent. Vous pourrez compléter plus tard."
      tipsTopicId="clients"
      tipsLabel="Règles crédit"
      maxWidthClass="max-w-lg"
      scrollable
      error={error}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-3">
        <div>
          <label htmlFor="client-name" className="block text-xs font-medium">
            Nom ou raison sociale *
          </label>
          <input
            id="client-name"
            type="text"
            autoComplete="off"
            {...form.register('name')}
            placeholder="Ex : Maquis Le Palmier"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          {form.formState.errors.name && (
            <p className="mt-1 text-xs text-[#DC4545]">{form.formState.errors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="client-phone" className="block text-xs font-medium">
            Téléphone
          </label>
          <input
            id="client-phone"
            type="tel"
            autoComplete="off"
            {...form.register('phone')}
            placeholder="Ex : 07 00 00 00 00"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <details className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-xs font-semibold">
            Informations complémentaires
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </summary>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-3.5 py-3 dark:border-slate-800">
            <div>
              <label htmlFor="client-type" className="block text-xs font-medium">
                Type
              </label>
              <select
                id="client-type"
                {...form.register('client_type')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="particulier">Particulier</option>
                <option value="professionnel">Professionnel (maquis / bar / hôtel)</option>
              </select>
            </div>
            <div>
              <label htmlFor="client-city" className="block text-xs font-medium">
                Ville
              </label>
              <input
                id="client-city"
                type="text"
                {...form.register('city')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="col-span-2">
              <label htmlFor="client-address" className="block text-xs font-medium">
                Adresse
              </label>
              <input
                id="client-address"
                type="text"
                {...form.register('address')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label htmlFor="client-email" className="block text-xs font-medium">
                E-mail
              </label>
              <input
                id="client-email"
                type="email"
                {...form.register('email')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              {form.formState.errors.email && (
                <p className="mt-1 text-xs text-[#DC4545]">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="client-contact" className="block text-xs font-medium">
                Interlocuteur
              </label>
              <input
                id="client-contact"
                type="text"
                {...form.register('contact_person')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
        </details>

        <details className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111A2E]">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-xs font-semibold">
            Crédit et échéances
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </summary>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-3.5 py-3 dark:border-slate-800">
            <div className="col-span-2">
              <label htmlFor="client-credit-policy" className="block text-xs font-medium">
                Politique de crédit
              </label>
              <select
                id="client-credit-policy"
                {...form.register('credit_policy')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="forbidden">Comptant uniquement</option>
                <option value="limited">Plafond limité</option>
                <option value="unlimited">Crédit illimité autorisé</option>
              </select>
            </div>
            {watchPolicy === 'limited' && (
              <div>
                <Controller
                  name="credit_limit"
                  control={form.control}
                  render={({ field }) => (
                    <MoneyInput
                      label="Plafond autorisé"
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {form.formState.errors.credit_limit && (
                  <p className="mt-1 text-xs text-[#DC4545]">
                    {form.formState.errors.credit_limit.message}
                  </p>
                )}
              </div>
            )}
            {watchPolicy !== 'forbidden' && (
              <div>
                <label htmlFor="client-terms" className="block text-xs font-medium">
                  Échéance (jours)
                </label>
                <input
                  id="client-terms"
                  type="number"
                  min={0}
                  {...form.register('payment_terms_days', { valueAsNumber: true })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            )}
          </div>
        </details>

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
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
          >
            Créer le client
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
