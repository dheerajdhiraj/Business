import * as jose from 'jose';
import { prisma } from './prisma';
import { LRUCache } from 'lru-cache';

/* ── CONFIG ── */
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY_DAYS = 7;
const PBKDF2_ITERATIONS = 150000;
const SALT_SIZE = 16;
const PEPPER = process.env.PEPPER || 'default-pepper-must-be-changed-in-production';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-default-secret-make-sure-to-change-this'
);

/* ── RATE LIMITING ── */
const rateLimiter = new LRUCache<string, number>({
  max: 5000,
  ttl: 60 * 1000, // 1 minute window
});

export function checkRateLimit(ip: string, limit: number = 10): boolean {
  const current = rateLimiter.get(ip) || 0;
  if (current >= limit) return false;
  rateLimiter.set(ip, current + 1);
  return true;
}

/* ── PBKDF2 HASHING (Web Crypto API) ── */
async function getPBKDF2Key(password: string, salt: Uint8Array, iterations: number) {
  const enc = new TextEncoder();
  // Mix in the PEPPER to the password
  const saltedPassword = enc.encode(password + PEPPER);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    saltedPassword,
    'PBKDF2',
    false,
    ['deriveBits']
  );

  return await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as any,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256 // bit length
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE));
  const hashBuffer = await getPBKDF2Key(password, salt, PBKDF2_ITERATIONS);
  
  const saltHex = Buffer.from(salt).toString('hex');
  const hashHex = Buffer.from(new Uint8Array(hashBuffer)).toString('hex');
  
  return `${saltHex}:${hashHex}`;
}

export async function verifyPassword(password: string, storedValue: string): Promise<boolean> {
  // Check if it's potentially legacy bcrypt (contains $)
  if (storedValue.startsWith('$2')) {
    // This will be handled in the login route itself for re-hashing strategy
    return false;
  }

  const [saltHex, hashHex] = storedValue.split(':');
  if (!saltHex || !hashHex) return false;

  const salt = Uint8Array.from(Buffer.from(saltHex, 'hex'));
  const hashBuffer = await getPBKDF2Key(password, salt, PBKDF2_ITERATIONS);
  const currentHashHex = Buffer.from(new Uint8Array(hashBuffer)).toString('hex');
  
  return currentHashHex === hashHex;
}

/* ── JWT TOKENS ── */
export async function generateAccessToken(payload: { id: string; role: string }) {
  return await new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

export async function generateRefreshToken(userId: string) {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex');
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await prisma.refreshToken.create({
    data: {
      token,
      user_id: userId,
      expires_at: expiry,
    }
  });

  return token;
}

export async function verifyRefreshToken(token: string) {
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token },
    include: { user: true }
  });

  if (!storedToken || storedToken.is_revoked || storedToken.expires_at < new Date()) {
    return null;
  }

  return storedToken;
}

export async function revokeRefreshToken(token: string) {
  await prisma.refreshToken.update({
    where: { token },
    data: { is_revoked: true }
  });
}
