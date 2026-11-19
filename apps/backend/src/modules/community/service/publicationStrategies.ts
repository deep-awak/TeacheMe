import type { AdminPublicationType, CreateAdminPublicationInput } from '@teachme/shared';
import type {
  PublicationStrategy,
  PublicationStrategyContext,
  PublicationTypeFields,
} from '../../../types/publicationStrategies.js';

class StaticPublicationStrategy implements PublicationStrategy {
  readonly acceptsQuizAnswers: boolean = false;
  readonly acceptsEventParticipation: boolean = false;

  createTypeFields(_input: CreateAdminPublicationInput): PublicationTypeFields {
    return {
      eventStartsAt: null,
      eventFormat: null,
      eventLieu: null,
      quizOptions: undefined,
      quizCorrectIndex: null,
    };
  }

  afterQuizAnswer(_context: PublicationStrategyContext): void {}
  afterEventParticipation(_context: PublicationStrategyContext): void {}
}

class QuizPublicationStrategy extends StaticPublicationStrategy {
  readonly acceptsQuizAnswers = true;

  override createTypeFields(input: CreateAdminPublicationInput): PublicationTypeFields {
    return {
      ...super.createTypeFields(input),
      quizOptions: input.quizOptions,
      quizCorrectIndex: input.quizCorrectIndex,
    };
  }

  override afterQuizAnswer(context: PublicationStrategyContext): void {
    if (context.answeredOption !== context.publication.quizCorrectIndex) return;
    context.awardProfileBadge(context.db, context.actorId, {
      code: 'quiz-first-correct',
      title: 'Premier quiz réussi',
      description: 'Vous avez répondu correctement à un quiz.',
      category: 'QUIZ',
    }, context.occurredAt);
  }
}

class ContestPublicationStrategy extends StaticPublicationStrategy {
  readonly acceptsQuizAnswers = true;

  override createTypeFields(input: CreateAdminPublicationInput): PublicationTypeFields {
    return {
      ...super.createTypeFields(input),
      quizOptions: input.quizOptions,
      quizCorrectIndex: input.quizCorrectIndex,
    };
  }

  override afterQuizAnswer(context: PublicationStrategyContext): void {
    if (context.answeredOption !== context.publication.quizCorrectIndex) return;
    const firstCorrect = context.publication.quizResponses.find(
      (response) => response.optionIndex === context.publication.quizCorrectIndex,
    );
    if (firstCorrect?.userId !== context.actorId) return;
    context.awardProfileBadge(context.db, context.actorId, {
      code: `contest-winner-${context.publication.id}`,
      title: 'Lauréat du concours',
      description: `Première bonne réponse au concours « ${context.publication.titre} ».`,
      category: 'CONCOURS',
    }, context.occurredAt);
  }
}

class EventPublicationStrategy extends StaticPublicationStrategy {
  readonly acceptsEventParticipation = true;

  override createTypeFields(input: CreateAdminPublicationInput): PublicationTypeFields {
    return {
      ...super.createTypeFields(input),
      eventStartsAt: input.eventStartsAt ?? null,
      eventFormat: input.eventFormat ?? null,
      eventLieu: input.eventLieu ?? null,
    };
  }

  override afterEventParticipation(context: PublicationStrategyContext): void {
    context.awardProfileBadge(context.db, context.actorId, {
      code: `event-registration-${context.publication.id}`,
      title: 'Inscrit à une rencontre',
      description: `Inscription à l’événement « ${context.publication.titre} ».`,
      category: 'EVENEMENT',
    }, context.occurredAt);
  }
}

const publicationStrategies = {
  ANNONCE: new StaticPublicationStrategy(),
  LECON: new StaticPublicationStrategy(),
  QUIZ: new QuizPublicationStrategy(),
  CONCOURS: new ContestPublicationStrategy(),
  EVENEMENT: new EventPublicationStrategy(),
} satisfies Record<AdminPublicationType, PublicationStrategy>;

export function publicationStrategyFor(type: AdminPublicationType): PublicationStrategy {
  return publicationStrategies[type];
}
