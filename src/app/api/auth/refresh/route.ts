import { NextRequest, NextResponse } from 'next/server';
import { verifyRefreshToken, generateAccessToken, generateRefreshToken, revokeRefreshToken } from '@/lib/auth';

/**
 * Endpoint to refresh the Access Token using a valid Refresh Token.
 * Implements token rotation for maximum security.
 */
export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get('refreshToken')?.value;

    if (!refreshToken) {
      return NextResponse.json({ msg: 'No refresh token provided' }, { status: 401 });
    }

    const storedToken = await verifyRefreshToken(refreshToken);

    if (!storedToken) {
      return NextResponse.json({ msg: 'Invalid or expired refresh token' }, { status: 401 });
    }

    // 1. Revoke the used refresh token (Rotation)
    await revokeRefreshToken(refreshToken);

    // 2. Generate new dual tokens
    const accessToken = await generateAccessToken({ id: storedToken.user_id, role: storedToken.user.role });
    const newRefreshToken = await generateRefreshToken(storedToken.user_id);

    const response = NextResponse.json({
      success: true,
      msg: 'Token refreshed',
    });

    // 3. Set new cookies
    response.cookies.set('token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60,
      path: '/',
    });

    response.cookies.set('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;

  } catch (error: any) {
    console.error('Refresh Token Error:', error);
    return NextResponse.json({ msg: 'Internal server error' }, { status: 500 });
  }
}
