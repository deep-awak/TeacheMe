import type { DecryptedBulletin } from '@teachme/shared';

export function DecryptedBulletinPanel({
  bulletin, onClose,
}: {
  bulletin: DecryptedBulletin;
  onClose: () => void;
}) {
  return (
    <section className="bg-white rounded-2xl border border-[#C43914] p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C43914]">Contenu déchiffré (AES-256-GCM) · Accès journalisé</p>
          <h3 className="font-display font-bold text-xl text-[#1E2430]">{bulletin.etudiantNom} — {bulletin.periode}</h3>
          <p className="text-xs text-[#525C6E]">{bulletin.etablissement} · Classe : {bulletin.classeNom}</p>
        </div>
        <button type="button" onClick={onClose} className="text-xs font-medium text-[#525C6E] hover:text-[#1E2430]">Refermer</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-[#E7E3DD] py-4">
        <div><span className="block text-xs text-[#525C6E]">Moyenne générale</span><strong className="font-display text-2xl text-[#1E2430] tabular-nums">{bulletin.moyenneGenerale.toFixed(2)} / 20</strong></div>
        <div><span className="block text-xs text-[#525C6E]">Redoublement</span><strong className="text-sm text-[#1E2430]">{bulletin.redoublement ? 'Oui' : 'Non'}</strong></div>
        <div><span className="block text-xs text-[#525C6E]">Empreinte chiffrée</span><code className="text-xs font-mono text-[#525C6E]">{bulletin.fingerprint}</code></div>
      </div>
      <div><p className="text-xs font-medium text-[#525C6E] mb-1">Détail des notes</p><pre className="whitespace-pre-wrap font-sans text-sm text-[#1E2430] bg-[#FAF9F7] rounded-xl border border-[#E7E3DD] p-4">{bulletin.matieresNotes}</pre></div>
      {bulletin.appreciation && <p className="text-sm text-[#525C6E]"><strong className="text-[#1E2430]">Appréciation :</strong> {bulletin.appreciation}</p>}
    </section>
  );
}
