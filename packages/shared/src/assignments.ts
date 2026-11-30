import { z } from 'zod';

export const CreateAssignmentSchema = z.object({
  classeId: z.string().min(1).max(64),
  titre: z.string().trim().min(4).max(120),
  matiere: z.string().trim().min(2).max(60),
  consigne: z.string().trim().min(10).max(1200),
  dueAt: z.string().datetime(),
  maxScore: z.number().int().min(1).max(1000),
});

export type CreateAssignmentInput = z.infer<typeof CreateAssignmentSchema>;

export type AssignmentSubmission = {
  id: string;
  fileName: string;
  submittedAt: string;
  score: number | null;
  feedback: string | null;
  gradedAt: string | null;
  downloadUrl: string;
};

export type StudentAssignment = {
  id: string;
  classeId: string;
  classeNom: string;
  titre: string;
  matiere: string;
  consigne: string;
  dueAt: string;
  maxScore: number;
  mySubmission: AssignmentSubmission | null;
};

export type AdminAssignmentSubmission = AssignmentSubmission & {
  studentName: string;
};

export type AdminAssignment = Omit<StudentAssignment, 'mySubmission'> & {
  submissions: AdminAssignmentSubmission[];
};