import crypto from 'node:crypto';

export type PasswordHasher = {
  hash: (plainPassword: string) => Promise<string>;
  verify: (plainPassword: string, storedHash: string) => Promise<boolean>;
};

export function createPasswordHasher(): PasswordHasher {
  const keyLength = 64;

  return {
    async hash(plainPassword: string): Promise<string> {
      const salt = crypto.randomBytes(16).toString('hex');
      const derived = await new Promise<Buffer>((resolve, reject) => {
        crypto.scrypt(plainPassword, salt, keyLength, (err, derivedKey) => {
          if (err) reject(err);
          else resolve(derivedKey);
        });
      });
      return `scrypt$${salt}$${derived.toString('hex')}`;
    },

    async verify(plainPassword: string, storedHash: string): Promise<boolean> {
      const parts = storedHash.split('$');
      if (parts.length !== 3 || parts[0] !== 'scrypt') {
        return false;
      }
      const [, salt, hexKey] = parts;
      if (!salt || !hexKey) return false;
      const expected = Buffer.from(hexKey, 'hex');
      const actual = await new Promise<Buffer>((resolve, reject) => {
        crypto.scrypt(plainPassword, salt, keyLength, (err, derivedKey) => {
          if (err) reject(err);
          else resolve(derivedKey);
        });
      });
      if (actual.length !== expected.length) return false;
      return crypto.timingSafeEqual(actual, expected);
    },
  };
}

export type EncryptionService = {
  encrypt: (plaintext: string) => { payload: string; fingerprint: string };
  decrypt: (encryptedPayload: string) => string;
};

export function createAesGcmEncryption(keyBase64: string): EncryptionService {
  const key = Buffer.from(keyBase64, 'base64');
  if (key.length !== 32) {
    throw new Error('La clé AES-256-GCM doit faire exactement 32 octets.');
  }

  return {
    encrypt(plaintext: string): { payload: string; fingerprint: string } {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
      const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
      const tag = cipher.getAuthTag();

      const payload = `v1.${iv.toString('base64')}.${tag.toString('base64')}.${ciphertext.toString('base64')}`;
      const fingerprint = crypto
        .createHash('sha256')
        .update(payload)
        .digest('hex')
        .slice(0, 12)
        .toUpperCase();

      return { payload, fingerprint };
    },

    decrypt(encryptedPayload: string): string {
      const parts = encryptedPayload.split('.');
      if (parts.length !== 4 || parts[0] !== 'v1') {
        throw new Error('Format de bulletin chiffré invalide.');
      }
      const [, ivB64, tagB64, cipherB64] = parts;
      if (!ivB64 || !tagB64 || !cipherB64) {
        throw new Error('Données chiffrées incomplètes.');
      }

      const iv = Buffer.from(ivB64, 'base64');
      const tag = Buffer.from(tagB64, 'base64');
      const ciphertext = Buffer.from(cipherB64, 'base64');

      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(tag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted.toString('utf8');
    },
  };
}
