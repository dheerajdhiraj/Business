import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { triggerNotification } from '@/lib/pusher';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user || user.role !== 'delivery') {
      return NextResponse.json({ msg: 'Unauthorized. Delivery partners only.' }, { status: 403 });
    }

    const { id: orderId } = await params;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return NextResponse.json({ msg: 'Order not found.' }, { status: 404 });
    if (order.status !== 'pending') {
      return NextResponse.json({ msg: 'Order already accepted or processed.' }, { status: 400 });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: { delivery_person_id: user.id, status: 'accepted' },
      });

      const notifications = await Promise.all([
        tx.notification.create({
          data: {
            user_id: order.retailer_id,
            title: 'Order Processing!',
            body: `Your order has been picked up by ${user.name} and is on the way.`,
            data: { order_id: order.id },
          },
        }),
        tx.notification.create({
          data: {
            user_id: order.wholesaler_id,
            title: 'Order Status Update',
            body: `Delivery partner ${user.name} has accepted the order.`,
            data: { order_id: order.id },
          },
        }),
      ]);

      await Promise.allSettled(notifications.map(n => triggerNotification(n.user_id, n)));
      return updated;
    });

    return NextResponse.json(updatedOrder);
  } catch (error: any) {
    console.error('Order Accept Error:', error);
    return NextResponse.json({ msg: error.message || 'Server error' }, { status: 500 });
  }
}
