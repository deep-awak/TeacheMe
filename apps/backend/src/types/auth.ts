import type { PublicUser } from '@teachme/shared';
import type { StoredUser } from '@/types/database.js';

export type VerificationEmailRecipient = {
  email: string;
  name: string;
  code: string;
};

export type PendingUserInput = {
  identifiant: string;
  emailFoyer: string;
  nomComplet: string;
  classeId: string | null;
};

export type VerificationCodeRecord = {
  code: string;
  tokenHash: string;
  expiresAt: string;
};

export type PendingUserResult = {
  user: StoredUser;
  code: string;
};

export type VerificationAccountResult = {
  user: PublicUser;
  verificationCode: string;
};

export type ResendVerificationRecipient = VerificationEmailRecipient | null;

export type BootstrapSuperadminInput = {
  identifiant: string;
  emailFoyer: string;
  nomComplet: string;
  password: string;
};
