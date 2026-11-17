import React, { useCallback, useEffect, useState } from 'react';
import { Eye, FileCheck, Lock, ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { BulletinAuditEntry, BulletinSummary, DecryptedBulletin } from '../../shared/schemas';

export function BulletinsView() {
  const { http, user, notify } = useApp();
  const [summaries, setSummaries] = useState<BulletinSummary[]>([]);
  const [audits, setAudits] = useState<BulletinAuditEntry[]>([]);
  const [decrypted, setDecrypted] = useState<DecryptedBulletin | null>(null);
  const [loading, setLoading] = useState(true);

  // Student deposit form
  const [periode, setPeriode] = useState('');
  const [etablissement, setEtablissement] = useState('');
  const [moyenneGenerale, setMoyenneGenerale] = useState('14.0');
  const [redoublement, setRedoublement] = useState(false);
  const [matieresNotes, setMatieresNotes] = useState('');
  const [appreciation, setAppreciation] = useState('');
  const [consent, setConsent] = useState(false);
  const [profileSummaryConsent, setProfileSummaryConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isSuperadmin = user?.role === 'SUPERADMIN';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const bRes = await http.listBulletins();
      setSummaries(bRes.bulletins);
      if (isSuperadmin) {
        const aRes = await http.listBulletinAudits();
        setAudits(aRes.audits);
      }
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, isSuperadmin, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('periode', periode);
      fd.append('etablissement', etablissement);
      fd.append('moyenneGenerale', moyenneGenerale);
      fd.append('redoublement', String(redoublement));
      fd.append('matieresNotes', matieresNotes);
      fd.append('appreciation', appreciation);
      fd.append('consentementChiffrement', String(consent));
      fd.append('consentementProfil', String(profileSummaryConsent));

      await http.depositBulletin(fd);
      setPeriode('');
      setEtablissement('');
      setMatieresNotes('');
      setAppreciation('');
      setConsent(false);
      setProfileSummaryConsent(false);
      notify('Bulletin chiffré (AES-256-GCM) et transmis au coffre-fort ONG.', 'success');
      await loadData();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Dépôt impossible.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecrypt = async (bulletinId: string) => {
    try {
      const res = await http.decryptBulletin(bulletinId);
      setDecrypted(res.bulletin);
      notify('Bulletin déchiffré. Accès enregistré dans le journal d’audit.', 'info');
      await loadData();
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Déchiffrement refusé.', 'error');
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl text-[#1E2430]">
          Bulletins scolaires chiffrés (AES-256-GCM)
        </h2>
        <p className="text-sm text-[#525C6E]">
          {isSuperadmin
            ? 'Consultation confidentielle réservée à la responsable de l’ONG. Chaque déchiffrement est journalisé.'
            : 'Le bulletin complet reste chiffré et réservé à la responsable de l’ONG. Avec votre accord, votre profil peut afficher uniquement vos propres moyennes et notes par matière.'}
        </p>
      </div>

      {/* Student Deposit Form */}
      {user.role === 'ETUDIANT_BENEFICIAIRE' && (
        <form
          onSubmit={handleDeposit}
          className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1E2430]">
            <Lock className="h-4 w-4 text-[#C43914]" />
            <span>Déposer un nouveau bulletin scolaire</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Période scolaire</label>
              <input
                type="text"
                required
                value={periode}
                onChange={(e) => setPeriode(e.target.value)}
                placeholder="Ex: Trimestre 2 — 2026"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Établissement</label>
              <input
                type="text"
                required
                value={etablissement}
                onChange={(e) => setEtablissement(e.target.value)}
                placeholder="Ex: Lycée d’Ambatolampy"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Moyenne générale (/20)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="20"
                required
                value={moyenneGenerale}
                onChange={(e) => setMoyenneGenerale(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525C6E] mb-1">
              Notes par matière
            </label>
            <textarea
              required
              rows={3}
              value={matieresNotes}
              onChange={(e) => setMatieresNotes(e.target.value)}
              placeholder="Mathématiques : 15/20&#10;Physique-Chimie : 14/20&#10;Français : 13.5/20"
              className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525C6E] mb-1">
              Appréciation générale (optionnel)
            </label>
            <input
              type="text"
              value={appreciation}
              onChange={(e) => setAppreciation(e.target.value)}
              placeholder="Ex: Bon trimestre, élève impliqué"
              className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs text-[#525C6E] cursor-pointer">
              <input
                type="checkbox"
                checked={redoublement}
                onChange={(e) => setRedoublement(e.target.checked)}
                className="accent-[#C43914]"
              />
              <span>Mentionner un redoublement sur cette période</span>
            </label>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#525C6E] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-[#C43914]"
            />
            <span>
              Je consens au chiffrement AES-256-GCM de ce bulletin et à sa consultation exclusive par la responsable de l’ONG pour le suivi pédagogique.
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-[#525C6E] cursor-pointer">
            <input
              type="checkbox"
              checked={profileSummaryConsent}
              onChange={(e) => setProfileSummaryConsent(e.target.checked)}
              className="mt-0.5 accent-[#C43914]"
            />
            <span>
              J’autorise l’affichage de ma moyenne générale et de mes notes par matière dans mon propre profil. Le bulletin complet et l’appréciation restent réservés à la responsable de l’ONG.
            </span>
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>{submitting ? 'Chiffrement en cours...' : 'Chiffrer et déposer'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Decrypted Bulletin Drawer (Superadmin Only) */}
      {isSuperadmin && decrypted && (
        <section className="bg-white rounded-2xl border border-[#C43914] p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#C43914]">
                Contenu déchiffré (AES-256-GCM) · Accès journalisé
              </p>
              <h3 className="font-display font-bold text-xl text-[#1E2430]">
                {decrypted.etudiantNom} — {decrypted.periode}
              </h3>
              <p className="text-xs text-[#525C6E]">
                {decrypted.etablissement} · Classe : {decrypted.classeNom}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDecrypted(null)}
              className="text-xs font-medium text-[#525C6E] hover:text-[#1E2430]"
            >
              Refermer
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-[#E7E3DD] py-4">
            <div>
              <span className="block text-xs text-[#525C6E]">Moyenne générale</span>
              <strong className="font-display text-2xl text-[#1E2430] tabular-nums">
                {decrypted.moyenneGenerale.toFixed(2)} / 20
              </strong>
            </div>
            <div>
              <span className="block text-xs text-[#525C6E]">Redoublement</span>
              <strong className="text-sm text-[#1E2430]">
                {decrypted.redoublement ? 'Oui' : 'Non'}
              </strong>
            </div>
            <div>
              <span className="block text-xs text-[#525C6E]">Empreinte chiffrée</span>
              <code className="text-xs font-mono text-[#525C6E]">{decrypted.fingerprint}</code>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#525C6E] mb-1">Détail des notes</p>
            <pre className="whitespace-pre-wrap font-sans text-sm text-[#1E2430] bg-[#FAF9F7] rounded-xl border border-[#E7E3DD] p-4">
              {decrypted.matieresNotes}
            </pre>
          </div>

          {decrypted.appreciation && (
            <p className="text-sm text-[#525C6E]">
              <strong className="text-[#1E2430]">Appréciation :</strong> {decrypted.appreciation}
            </p>
          )}
        </section>
      )}

      {/* List of Stored Encrypted Bulletins */}
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-[#1E2430]">
            {isSuperadmin ? 'Bulletins reçus (chiffrés en base)' : 'Historique de vos dépôts'}
          </h3>
          <span className="text-xs text-[#525C6E] tabular-nums">{summaries.length} dossier(s)</span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-[#525C6E]">Chargement...</div>
        ) : summaries.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <FileCheck className="h-7 w-7 text-[#788296] mx-auto" />
            <p className="text-sm font-medium text-[#1E2430]">Aucun bulletin déposé</p>
          </div>
        ) : (
          summaries.map((b) => (
            <div
              key={b.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs text-[#525C6E]">
                  {b.etudiantNom} ({b.etudiantIdentifiant}) · {b.classeNom}
                </p>
                <p className="font-display font-semibold text-sm text-[#1E2430]">{b.periode}</p>
                <p className="text-xs text-[#788296] font-mono tabular-nums">
                  Empreinte AES-256-GCM : {b.fingerprint} · Déposé le{' '}
                  {new Date(b.createdAt).toLocaleDateString('fr-FR')}
                </p>
              </div>

              {isSuperadmin ? (
                <button
                  type="button"
                  onClick={() => void handleDecrypt(b.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-xs font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Déchiffrer (Superadmin)</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C43914] shrink-0">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Chiffré · Lecture réservée ONG</span>
                </span>
              )}
            </div>
          ))
        )}
      </section>

      {/* Audit Log (Superadmin Only) */}
      {isSuperadmin && (
        <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2430]">
            <ShieldAlert className="h-4 w-4 text-[#C43914]" />
            <span>Journal d’audit des consultations de bulletins</span>
          </div>
          {audits.length === 0 ? (
            <p className="text-xs text-[#525C6E]">
              Aucune consultation enregistrée durant cette session.
            </p>
          ) : (
            <ul className="divide-y divide-[#E7E3DD] text-xs">
              {audits.map((a) => (
                <li key={a.id} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#1E2430]">
                    Consultation par <strong className="font-mono">{a.superadminIdentifiant}</strong> ·{' '}
                    {a.etudiantNom} ({a.periode})
                  </span>
                  <span className="font-mono tabular-nums text-[#525C6E]">
                    {new Date(a.accessedAt).toLocaleString('fr-FR')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
