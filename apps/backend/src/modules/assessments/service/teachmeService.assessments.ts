import crypto from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../lib/errors.js';
import type { CreateAssessmentInput, StudentAssessment } from '@teachme/shared';
import type { StoredAssessment, TeachMeDatabase } from '../../../types/database.js';
import type { TeachMeServiceRuntime } from '../../../types/services.js';
import type { CreatedAssessment } from '../../../types/assessments.js';

export class AssessmentService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount, ensureClassCommunityStudent } = this.runtime;
    const toStudentAssessment = (
      db: TeachMeDatabase,
      assessment: StoredAssessment,
      actorId: string,
    ): StudentAssessment => {
      const schoolClass = db.classes.find((candidate) => candidate.id === assessment.classeId);
      if (!schoolClass) throw new NotFoundError('Classe de l’examen introuvable.');
      const attempt = assessment.attempts.find((candidate) => candidate.userId === actorId);
      const now = Date.now();
      const isOpen = now >= Date.parse(assessment.startsAt) && now <= Date.parse(assessment.endsAt);
      return {
        id: assessment.id,
        classeId: assessment.classeId,
        classeNom: schoolClass.nom,
        titre: assessment.titre,
        matiere: assessment.matiere,
        consigne: assessment.consigne,
        startsAt: assessment.startsAt,
        endsAt: assessment.endsAt,
        questions: isOpen && !attempt
          ? assessment.questions.map(({ enonce, options }) => ({ enonce, options }))
          : [],
        myAttempt: attempt
          ? { submittedAt: attempt.submittedAt, score: attempt.score, total: assessment.questions.length }
          : null,
      };
    };

    return {
      async createAssessment(actorId: string, input: CreateAssessmentInput): Promise<CreatedAssessment> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          if (actor.role !== 'SUPERADMIN') throw new ForbiddenError('Réservé au superadmin de l’ONG.');
          if (!db.classes.some((schoolClass) => schoolClass.id === input.classeId)) {
            throw new ValidationError('Classe introuvable pour cet examen.');
          }
          const assessment: StoredAssessment = {
            id: `assessment-${crypto.randomUUID()}`,
            ...input,
            attempts: [],
            createdAt: new Date().toISOString(),
          };
          db.assessments.push(assessment);
          return { id: assessment.id };
        });
      },

      async listClassAssessments(actorId: string): Promise<StudentAssessment[]> {
        const db = await store.read();
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        return db.assessments
          .filter((assessment) => assessment.classeId === actor.classeId)
          .sort((left, right) => left.startsAt.localeCompare(right.startsAt))
          .map((assessment) => toStudentAssessment(db, assessment, actor.id));
      },

      async submitAssessment(actorId: string, assessmentId: string, answers: number[]): Promise<StudentAssessment> {
        return store.update((db) => {
          const actor = findUserOrThrow(db, actorId);
          assertValidatedAccount(actor);
          ensureClassCommunityStudent(actor);
          const assessment = db.assessments.find((candidate) =>
            candidate.id === assessmentId && candidate.classeId === actor.classeId,
          );
          if (!assessment) throw new NotFoundError('Examen de cette classe introuvable.');
          if (Date.now() < Date.parse(assessment.startsAt) || Date.now() > Date.parse(assessment.endsAt)) {
            throw new ValidationError('Cet examen n’est pas ouvert.');
          }
          if (assessment.attempts.some((attempt) => attempt.userId === actor.id)) {
            throw new ConflictError('Une tentative a déjà été enregistrée pour cet examen.');
          }
          if (
            answers.length !== assessment.questions.length ||
            answers.some((answer, index) =>
              !Number.isInteger(answer) || answer < 0 || answer >= (assessment.questions[index]?.options.length ?? 0),
            )
          ) {
            throw new ValidationError('Les réponses fournies ne correspondent pas aux questions.');
          }
          const score = assessment.questions.reduce(
            (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
            0,
          );
          assessment.attempts.push({
            userId: actor.id,
            submittedAt: new Date().toISOString(),
            answers,
            score,
          });
          return toStudentAssessment(db, assessment, actor.id);
        });
      },
    };
  }
}
