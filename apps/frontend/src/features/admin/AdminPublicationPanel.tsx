import type { FormEvent } from 'react';
import { BookOpen, CalendarDays, CircleHelp, LoaderCircle, Megaphone, Plus, Trophy } from 'lucide-react';
import type { AdminPublicationType, GlobalPublication, SchoolClass } from '@teachme/shared';
import { publicationImageOptions } from '@/features/community/PublicationMedia';

type Props = {
  type: AdminPublicationType;
  classeId: string;
  classes: SchoolClass[];
  title: string;
  content: string;
  imageKey: string;
  videoId: string;
  quizOptions: string[];
  correctIndex: number;
  eventStartsAt: string;
  eventFormat: 'EN_LIGNE' | 'PRESENTIEL' | 'HYBRIDE';
  eventLieu: string;
  busy: boolean;
  publications: GlobalPublication[];
  loading: boolean;
  onTypeChange: (value: AdminPublicationType) => void;
  onClassChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onImageChange: (value: string) => void;
  onVideoChange: (value: string) => void;
  onQuizOptionsChange: (update: (previous: string[]) => string[]) => void;
  onCorrectIndexChange: (value: number) => void;
  onStartsAtChange: (value: string) => void;
  onFormatChange: (value: 'EN_LIGNE' | 'PRESENTIEL' | 'HYBRIDE') => void;
  onPlaceChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function AdminPublicationPanel(props: Props) {
  const { type, title, content, imageKey, videoId, quizOptions, correctIndex, eventStartsAt, eventFormat, eventLieu, busy, publications, loading } = props;
  return (
    <section className="space-y-5 rounded-2xl border border-[#E7E3DD] bg-white p-6">
      <div>
        <h3 className="font-display text-base font-semibold text-[#1E2430]">Publier une actualité de classe</h3>
        <p className="mt-1 text-sm text-[#525C6E]">Choisissez une classe ou diffusez l’actualité à toutes les classes.</p>
      </div>
      <form onSubmit={props.onSubmit} className="space-y-3">
        <label className="block text-xs font-medium text-[#525C6E]">Destinataires
          <select value={props.classeId} onChange={(event) => props.onClassChange(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm sm:w-72">
            <option value="">Toutes les classes</option>
            {props.classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} · {schoolClass.niveau}</option>)}
          </select>
        </label>
        <select value={type} onChange={(event) => props.onTypeChange(event.target.value as AdminPublicationType)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm sm:w-64">
          <option value="ANNONCE">Annonce</option><option value="LECON">Leçon</option><option value="QUIZ">Quiz à choix multiples</option><option value="CONCOURS">Concours (première bonne réponse)</option><option value="EVENEMENT">Événement</option>
        </select>
        <input required minLength={4} maxLength={120} value={title} onChange={(event) => props.onTitleChange(event.target.value)} placeholder="Titre" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <textarea required minLength={10} maxLength={4000} rows={4} value={content} onChange={(event) => props.onContentChange(event.target.value)} placeholder={type === 'QUIZ' || type === 'CONCOURS' ? 'Question ou consigne…' : 'Contenu de la publication…'} className="w-full resize-y rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-[#525C6E]">Illustration (facultative)
            <select value={imageKey} onChange={(event) => props.onImageChange(event.target.value)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
              <option value="">Aucune illustration</option>
              {publicationImageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-[#525C6E]">Vidéo YouTube (facultative)
            <input value={videoId} onChange={(event) => props.onVideoChange(event.target.value)} maxLength={11} placeholder="Identifiant de 11 caractères" className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          </label>
        </div>
        {(type === 'QUIZ' || type === 'CONCOURS') && (
          <fieldset className="space-y-2 rounded-xl border border-[#E7E3DD] p-4">
            <legend className="px-1 text-sm font-semibold text-[#1E2430]">Réponses proposées — sélectionnez la bonne réponse</legend>
            {quizOptions.map((option, index) => (
              <label key={index} className="flex items-center gap-2">
                <input type="radio" name="correctQuizOption" checked={correctIndex === index} onChange={() => props.onCorrectIndexChange(index)} className="accent-[#C43914]" />
                <input value={option} maxLength={160} onChange={(event) => props.onQuizOptionsChange((previous) => previous.map((value, itemIndex) => itemIndex === index ? event.target.value : value))} placeholder={`Réponse ${index + 1}`} className="min-w-0 flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
              </label>
            ))}
          </fieldset>
        )}
        {type === 'EVENEMENT' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <input type="datetime-local" value={eventStartsAt} onChange={(event) => props.onStartsAtChange(event.target.value)} aria-label="Date et heure de l’événement" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
            <select value={eventFormat} onChange={(event) => props.onFormatChange(event.target.value as typeof eventFormat)} className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
              <option value="EN_LIGNE">En ligne</option><option value="PRESENTIEL">En présentiel</option><option value="HYBRIDE">Hybride</option>
            </select>
            <input value={eventLieu} onChange={(event) => props.onPlaceChange(event.target.value)} maxLength={120} placeholder="Lieu ou lien d’information" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          </div>
        )}
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[#C43914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:opacity-60">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{props.classeId ? 'Publier pour cette classe' : 'Publier pour toutes les classes'}
        </button>
      </form>
      <div className="border-t border-[#E7E3DD] pt-4">
        <h4 className="text-sm font-semibold text-[#1E2430]">Publications récentes</h4>
        {loading ? <p className="mt-3 text-sm text-[#525C6E]">Chargement…</p> : publications.length === 0 ? <p className="mt-3 text-sm text-[#525C6E]">Aucune publication pour le moment.</p> : (
          <ul className="mt-3 divide-y divide-[#EEEAE5]">
            {publications.slice(0, 8).map((publication) => (
              <li key={publication.id} className="flex items-start gap-3 py-3">
                <span className="mt-0.5 text-[#C43914]">{publication.type === 'QUIZ' ? <CircleHelp className="h-4 w-4" /> : publication.type === 'CONCOURS' ? <Trophy className="h-4 w-4" /> : publication.type === 'LECON' ? <BookOpen className="h-4 w-4" /> : publication.type === 'EVENEMENT' ? <CalendarDays className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#1E2430]">{publication.titre}</p>
                  <p className="text-xs text-[#788296]">{publication.type} · {publication.classeNom ? `Classe ${publication.classeNom}` : 'Toutes les classes'} · {new Date(publication.createdAt).toLocaleString('fr-FR')}</p>
                </div>
                {(publication.type === 'QUIZ' || publication.type === 'CONCOURS') && <span className="text-xs text-[#525C6E]">{publication.quiz?.responseCount ?? 0} réponse(s)</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
