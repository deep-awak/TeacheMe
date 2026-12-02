import type { FormEvent } from 'react';
import { BookOpen, CalendarDays, CircleHelp, LoaderCircle, Megaphone, Plus, Trophy } from 'lucide-react';
import type { AdminPublicationType, GlobalPublication, SchoolClass } from '../../../../api_teachme/packages/shared/src';
import { publicationImageOptions } from '@/features/community/PublicationMedia';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  NativeSelect,
  Separator,
  Textarea,
} from '@/components/ui';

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
  const {
    type,
    title,
    content,
    imageKey,
    videoId,
    quizOptions,
    correctIndex,
    eventStartsAt,
    eventFormat,
    eventLieu,
    busy,
    publications,
    loading,
  } = props;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">Publier une actualité de classe</CardTitle>
        <CardDescription>
          Choisissez une classe ou diffusez l’actualité à toutes les classes.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <form onSubmit={props.onSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Destinataires" htmlFor="pub-class">
              <NativeSelect
                id="pub-class"
                value={props.classeId}
                onChange={(event) => props.onClassChange(event.target.value)}
              >
                <option value="">Toutes les classes</option>
                {props.classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.nom} · {schoolClass.niveau}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="Type de publication" htmlFor="pub-type">
              <NativeSelect
                id="pub-type"
                value={type}
                onChange={(event) => props.onTypeChange(event.target.value as AdminPublicationType)}
              >
                <option value="ANNONCE">Annonce</option>
                <option value="LECON">Leçon</option>
                <option value="QUIZ">Quiz à choix multiples</option>
                <option value="CONCOURS">Concours (première bonne réponse)</option>
                <option value="EVENEMENT">Événement</option>
              </NativeSelect>
            </FormField>
          </div>

          <Input
            required
            minLength={4}
            maxLength={120}
            value={title}
            onChange={(event) => props.onTitleChange(event.target.value)}
            placeholder="Titre"
          />
          <Textarea
            required
            minLength={10}
            maxLength={4000}
            rows={4}
            value={content}
            onChange={(event) => props.onContentChange(event.target.value)}
            placeholder={type === 'QUIZ' || type === 'CONCOURS' ? 'Question ou consigne…' : 'Contenu de la publication…'}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Illustration (facultative)" htmlFor="pub-image">
              <NativeSelect
                id="pub-image"
                value={imageKey}
                onChange={(event) => props.onImageChange(event.target.value)}
              >
                <option value="">Aucune illustration</option>
                {publicationImageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="Vidéo YouTube (facultative)" htmlFor="pub-video">
              <Input
                id="pub-video"
                value={videoId}
                onChange={(event) => props.onVideoChange(event.target.value)}
                maxLength={11}
                placeholder="Identifiant de 11 caractères"
              />
            </FormField>
          </div>

          {(type === 'QUIZ' || type === 'CONCOURS') && (
            <fieldset className="space-y-2 rounded-xl border border-border p-4">
              <legend className="px-1 text-sm font-semibold text-foreground">
                Réponses proposées — sélectionnez la bonne réponse
              </legend>
              {quizOptions.map((option, index) => (
                <label key={index} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctQuizOption"
                    checked={correctIndex === index}
                    onChange={() => props.onCorrectIndexChange(index)}
                    className="accent-primary"
                  />
                  <Input
                    value={option}
                    maxLength={160}
                    onChange={(event) =>
                      props.onQuizOptionsChange((previous) =>
                        previous.map((value, itemIndex) => (itemIndex === index ? event.target.value : value)),
                      )
                    }
                    placeholder={`Réponse ${index + 1}`}
                    className="flex-1"
                  />
                </label>
              ))}
            </fieldset>
          )}

          {type === 'EVENEMENT' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                type="datetime-local"
                value={eventStartsAt}
                onChange={(event) => props.onStartsAtChange(event.target.value)}
                aria-label="Date et heure de l’événement"
              />
              <NativeSelect
                value={eventFormat}
                onChange={(event) => props.onFormatChange(event.target.value as typeof eventFormat)}
              >
                <option value="EN_LIGNE">En ligne</option>
                <option value="PRESENTIEL">En présentiel</option>
                <option value="HYBRIDE">Hybride</option>
              </NativeSelect>
              <Input
                value={eventLieu}
                onChange={(event) => props.onPlaceChange(event.target.value)}
                maxLength={120}
                placeholder="Lieu ou lien d’information"
              />
            </div>
          )}

          <Button type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            <span>{props.classeId ? 'Publier pour cette classe' : 'Publier pour toutes les classes'}</span>
          </Button>
        </form>

        <Separator />

        <div>
          <h4 className="text-sm font-semibold text-foreground">Publications récentes</h4>
          {loading ? (
            <p className="mt-3 text-sm text-muted-foreground">Chargement…</p>
          ) : publications.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Aucune publication pour le moment.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {publications.slice(0, 8).map((publication) => (
                <li key={publication.id} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 text-primary">
                    {publication.type === 'QUIZ' ? (
                      <CircleHelp className="h-4 w-4" />
                    ) : publication.type === 'CONCOURS' ? (
                      <Trophy className="h-4 w-4" />
                    ) : publication.type === 'LECON' ? (
                      <BookOpen className="h-4 w-4" />
                    ) : publication.type === 'EVENEMENT' ? (
                      <CalendarDays className="h-4 w-4" />
                    ) : (
                      <Megaphone className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{publication.titre}</p>
                    <p className="text-xs text-muted-foreground">
                      {publication.type} ·{' '}
                      {publication.classeNom ? `Classe ${publication.classeNom}` : 'Toutes les classes'} ·{' '}
                      {new Date(publication.createdAt).toLocaleString('fr-FR')}
                    </p>
                  </div>
                  {(publication.type === 'QUIZ' || publication.type === 'CONCOURS') && (
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {publication.quiz?.responseCount ?? 0} réponse(s)
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
