import { z } from 'zod';
import type { CursorPage, CursorPageRequest } from './common.js';

export const CourseResourceTypeSchema = z.enum(['LECON', 'EXERCICE', 'EXAMEN', 'CONCOURS']);
export type CourseResourceType = z.infer<typeof CourseResourceTypeSchema>;

export function currentSchoolYear(date = new Date()): string {
  const startYear = date.getFullYear() - (date.getMonth() < 8 ? 1 : 0);
  return `${startYear}-${startYear + 1}`;
}

export const CreateCourseSchema = z.object({
  titre: z.string().trim().min(3, 'Titre requis').max(100),
  matiere: z.string().trim().min(2, 'Matière requise').max(60),
  classeId: z.string().min(1, 'Classe requise'),
  description: z.string().trim().min(5, 'Description requise').max(400),
  anneeScolaire: z.string().regex(/^\d{4}-\d{4}$/, 'Format attendu : AAAA-AAAA').optional(),
  typeRessource: CourseResourceTypeSchema.optional(),
  chapitre: z.string().trim().max(120).optional(),
  isPublic: z.boolean().default(false),
  videoId: z.string().trim().regex(/^[A-Za-z0-9_-]{11}$/, 'Identifiant YouTube invalide').optional(),
  videoCredit: z.string().trim().max(80).optional(),
  illustration: z.enum(['fractions', 'equations', 'mouvement']).optional(),
});

export const CourseIllustrationSchema = z.enum(['fractions', 'equations', 'mouvement']);
export type CourseIllustration = z.infer<typeof CourseIllustrationSchema>;

export type CourseQuiz = {
  question: string;
  options: string[];
  correctIndex: number;
};

export type CourseAsset = {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  path: string;
  uploadedAt: string;
};

export type Course = {
  id: string;
  titre: string;
  matiere: string;
  classeId: string;
  classeNom?: string;
  anneeScolaire?: string;
  typeRessource?: CourseResourceType;
  chapitre?: string;
  description: string;
  auteurNom: string;
  createdAt: string;
  isPublic: boolean;
  videoId?: string;
  videoCredit?: string;
  videoTitle?: string;
  videoDuration?: string;
  illustration?: CourseIllustration;
  assets?: CourseAsset[];
  officialProgramId?: string;
  officialProgramSectionId?: string;
  quiz?: CourseQuiz[];
  youtubeSearchUrl?: string;
};

export const CourseVisibilityFilterSchema = z.enum(['ALL', 'PUBLIC', 'PRIVATE']);
export type CourseVisibilityFilter = z.infer<typeof CourseVisibilityFilterSchema>;

export const UpdateCourseVisibilitySchema = z.object({
  isPublic: z.boolean(),
});
export type UpdateCourseVisibilityInput = z.infer<typeof UpdateCourseVisibilitySchema>;

export type CourseListQuery = CursorPageRequest & {
  courseId?: string;
  classeId?: string;
  search?: string;
  anneeScolaire?: string;
  matiere?: string;
  typeRessource?: CourseResourceType;
  visibility?: CourseVisibilityFilter;
};

export type CoursePage = CursorPage<Course> & {
  schoolYears: string[];
  subjects: string[];
};

