import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError } from '../../../lib/errors.js';
import type { CreateCommunityCommentInput, CreateCommunityPostInput } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class CommunityPostService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, ensureClassCommunityStudent, assertValidatedAccount } = this.runtime;
    return {
    async createCommunityPost(actorId: string, groupId: string, input: CreateCommunityPostInput): Promise<void> {
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const group = db.classGroups.find(
          (candidate) => candidate.id === groupId && candidate.classeId === actor.classeId,
        );
        if (!group) throw new NotFoundError('Groupe de classe introuvable.');
        if (group.delegateId !== actor.id) {
          throw new ForbiddenError('Seul le délégué élu de ce groupe peut publier dans le fil.');
        }

        db.communityPosts.unshift({
          id: `post-${crypto.randomUUID()}`,
          groupId: group.id,
          authorId: actor.id,
          content: input.content,
          likedByIds: [],
          comments: [],
          createdAt: new Date().toISOString(),
        });
      });
    },

    async createCommunityComment(actorId: string, postId: string, input: CreateCommunityCommentInput): Promise<void> {
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const globalPublication = db.globalPublications.find((candidate) => candidate.id === postId);
        if (globalPublication) {
          if (globalPublication.classeId && globalPublication.classeId !== actor.classeId) {
            throw new NotFoundError('Actualité de cette classe introuvable.');
          }
          globalPublication.comments.push({
            id: `comment-${crypto.randomUUID()}`,
            authorId: actor.id,
            content: input.content,
            createdAt: new Date().toISOString(),
          });
          return;
        }
        const post = db.communityPosts.find((candidate) => candidate.id === postId);
        const group = post && db.classGroups.find((candidate) => candidate.id === post.groupId);
        if (!post || !group || group.classeId !== actor.classeId) {
          throw new NotFoundError('Publication de cette classe introuvable.');
        }
        post.comments.push({
          id: `comment-${crypto.randomUUID()}`,
          authorId: actor.id,
          content: input.content,
          createdAt: new Date().toISOString(),
        });
      });
    },

    async toggleCommunityPostLike(actorId: string, postId: string): Promise<boolean> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const globalPublication = db.globalPublications.find((candidate) => candidate.id === postId);
        if (globalPublication) {
          if (globalPublication.classeId && globalPublication.classeId !== actor.classeId) {
            throw new NotFoundError('Actualité de cette classe introuvable.');
          }
          const likeIndex = globalPublication.likedByIds.indexOf(actor.id);
          if (likeIndex >= 0) {
            globalPublication.likedByIds.splice(likeIndex, 1);
            return false;
          }
          globalPublication.likedByIds.push(actor.id);
          return true;
        }
        const post = db.communityPosts.find((candidate) => candidate.id === postId);
        const group = post && db.classGroups.find((candidate) => candidate.id === post.groupId);
        if (!post || !group || group.classeId !== actor.classeId) {
          throw new NotFoundError('Publication de cette classe introuvable.');
        }
        const likeIndex = post.likedByIds.indexOf(actor.id);
        if (likeIndex >= 0) {
          post.likedByIds.splice(likeIndex, 1);
          return false;
        }
        post.likedByIds.push(actor.id);
        return true;
      });
    },
    };
  }
}
