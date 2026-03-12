/**
 * Verificação e hash de senha com PBKDF2 (Node crypto).
 * Formato armazenado: pbkdf2$iterations$saltHex$keyHex
 */
const crypto = require('crypto');

const ITERATIONS = 10000;
const KEYLEN = 64;
const DIGEST = 'sha256';
const PREFIX = 'pbkdf2$';

export function verifyPassword(stored: string, plain: string): boolean {
  if (!stored || !plain) return false;
  if (!stored.startsWith(PREFIX)) {
    return stored === plain;
  }
  const parts = stored.split('$');
  if (parts.length !== 4) return false;
  const iterations = parseInt(parts[1], 10);
  const salt = Buffer.from(parts[2], 'hex');
  const keyHex = parts[3];
  const derived = crypto.pbkdf2Sync(plain, salt, iterations, KEYLEN, DIGEST);
  return derived.toString('hex') === keyHex;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(plain, salt, ITERATIONS, KEYLEN, DIGEST);
  return `${PREFIX}${ITERATIONS}$${salt.toString('hex')}$${derived.toString('hex')}`;
}
