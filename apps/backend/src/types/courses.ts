import { CreateCourseSchema } from '@teachme/shared';
import type { z } from 'zod';

export type CreateCourseInput = z.infer<typeof CreateCourseSchema>;

export type PublicCourseAssetUpload = {
  originalName: string;
  buffer: Buffer;
};
