import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import type { BulletinAuditEntry, BulletinSummary, DecryptedBulletin } from '@teachme/shared';
import { BulletinDepositForm } from '@/features/bulletins/BulletinDepositForm';
import { BulletinRecordsPanel } from '@/features/bulletins/BulletinRecordsPanel';
import { DecryptedBulletinPanel } from '@/features/bulletins/DecryptedBulletinPanel';

export function BulletinsView() {
  const { http, user, notify } = useApp();
  const [summaries, setSummaries] = useState<BulletinSummary[]>([]);
  const [audits, setAudits] = useState<BulletinAuditEntry[]>([]);
  const [decrypted, setDecrypted] = useState<DecryptedBulletin | null>(null);
  const [loading, setLoading] = useState(true);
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
      const result = await http.listBulletins();
      setSummaries(result.bulletins);
      if (isSuperadmin) setAudits((await http.listBulletinAudits()).audits);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, isSuperadmin, notify]);
  useEffect(() => { void loadData(); }, [loadData]);

  const handleDeposit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('periode', periode);
      formData.append('etablissement', etablissement);
      formData.append('moyenneGenerale', moyenneGenerale);
      formData.append('redoublement', String(redoublement));
      formData.append('matieresNotes', matieresNotes);
      formData.append('appreciation', appreciation);
      formData.append('consentementChiffrement', String(consent));
      formData.append('consentementProfil', String(profileSummaryConsent));
      await http.depositBulletin(formData);
      setPeriode(''); setEtablissement(''); setMatieresNotes(''); setAppreciation('');
      setConsent(false); setProfileSummaryConsent(false);
      notify('Bulletin chiffré (AES-256-GCM) et transmis au coffre-fort ONG.', 'success');
      await loadData();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Dépôt impossible.', 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDecrypt = async (bulletinId: string) => {
    try {
      setDecrypted((await http.decryptBulletin(bulletinId)).bulletin);
      notify('Bulletin déchiffré. Accès enregistré dans le journal d’audit.', 'info');
      await loadData();
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Déchiffrement refusé.', 'error');
    }
  };

  if (!user) return null;
  return (
    <div className="space-y-8">
      <header>
        <h2 className="font-display font-bold text-2xl text-[#1E2430]">Bulletins scolaires chiffrés (AES-256-GCM)</h2>
        <p className="text-sm text-[#525C6E]">{isSuperadmin
          ? 'Consultation confidentielle réservée à la responsable de l’ONG. Chaque déchiffrement est journalisé.'
          : 'Le bulletin complet reste chiffré et réservé à la responsable de l’ONG. Avec votre accord, votre profil peut afficher uniquement vos propres moyennes et notes par matière.'}</p>
      </header>
      {user.role === 'ETUDIANT_BENEFICIAIRE' && (
        <BulletinDepositForm
          period={periode} school={etablissement} average={moyenneGenerale} repeating={redoublement}
          subjects={matieresNotes} appreciation={appreciation} consent={consent}
          profileConsent={profileSummaryConsent} submitting={submitting}
          onPeriodChange={setPeriode} onSchoolChange={setEtablissement} onAverageChange={setMoyenneGenerale}
          onRepeatingChange={setRedoublement} onSubjectsChange={setMatieresNotes}
          onAppreciationChange={setAppreciation} onConsentChange={setConsent}
          onProfileConsentChange={setProfileSummaryConsent} onSubmit={(event) => void handleDeposit(event)}
        />
      )}
      {isSuperadmin && decrypted && <DecryptedBulletinPanel bulletin={decrypted} onClose={() => setDecrypted(null)} />}
      <BulletinRecordsPanel summaries={summaries} audits={audits} loading={loading} isSuperadmin={isSuperadmin} onDecrypt={(id) => void handleDecrypt(id)} />
    </div>
  );
}
