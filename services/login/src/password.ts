import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const saltSize = 16;
const hashSize = 64;
export const maxPasswordLength = 128;

function derivePasswordKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, hashSize, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(saltSize);
  const key = await derivePasswordKey(password, salt);
  return salt.toString('hex') + ':' + key.toString('hex');
}

export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  // Run scrypt even if the account does not exist.
  const [salt, hash] = (stored ?? '00'.repeat(saltSize) + ':' + '00'.repeat(hashSize))
    .split(':');
  const key = await derivePasswordKey(password, Buffer.from(salt, 'hex'));
  const expected = Buffer.from(hash, 'hex');
  return expected.length === key.length && timingSafeEqual(key, expected) && stored !== undefined;
}
