import { NextRequest, NextResponse } from 'next/server';
import { revokeRefreshToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get('refreshToken')?.value;

  if (refreshToken) {
    try {
      await revokeRefreshToken(refreshToken);
    } catch (e) {
      console.warn('Failed to revoke refresh token on logout:', e);
    }
  }

  const response = NextResponse.json({ success: true, msg: 'Logged out successfully' });

  // Clear both cookies
  response.cookies.set('token', '', { maxAge: 0, path: '/' });
  response.cookies.set('refreshToken', '', { maxAge: 0, path: '/' });

  return response;
}
