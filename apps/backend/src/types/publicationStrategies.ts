import type { AdminPublicationType, CreateAdminPublicationInput, ProfileBadge } from '@teachme/shared';
import type { StoredGlobalPublication, TeachMeDatabase } from '@/types/database.js';

export type PublicationTypeFields = Pick<
  StoredGlobalPublication,
  'eventStartsAt' | 'eventFormat' | 'eventLieu' | 'quizOptions' | 'quizCorrectIndex'
>;

export type PublicationStrategyContext = {
  db: TeachMeDatabase;
  publication: StoredGlobalPublication;
  actorId: string;
  answeredOption?: number;
  occurredAt: string;
  awardProfileBadge: (
    db: TeachMeDatabase,
    userId: string,
    badge: Omit<ProfileBadge, 'id' | 'earnedAt'>,
    earnedAt?: string,
  ) => void;
};

export interface PublicationStrategy {
  readonly acceptsQuizAnswers: boolean;
  readonly acceptsEventParticipation: boolean;
  createTypeFields(input: CreateAdminPublicationInput): PublicationTypeFields;
  afterQuizAnswer(context: PublicationStrategyContext): void;
  afterEventParticipation(context: PublicationStrategyContext): void;
}
