import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';

export function ProfileView() {
  const { http, user, classes, setUser, notify } = useApp();
  const [nomComplet, setNomComplet] = useState(user?.nomComplet ?? '');
  const [classeId, setClasseId] = useState(user?.classeId ?? classes[0]?.id ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await http.updateProfile({
        nomComplet,
        classeId: classeId || classes[0]?.id || '',
        bio,
      });
      setUser(res.user);
      notify('Profil mis à jour.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-[#1E2430]">Mon profil</h2>
        <p className="text-sm text-[#525C6E]">
          Vos informations personnelles et votre rattachement de classe.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#E7E3DD] text-xs">
          <div>
            <span className="block text-[#525C6E]">Identifiant personnel unique</span>
            <strong className="font-mono text-sm text-[#1E2430]">{user.identifiant}</strong>
          </div>
          <div>
            <span className="block text-[#525C6E]">Email du foyer</span>
            <strong className="text-sm text-[#1E2430]">{user.emailFoyer}</strong>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#1E2430] mb-1.5">Nom complet</label>
          <input
            type="text"
            required
            value={nomComplet}
            onChange={(e) => setNomComplet(e.target.value)}
            className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm"
          />
        </div>

        {user.role !== 'SUPERADMIN' && (
          <div>
            <label className="block text-sm font-medium text-[#1E2430] mb-1.5">Classe actuelle</label>
            <select
              value={classeId}
              onChange={(e) => setClasseId(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom} ({c.niveau})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-[#1E2430] mb-1.5">
            Présentation & matières fortes
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Ex: J’aime aider en géométrie et je cherche un binôme pour l’anglais..."
            className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
