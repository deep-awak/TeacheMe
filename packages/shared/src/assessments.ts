import { z } from 'zod';

export const CreateAssessmentSchema = z.object({
  classeId: z.string().min(1),
  titre: z.string().trim().min(4).max(120),
  matiere: z.string().trim().min(2).max(60),
  consigne: z.string().trim().min(10).max(1200),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  questions: z.array(z.object({
    enonce: z.string().trim().min(5).max(1000),
    options: z.array(z.string().trim().min(1).max(200)).min(2).max(6),
    correctIndex: z.number().int().min(0),
  }).superRefine((question, context) => {
    if (question.correctIndex >= question.options.length) {
      context.addIssue({ code: 'custom', path: ['correctIndex'], message: 'La bonne réponse est invalide.' });
    }
  })).min(1).max(20),
}).superRefine((assessment, context) => {
  if (Date.parse(assessment.endsAt) <= Date.parse(assessment.startsAt)) {
    context.addIssue({ code: 'custom', path: ['endsAt'], message: 'La fin doit être après le début.' });
  }
});
export type CreateAssessmentInput = z.infer<typeof CreateAssessmentSchema>;

export type StudentAssessmentQuestion = {
  enonce: string;
  options: string[];
};

export type StudentAssessment = {
  id: string;
  classeId: string;
  classeNom: string;
  titre: string;
  matiere: string;
  consigne: string;
  startsAt: string;
  endsAt: string;
  questions: StudentAssessmentQuestion[];
  myAttempt: { submittedAt: string; score: number; total: number } | null;
};
