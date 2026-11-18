import { Eye, FileCheck, Lock, ShieldAlert } from 'lucide-react';
import type { BulletinAuditEntry, BulletinSummary } from '@teachme/shared';

export function BulletinRecordsPanel({
  summaries, audits, loading, isSuperadmin, onDecrypt,
}: {
  summaries: BulletinSummary[];
  audits: BulletinAuditEntry[];
  loading: boolean;
  isSuperadmin: boolean;
  onDecrypt: (bulletinId: string) => void;
}) {
  return (
    <>
      <section className="bg-white rounded-2xl border border-[#E7E3DD] divide-y divide-[#E7E3DD]">
        <div className="px-6 py-4 flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-[#1E2430]">{isSuperadmin ? 'Bulletins reçus (chiffrés en base)' : 'Historique de vos dépôts'}</h3>
          <span className="text-xs text-[#525C6E] tabular-nums">{summaries.length} dossier(s)</span>
        </div>
        {loading ? <div className="p-6 text-sm text-[#525C6E]">Chargement...</div>
          : summaries.length === 0 ? <div className="p-8 text-center space-y-1.5"><FileCheck className="h-7 w-7 text-[#788296] mx-auto" /><p className="text-sm font-medium text-[#1E2430]">Aucun bulletin déposé</p></div>
            : summaries.map((bulletin) => (
              <div key={bulletin.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[#525C6E]">{bulletin.etudiantNom} ({bulletin.etudiantIdentifiant}) · {bulletin.classeNom}</p>
                  <p className="font-display font-semibold text-sm text-[#1E2430]">{bulletin.periode}</p>
                  <p className="text-xs text-[#788296] font-mono tabular-nums">Empreinte AES-256-GCM : {bulletin.fingerprint} · Déposé le {new Date(bulletin.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
                {isSuperadmin ? (
                  <button type="button" onClick={() => onDecrypt(bulletin.id)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-xs font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"><Eye className="h-3.5 w-3.5" /><span>Déchiffrer (Superadmin)</span></button>
                ) : <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C43914] shrink-0"><Lock className="h-3.5 w-3.5" /><span>Chiffré · Lecture réservée ONG</span></span>}
              </div>
            ))}
      </section>
      {isSuperadmin && (
        <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1E2430]"><ShieldAlert className="h-4 w-4 text-[#C43914]" /><span>Journal d’audit des consultations de bulletins</span></div>
          {audits.length === 0 ? <p className="text-xs text-[#525C6E]">Aucune consultation enregistrée durant cette session.</p> : (
            <ul className="divide-y divide-[#E7E3DD] text-xs">
              {audits.map((audit) => (
                <li key={audit.id} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#1E2430]">Consultation par <strong className="font-mono">{audit.superadminIdentifiant}</strong> · {audit.etudiantNom} ({audit.periode})</span>
                  <span className="font-mono tabular-nums text-[#525C6E]">{new Date(audit.accessedAt).toLocaleString('fr-FR')}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
