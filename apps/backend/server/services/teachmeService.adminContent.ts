import crypto from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors.js';
import type { CreateAdminPublicationInput, GlobalPublication, CreateEventProposalInput, EventProposal, PublicUser } from '@teachme/shared';
import { type StoredGlobalPublication } from '../store/jsonStore.js';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class AdminContentService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, toGlobalPublication, toPublicUser } = this.runtime;
    return {
    async listUsersForAdmin(actorId: string): Promise<PublicUser[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Réservé au superadmin de l’ONG.');
      }
      return db.users.map((u) => toPublicUser(u, db.classes));
    },

    async createEventProposal(input: CreateEventProposalInput): Promise<EventProposal> {
      return store.update((db) => {
        const proposal: EventProposal = {
          ...input,
          id: `event-proposal-${crypto.randomUUID()}`,
          createdAt: new Date().toISOString(),
        };
        db.eventProposals.unshift(proposal);
        return proposal;
      });
    },

    async listEventProposals(actorId: string): Promise<EventProposal[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Réservé au superadmin de l’ONG.');
      }
      return db.eventProposals.slice(0, 100);
    },

    async createAdminPublication(
      actorId: string,
      input: CreateAdminPublicationInput,
    ): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Réservé au superadmin de l’ONG.');
        }
        if (input.classeId && !db.classes.some((schoolClass) => schoolClass.id === input.classeId)) {
          throw new ValidationError('Classe introuvable pour cette actualité.');
        }
        const publication: StoredGlobalPublication = {
          id: `publication-${crypto.randomUUID()}`,
          authorId: actor.id,
          type: input.type,
          classeId: input.classeId ?? null,
          titre: input.titre,
          contenu: input.contenu,
          createdAt: new Date().toISOString(),
          imageKey: input.imageKey,
          videoId: input.videoId,
          eventStartsAt: input.eventStartsAt ?? null,
          eventFormat: input.eventFormat ?? null,
          eventLieu: input.eventLieu ?? null,
          quizOptions: input.type === 'QUIZ' || input.type === 'CONCOURS' ? input.quizOptions : undefined,
          quizCorrectIndex: input.type === 'QUIZ' || input.type === 'CONCOURS' ? input.quizCorrectIndex : null,
          quizResponses: [],
          eventParticipantIds: [],
          likedByIds: [],
          comments: [],
        };
        db.globalPublications.unshift(publication);
        const result = toGlobalPublication(db, publication, actor.id, true);
        if (!result) throw new NotFoundError('Publication introuvable.');
        return result;
      });
    },

    async listAdminPublications(actorId: string): Promise<GlobalPublication[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Réservé au superadmin de l’ONG.');
      }
      return db.globalPublications
        .map((publication) => toGlobalPublication(db, publication, actor.id, true))
        .filter((publication): publication is GlobalPublication => publication !== null);
    },

    async publishEventProposal(actorId: string, proposalId: string): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Réservé au superadmin de l’ONG.');
        }
        const proposal = db.eventProposals.find((candidate) => candidate.id === proposalId);
        if (!proposal) throw new NotFoundError('Proposition d’événement introuvable.');
        if (proposal.publishedPublicationId) {
          throw new ConflictError('Cette proposition a déjà été publiée.');
        }
        const publication: StoredGlobalPublication = {
          id: `publication-${crypto.randomUUID()}`,
          authorId: actor.id,
          type: 'EVENEMENT',
          titre: proposal.titre,
          contenu: proposal.description,
          createdAt: new Date().toISOString(),
          eventFormat: proposal.format,
          eventLieu: proposal.lieu ?? null,
          eventPeriod: proposal.periodeSouhaitee,
          quizResponses: [],
          likedByIds: [],
          comments: [],
        };
        db.globalPublications.unshift(publication);
        proposal.publishedAt = publication.createdAt;
        proposal.publishedPublicationId = publication.id;
        const result = toGlobalPublication(db, publication, actor.id, true);
        if (!result) throw new NotFoundError('Publication introuvable.');
        return result;
      });
    },
    };
  }
}
