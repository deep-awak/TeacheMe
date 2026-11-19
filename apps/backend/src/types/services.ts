import type { TeachMeServiceDeps } from './serviceDependencies.js';
import type { VerificationEmailRecipient } from './auth.js';
import type { createTeachMeService } from '../services/teachmeService.js';
import type { createTeachMeServiceRuntime } from '../services/teachmeService.runtime.js';

export type RegistrationEmailService = {
  sendVerification: (recipient: VerificationEmailRecipient) => Promise<void>;
};

export type TeachMeService = ReturnType<typeof createTeachMeService>;
export type TeachMeServiceRuntime = ReturnType<typeof createTeachMeServiceRuntime>;
export type { TeachMeServiceDeps };
