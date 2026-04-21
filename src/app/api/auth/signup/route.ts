import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, generateAccessToken, generateRefreshToken, checkRateLimit } from '@/lib/auth';
import { SignupSchema } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  
  // Rate limiting (Login/Signup is stricter)
  if (!checkRateLimit(ip, 5)) {
    return NextResponse.json({ msg: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  try {
    const body = await request.json();
    
    // 1. Zod Validation
    const validation = SignupSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ 
        msg: 'Validation failed', 
        errors: validation.error.flatten().fieldErrors 
      }, { status: 400 });
    }

    const { name, email, password, role, phone, address, latitude, longitude } = validation.data;

    // 2. Check existing user
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ msg: 'User already exists' }, { status: 400 });
    }

    // 3. Hash Password (PBKDF2)
    const password_hash = await hashPassword(password);

    // 4. Create User
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password_hash,
        role,
        phone,
        address,
        wallet_balance: 0,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
      },
    });

    // 5. Generate Tokens
    const accessToken = await generateAccessToken({ id: user.id, role: user.role });
    const refreshToken = await generateRefreshToken(user.id);

    // 6. Response with Secure Cookies
    const response = NextResponse.json({
      success: true,
      msg: 'Account created successfully',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    }, { status: 201 });

    // Access Token Cookie (15m)
    response.cookies.set('token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60, // 15 minutes
      path: '/',
    });

    // Refresh Token Cookie (7d)
    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;

  } catch (error: any) {
    console.error('Signup Error:', error);
    return NextResponse.json({ msg: 'Internal server error' }, { status: 500 });
  }
}
