import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, hashPassword, generateAccessToken, generateRefreshToken, checkRateLimit } from '@/lib/auth';
import { LoginSchema } from '@/lib/schemas';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  
  if (!checkRateLimit(ip, 10)) {
    return NextResponse.json({ msg: 'Too many login attempts. Please wait.' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const validation = LoginSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ msg: 'Invalid login details' }, { status: 400 });
    }

    const { email, password } = validation.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ msg: 'Invalid credentials' }, { status: 401 });
    }

    let isPasswordValid = false;

    // Support Migration: Check if it's legacy bcrypt or new PBKDF2
    if (user.password_hash.startsWith('$2')) {
      isPasswordValid = await bcrypt.compare(password, user.password_hash);
      
      // If valid, UPGRADE to PBKDF2 immediately
      if (isPasswordValid) {
        const newHash = await hashPassword(password);
        await prisma.user.update({
          where: { id: user.id },
          data: { password_hash: newHash }
        });
        console.log(`User ${user.id} upgraded to PBKDF2 hashing.`);
      }
    } else {
      isPasswordValid = await verifyPassword(password, user.password_hash);
    }

    if (!isPasswordValid) {
      return NextResponse.json({ msg: 'Invalid credentials' }, { status: 401 });
    }

    // Generate Tokens
    const accessToken = await generateAccessToken({ id: user.id, role: user.role });
    const refreshToken = await generateRefreshToken(user.id);

    const response = NextResponse.json({
      success: true,
      msg: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
      }
    });

    response.cookies.set('token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60,
      path: '/',
    });

    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;

  } catch (error: any) {
    console.error('Login Error:', error);
    return NextResponse.json({ msg: 'Internal server error' }, { status: 500 });
  }
}
