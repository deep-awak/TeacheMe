import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Home, Plus, ShieldCheck, UserX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { AccountStatus, PublicUser } from '../../shared/schemas';

export function AdminView() {
  const { http, classes, refreshClasses, notify } = useApp();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [newClassName, setNewClassName] = useState('');
  const [newClassLevel, setNewClassLevel] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await http.listAdminUsers();
      setUsers(res.users);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, notify]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleStatusChange = async (userId: string, statut: AccountStatus) => {
    try {
      await http.setUserStatus(userId, statut);
      notify(`Statut mis à jour : ${statut.replace('_', ' ')}`, 'success');
      await loadUsers();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Action refusée.', 'error');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await http.createClass(newClassName, newClassLevel);
      setNewClassName('');
      setNewClassLevel('');
      await refreshClasses();
      notify('Nouvelle classe créée.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création impossible.', 'error');
    }
  };

  // Group accounts by shared household email (RG-02)
  const households = useMemo(() => {
    const map = new Map<string, PublicUser[]>();
    for (const u of users) {
      if (u.role === 'SUPERADMIN') continue;
      const list = map.get(u.emailFoyer) ?? [];
      list.push(u);
      map.set(u.emailFoyer, list);
    }
    return Array.from(map.entries());
  }, [users]);

  const pendingUsers = users.filter((u) => u.statut === 'EN_ATTENTE');

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-[#1E2430]">Administration ONG</h2>
        <p className="text-sm text-[#525C6E]">
          Validation des comptes bénéficiaires, suivi des foyers partagés et gestion des classes.
        </p>
      </div>

      {/* Pending Validation Queue (RG-03) */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#D98218]" />
            <h3 className="font-display font-semibold text-base text-[#1E2430]">
              Demandes en attente de validation ({pendingUsers.length})
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-[#525C6E]">Chargement...</div>
        ) : pendingUsers.length === 0 ? (
          <div className="p-6 text-sm text-[#525C6E]">
            Aucun compte bénéficiaire en attente pour le moment.
          </div>
        ) : (
          pendingUsers.map((u) => (
            <div
              key={u.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#1E2430]">
                  {u.nomComplet} · <span className="font-mono text-xs">{u.identifiant}</span>
                </p>
                <p className="text-xs text-[#525C6E]">
                  Foyer : {u.emailFoyer} · Classe : {u.classeNom ?? 'Non renseignée'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleStatusChange(u.id, 'VALIDE')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E7F5C] hover:bg-[#166247] text-white text-xs font-medium whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Valider le compte</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusChange(u.id, 'SUSPENDU')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E7E3DD] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-xs font-medium text-[#525C6E] whitespace-nowrap"
                >
                  <UserX className="h-3.5 w-3.5" />
                  <span>Refuser</span>
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Household Grouping View (RG-02) */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex items-center gap-2">
          <Home className="h-4 w-4 text-[#2B5B84]" />
          <h3 className="font-display font-semibold text-base text-[#1E2430]">
            Foyers & Comptes étudiants rattachés ({households.length})
          </h3>
        </div>
        {households.map(([emailFoyer, members]) => (
          <div key={emailFoyer} className="p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <strong className="font-mono text-[#1E2430]">{emailFoyer}</strong>
              <span className="text-[#525C6E] tabular-nums">{members.length} compte(s) individuel(s)</span>
            </div>
            <div className="divide-y divide-[#E7E3DD] border border-[#E7E3DD] rounded-xl bg-[#FAF9F7]">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#1E2430]">{m.nomComplet}</span>
                    <span className="text-[#525C6E]">
                      {' '}
                      · <code className="font-mono">{m.identifiant}</code> · {m.classeNom ?? '—'} ·{' '}
                      {m.role === 'ETUDIANT_BENEFICIAIRE' ? 'Bénéficiaire' : 'Externe'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-medium ${
                        m.statut === 'VALIDE'
                          ? 'text-[#1E7F5C]'
                          : m.statut === 'EN_ATTENTE'
                            ? 'text-[#D98218]'
                            : 'text-[#B91C1C]'
                      }`}
                    >
                      {m.statut.replace('_', ' ')}
                    </span>
                    {m.statut === 'VALIDE' ? (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(m.id, 'SUSPENDU')}
                        className="text-[#525C6E] hover:text-[#B91C1C] underline"
                      >
                        Suspendre
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(m.id, 'VALIDE')}
                        className="text-[#1E7F5C] hover:underline font-medium"
                      >
                        Activer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Class Management */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
        <h3 className="font-display font-semibold text-base text-[#1E2430]">
          Classes scolaires configurées ({classes.length})
        </h3>
        <div className="flex flex-wrap gap-3 text-xs text-[#525C6E]">
          {classes.map((c) => (
            <div key={c.id} className="px-3.5 py-2 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7]">
              <strong className="text-[#1E2430]">{c.nom}</strong> · {c.niveau}
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateClass} className="pt-3 border-t border-[#E7E3DD] flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder="Nom de classe (ex: Seconde A)"
            className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={newClassLevel}
            onChange={(e) => setNewClassLevel(e.target.value)}
            placeholder="Niveau (ex: Lycée)"
            className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter la classe</span>
          </button>
        </form>
      </section>
    </div>
  );
}
