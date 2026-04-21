import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const notifications = await prisma.notification.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
      take: 20,
    });

    return NextResponse.json(notifications);
  } catch (error: any) {
    console.error('Notifications Fetch Error:', error);
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const { id } = await request.json();
    const notification = await prisma.notification.findFirst({
      where: { id: id, user_id: user.id },
    });

    if (!notification) {
      return NextResponse.json({ msg: 'Notification not found' }, { status: 404 });
    }

    const updated = await prisma.notification.update({
      where: { id: id },
      data: { is_read: true },
    });

    return NextResponse.json({ msg: 'Success', notification: updated });
  } catch (error: any) {
    console.error('Notifications Update Error:', error);
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}
