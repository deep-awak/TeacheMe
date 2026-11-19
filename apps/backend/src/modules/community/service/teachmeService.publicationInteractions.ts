import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors.js';
import type { GlobalPublication } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { publicationStrategyFor } from '@/modules/community/service/publicationStrategies.js';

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
            publicationStrategyFor(candidate.type).acceptsQuizAnswers,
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
        publicationStrategyFor(publication.type).afterQuizAnswer({
          db,
          publication,
          actorId: actor.id,
          answeredOption: optionIndex,
          occurredAt: response.answeredAt,
          awardProfileBadge,
        });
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
            publicationStrategyFor(candidate.type).acceptsEventParticipation,
        );
        if (!publication) throw new NotFoundError('Événement introuvable.');
        publication.eventParticipantIds ??= [];
        if (!publication.eventParticipantIds.includes(actor.id)) {
          publication.eventParticipantIds.push(actor.id);
          publicationStrategyFor(publication.type).afterEventParticipation({
            db,
            publication,
            actorId: actor.id,
            occurredAt: new Date().toISOString(),
            awardProfileBadge,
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
