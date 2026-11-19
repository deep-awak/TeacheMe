export type PasswordHasher = {
  hash: (plainPassword: string) => Promise<string>;
  verify: (plainPassword: string, storedHash: string) => Promise<boolean>;
};

export type EncryptionService = {
  encrypt: (plaintext: string) => EncryptedPayload;
  decrypt: (encryptedPayload: string) => string;
};

export type EncryptedPayload = {
  payload: string;
  fingerprint: string;
};

export type SessionTokenPayload = {
  userId: string;
  exp: number;
};

export type SessionTokenService = {
  sign: (userId: string, ttlSeconds?: number) => string;
  verify: (token: string | undefined) => SessionTokenPayload | null;
};
