import { prisma } from './prisma';
import { verifyToken } from './jwt';

/**
 * Gets the current user from the database based on the verified token.
 */
export async function getAuthUser(token: string) {
  const payload = await verifyToken(token);
  if (!payload) return null;

  return await prisma.user.findUnique({
    where: { id: payload.id },
  });
}

// Re-export specific security functions for convenience if needed
export { generateAccessToken, generateRefreshToken, verifyRefreshToken, revokeRefreshToken, hashPassword, verifyPassword, checkRateLimit } from './security';
