import { z } from 'zod';


export const CreateCourseSchema = z.object({
  titre: z.string().trim().min(3, 'Titre requis').max(100),
  matiere: z.string().trim().min(2, 'Matière requise').max(60),
  classeId: z.string().min(1, 'Classe requise'),
  description: z.string().trim().min(5, 'Description requise').max(400),
  isPublic: z.boolean().default(false),
  videoId: z.string().trim().regex(/^[A-Za-z0-9_-]{11}$/, 'Identifiant YouTube invalide').optional(),
  videoCredit: z.string().trim().max(80).optional(),
  illustration: z.enum(['fractions', 'equations', 'mouvement']).optional(),
});

export const CourseIllustrationSchema = z.enum(['fractions', 'equations', 'mouvement']);
export type CourseIllustration = z.infer<typeof CourseIllustrationSchema>;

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
  description: string;
  auteurNom: string;
  createdAt: string;
  isPublic: boolean;
  videoId?: string;
  videoCredit?: string;
  illustration?: CourseIllustration;
  assets?: CourseAsset[];
};

