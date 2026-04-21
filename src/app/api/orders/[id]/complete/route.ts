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

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) throw new Error('Order not found.');
      if (order.status !== 'accepted') throw new Error('Order must be accepted before completion.');
      if (order.delivery_person_id !== user.id) throw new Error('Forbidden. You are not the assigned delivery partner.');

      // Profit = RetailerPrice - WholesalerPrice, Commission = 10%
      const totalProfit = Number(order.total_retailer_price) - Number(order.total_wholesaler_price);
      const commission = totalProfit * 0.1;
      const netProfit = totalProfit - commission;

      await tx.order.update({
        where: { id: orderId },
        data: { status: 'completed', completed_at: new Date() },
      });

      await tx.walletTransaction.create({
        data: {
          user_id: user.id,
          amount: netProfit,
          type: 'credit',
          order_id: order.id,
          description: `Commission from Order #${order.id.substring(0, 8)} (Fee: NPR ${commission.toFixed(2)})`,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { wallet_balance: { increment: netProfit } },
      });

      const notifications = await Promise.all([
        tx.notification.create({
          data: {
            user_id: order.retailer_id,
            title: 'Order Delivered! ✅',
            body: `Your order #${order.id.substring(0, 8).toUpperCase()} has been delivered successfully.`,
          },
        }),
        tx.notification.create({
          data: {
            user_id: order.wholesaler_id,
            title: 'Order Completed',
            body: `Order #${order.id.substring(0, 8).toUpperCase()} has been delivered and settled.`,
          },
        }),
      ]);

      await Promise.allSettled(notifications.map(n => triggerNotification(n.user_id, n)));

      return { netProfit, commission };
    });

    return NextResponse.json({
      success: true,
      msg: 'Order completed successfully',
      profit: result.netProfit.toFixed(2),
      commission: result.commission.toFixed(2),
    });
  } catch (error: any) {
    console.error('Order Complete Error:', error);
    return NextResponse.json({ msg: error.message || 'Server error' }, { status: 500 });
  }
}
