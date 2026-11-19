import type { TeachMeServiceDeps } from '@/types/serviceDependencies.js';
import type { VerificationEmailRecipient } from '@/types/auth.js';
import type { createTeachMeService } from '@/services/teachmeService.js';
import type { createTeachMeServiceRuntime } from '@/services/teachmeService.runtime.js';

export type RegistrationEmailService = {
  readonly isLocalMock?: boolean;
  sendVerification: (recipient: VerificationEmailRecipient) => Promise<void>;
};

export type TeachMeService = ReturnType<typeof createTeachMeService>;
export type TeachMeServiceRuntime = ReturnType<typeof createTeachMeServiceRuntime>;
export type { TeachMeServiceDeps };
