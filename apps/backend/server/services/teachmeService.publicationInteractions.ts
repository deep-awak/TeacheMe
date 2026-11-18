import { ConflictError, NotFoundError, ValidationError } from '../errors.js';
import type { GlobalPublication } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class PublicationInteractionService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, awardProfileBadge, ensureClassCommunityStudent, toGlobalPublication, assertValidatedAccount } = this.runtime;
    return {
    async answerGlobalQuiz(
      actorId: string,
      publicationId: string,
      optionIndex: number,
    ): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const publication = db.globalPublications.find(
          (candidate) =>
            candidate.id === publicationId &&
            (!candidate.classeId || candidate.classeId === actor.classeId) &&
            (candidate.type === 'QUIZ' || candidate.type === 'CONCOURS'),
        );
        if (!publication?.quizOptions) throw new NotFoundError('Quiz introuvable.');
        if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= publication.quizOptions.length) {
          throw new ValidationError('La réponse sélectionnée est invalide.');
        }
        if (publication.quizResponses.some((response) => response.userId === actor.id)) {
          throw new ConflictError('Votre réponse à ce quiz a déjà été enregistrée.');
        }
        const response = {
          userId: actor.id,
          optionIndex,
          answeredAt: new Date().toISOString(),
        };
        publication.quizResponses.push(response);
        const isCorrect = optionIndex === publication.quizCorrectIndex;
        if (isCorrect && publication.type === 'QUIZ') {
          awardProfileBadge(db, actor.id, {
            code: 'quiz-first-correct',
            title: 'Premier quiz réussi',
            description: 'Vous avez répondu correctement à un quiz.',
            category: 'QUIZ',
          }, response.answeredAt);
        }
        if (isCorrect && publication.type === 'CONCOURS') {
          const firstCorrect = publication.quizResponses.find(
            (candidate) => candidate.optionIndex === publication.quizCorrectIndex,
          );
          if (firstCorrect?.userId === actor.id) {
            awardProfileBadge(db, actor.id, {
              code: `contest-winner-${publication.id}`,
              title: 'Lauréat du concours',
              description: `Première bonne réponse au concours « ${publication.titre} ».`,
              category: 'CONCOURS',
            }, response.answeredAt);
          }
        }
        const result = toGlobalPublication(db, publication, actor.id);
        if (!result) throw new NotFoundError('Publication introuvable.');
        return result;
      });
    },

    async participateInEvent(actorId: string, publicationId: string): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const publication = db.globalPublications.find(
          (candidate) =>
            candidate.id === publicationId &&
            (!candidate.classeId || candidate.classeId === actor.classeId) &&
            candidate.type === 'EVENEMENT',
        );
        if (!publication) throw new NotFoundError('Événement introuvable.');
        publication.eventParticipantIds ??= [];
        if (!publication.eventParticipantIds.includes(actor.id)) {
          publication.eventParticipantIds.push(actor.id);
          awardProfileBadge(db, actor.id, {
            code: `event-registration-${publication.id}`,
            title: 'Inscrit à une rencontre',
            description: `Inscription à l’événement « ${publication.titre} ».`,
            category: 'EVENEMENT',
          });
        }
        const result = toGlobalPublication(db, publication, actor.id);
        if (!result) throw new NotFoundError('Événement introuvable.');
        return result;
      });
    },
    };
  }
}
