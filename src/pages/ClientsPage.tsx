import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { SearchInput } from '../components/forms/SearchInput.tsx';
import { ErrorState, LoadingState } from '../components/common/States.tsx';
import { InlineAlert } from '../components/common/InlineAlert.tsx';
import type { Client } from '../types/erp.ts';
import {
  createClientSchema,
  editClientSchema,
  type CreateClientValues,
  type EditClientValues,
} from '../features/clients/utils/clientSchemas.ts';
import {
  useClientsMutations,
  useClientsQueries,
} from '../features/clients/hooks/useClientsData.ts';
import { ClientsTable } from '../features/clients/components/ClientsTable.tsx';
import { ClientCreateModal } from '../features/clients/components/ClientCreateModal.tsx';
import { ClientEditModal } from '../features/clients/components/ClientEditModal.tsx';
import { ClientCreditModal } from '../features/clients/components/ClientCreditModal.tsx';

/* ============================================================================
 * Clients — la liste renvoie vers la fiche client unique (/clients/:id)
 * ----------------------------------------------------------------------------
 * Le détail ne s'ouvre plus dans une modale : une seule fiche, un seul onglet
 * à mémoriser. Création et édition restent des formulaires rapides.
 * ============================================================================ */

export function ClientsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Client | null>(null);
  const [creditTarget, setCreditTarget] = useState<Client | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const createForm = useForm<CreateClientValues>({
    resolver: zodResolver(createClientSchema),
    defaultValues: {
      name: '',
      client_type: 'particulier',
      phone: '',
      address: '',
      city: 'Abidjan',
      email: '',
      contact_person: '',
      credit_policy: 'forbidden',
      credit_limit: 0,
      payment_terms_days: 15,
    },
  });

  const editForm = useForm<EditClientValues>({
    resolver: zodResolver(editClientSchema),
    defaultValues: {
      name: '',
      client_type: 'particulier',
      phone: '',
      address: '',
      city: '',
      email: '',
      contact_person: '',
      is_active: true,
    },
  });

  const { clientsQuery } = useClientsQueries(search, false);

  const { createMutation, updateClientMutation, updateCreditMutation } = useClientsMutations({
    onCreated: () => {
      setCreateOpen(false);
      createForm.reset();
      setErrorMsg(null);
    },
    onUpdated: () => {
      setEditTarget(null);
      setErrorMsg(null);
    },
    onUpdatedCredit: () => {
      setCreditTarget(null);
      setErrorMsg(null);
    },
    onError: setErrorMsg,
  });

  const openEditModal = (client: Client) => {
    setEditTarget(client);
    editForm.reset({
      name: client.name,
      client_type: client.client_type,
      phone: client.phone || '',
      address: client.address || '',
      city: client.city || '',
      email: client.email || '',
      contact_person: client.contact_person || '',
      is_active: client.is_active === 1,
    });
    setErrorMsg(null);
  };

  const { data, isLoading, error, refetch } = clientsQuery;
  const clients = data ?? [];
  const totalDebt = clients.reduce((sum, client) => sum + client.unpaid_balance, 0);
  const clientsWithDebt = clients.filter((client) => client.unpaid_balance > 0).length;
  const clientsWithCrates = clients.filter((client) => client.returnable_pieces_due > 0).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <div className="text-[11px] font-medium text-[#667085] dark:text-slate-400">Clients suivis</div>
          <div className="font-mono-num mt-1 text-lg font-bold text-[#182230] dark:text-slate-100">
            {clients.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <div className="text-[11px] font-medium text-[#667085] dark:text-slate-400">Dette client totale</div>
          <div className="font-mono-num mt-1 text-lg font-bold text-[#D9901A] dark:text-amber-400">
            {new Intl.NumberFormat('fr-FR').format(totalDebt)} FCFA
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <div className="text-[11px] font-medium text-[#667085] dark:text-slate-400">Clients débiteurs</div>
          <div className="font-mono-num mt-1 text-lg font-bold text-[#182230] dark:text-slate-100">
            {clientsWithDebt}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E]">
          <div className="text-[11px] font-medium text-[#667085] dark:text-slate-400">Casiers à récupérer</div>
          <div className="font-mono-num mt-1 text-lg font-bold text-[#2563EB] dark:text-[#60A5FA]">
            {clientsWithCrates} client(s)
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Rechercher un client par nom ou téléphone…"
          className="w-full sm:w-80"
          clearable
        />
        <button
          type="button"
          onClick={() => {
            createForm.reset({
              name: '',
              client_type: 'particulier',
              phone: '',
              address: '',
              city: 'Abidjan',
              email: '',
              contact_person: '',
              credit_policy: 'forbidden',
              credit_limit: 0,
              payment_terms_days: 15,
            });
            setErrorMsg(null);
            setCreateOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nouveau client
        </button>
      </div>

      {errorMsg && !createOpen && !editTarget && !creditTarget && (
        <InlineAlert message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {isLoading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Erreur chargement clients.'}
          onRetry={() => refetch()}
        />
      ) : (
        <ClientsTable
          clients={data}
          onEdit={openEditModal}
          onDetail={(client) => navigate(`/clients/${client.id}`)}
          onEditCredit={(client) => {
            setCreditTarget(client);
            setErrorMsg(null);
          }}
        />
      )}

      <ClientCreateModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        form={createForm}
        error={errorMsg}
        isPending={createMutation.isPending}
        onSubmit={(values) => createMutation.mutate(values)}
      />

      <ClientEditModal
        target={editTarget}
        onClose={() => setEditTarget(null)}
        form={editForm}
        error={errorMsg}
        isPending={updateClientMutation.isPending}
        onSubmit={(values) => {
          if (!editTarget) return;
          updateClientMutation.mutate({ id: editTarget.id, values });
        }}
      />

      <ClientCreditModal
        target={creditTarget}
        onClose={() => setCreditTarget(null)}
        error={errorMsg}
        isPending={updateCreditMutation.isPending}
        onSubmit={(values) => updateCreditMutation.mutate(values)}
      />
    </div>
  );
}
