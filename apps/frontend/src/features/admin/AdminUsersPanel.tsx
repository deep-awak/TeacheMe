import { Check, Search, ShieldCheck, UserX } from 'lucide-react';
import { ProfileAvatar } from '@/components/ui/ProfileAvatar';
import type { AccountStatus, PublicUser } from '@teachme/shared';

type Props = {
  pendingUsers: PublicUser[];
  studentUsers: PublicUser[];
  visibleUsers: PublicUser[];
  matchingUsersCount: number;
  loading: boolean;
  search: string;
  hasMoreUsers: boolean;
  hasMorePendingUsers: boolean;
  onSearch: (value: string) => void;
  onStatusChange: (userId: string, status: AccountStatus) => void;
  onShowMore: () => void;
  onShowMorePending: () => void;
};

export function AdminUsersPanel({
  pendingUsers, studentUsers, visibleUsers, matchingUsersCount, loading,
  search, hasMoreUsers, hasMorePendingUsers, onSearch, onStatusChange, onShowMore, onShowMorePending,
}: Props) {
  return (
    <>
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#C43914]" /><h3 className="font-display font-semibold text-base text-[#1E2430]">Comptes vérifiés en attente d’activation ({pendingUsers.length})</h3></div>
        </div>
        {loading ? <div className="p-6 text-sm text-[#525C6E]">Chargement...</div>
          : pendingUsers.length === 0 ? <div className="p-6 text-sm text-[#525C6E]">Aucun compte vérifié en attente d’activation pour le moment.</div>
            : pendingUsers.map((user) => (
              <div key={user.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#1E2430]">{user.nomComplet} · <span className="font-mono text-xs">{user.identifiant}</span></p>
                  <p className="text-xs text-[#525C6E]">Email : {user.emailFoyer} · Classe : {user.classeNom ?? 'Non renseignée'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => onStatusChange(user.id, 'VALIDE')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-xs font-medium whitespace-nowrap"><Check className="h-3.5 w-3.5" /><span>Valider le compte</span></button>
                  <button type="button" onClick={() => onStatusChange(user.id, 'SUSPENDU')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E7E3DD] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-xs font-medium text-[#525C6E] whitespace-nowrap"><UserX className="h-3.5 w-3.5" /><span>Refuser</span></button>
                </div>
              </div>
            ))}
        {hasMorePendingUsers && (
          <div className="p-4 text-center">
            <button type="button" onClick={onShowMorePending} className="rounded-full border border-[#E7E3DD] px-4 py-2 text-sm font-medium text-[#525C6E] hover:border-[#C43914] hover:text-[#A82E0E]">Charger plus de comptes en attente</button>
          </div>
        )}
      </section>
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display font-semibold text-base text-[#1E2430]">Comptes étudiants ({studentUsers.length})</h3>
          <label className="relative block sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" />
            <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Rechercher un compte…" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] py-2 pl-9 pr-3 text-sm" />
          </label>
        </div>
        {visibleUsers.map((user) => (
          <div key={user.id} className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <ProfileAvatar avatarId={user.avatarId} name={user.nomComplet} />
                <div>
                  <span className="font-semibold text-[#1E2430]">{user.nomComplet}</span>
                  <span className="text-[#525C6E]"> · <code className="font-mono">{user.identifiant}</code> · {user.classeNom ?? '—'} · {user.role === 'ETUDIANT_BENEFICIAIRE' ? 'Bénéficiaire' : 'Externe'}</span>
                  <p className="mt-1 text-[#525C6E]">{user.emailFoyer} · {user.emailVerified ? 'Email vérifié' : user.emailVerificationRequired === false ? 'Email non vérifié (non requis)' : 'Email à vérifier'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`font-medium ${user.statut === 'VALIDE' || user.statut === 'EN_ATTENTE' ? 'text-[#C43914]' : 'text-[#B91C1C]'}`}>{user.statut.replace('_', ' ')}</span>
                {user.statut === 'VALIDE'
                  ? <button type="button" onClick={() => onStatusChange(user.id, 'SUSPENDU')} className="text-[#525C6E] hover:text-[#B91C1C] underline">Suspendre</button>
                  : <button type="button" onClick={() => onStatusChange(user.id, 'VALIDE')} className="text-[#C43914] hover:underline font-medium">Activer</button>}
              </div>
            </div>
          </div>
        ))}
        {hasMoreUsers && matchingUsersCount > visibleUsers.length && (
          <div className="p-4 text-center">
            <button type="button" onClick={onShowMore} className="rounded-full border border-[#E7E3DD] px-4 py-2 text-sm font-medium text-[#525C6E] hover:border-[#C43914] hover:text-[#A82E0E]">Afficher 50 comptes supplémentaires ({matchingUsersCount - visibleUsers.length} restants)</button>
          </div>
        )}
      </section>
    </>
  );
}
