import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const { password_hash, ...userData } = user;
    return NextResponse.json(userData);
  } catch (error) {
    console.error('Auth Me GET Error:', error);
    return NextResponse.json({ msg: 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { name, latitude, longitude } = body;

    const updateData: any = {};
    if (name && typeof name === 'string' && name.trim().length >= 2) {
      updateData.name = name.trim();
    }
    if (latitude !== undefined && latitude !== null) {
      updateData.latitude = parseFloat(latitude);
    }
    if (longitude !== undefined && longitude !== null) {
      updateData.longitude = parseFloat(longitude);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ msg: 'No valid fields to update' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    const { password_hash, ...userData } = updated;
    return NextResponse.json(userData);
  } catch (error) {
    console.error('Auth Me PUT Error:', error);
    return NextResponse.json({ msg: 'Server error' }, { status: 500 });
  }
}
