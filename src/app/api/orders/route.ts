import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, checkRateLimit } from '@/lib/auth';
import { triggerNotification } from '@/lib/pusher';
import { OrderSchema } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  if (!checkRateLimit(ip, 15)) {
    return NextResponse.json({ msg: 'Order rate limit exceeded' }, { status: 429 });
  }

  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user || user.role !== 'retailer') {
      return NextResponse.json({ msg: 'Unauthorized. Retailers only.' }, { status: 401 });
    }

    const body = await request.json();
    
    // 1. Zod Validation
    const validation = OrderSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ msg: 'Invalid order data', errors: validation.error.flatten().fieldErrors }, { status: 400 });
    }

    const { items, wholesaler_id } = validation.data;

    // 2. Atomic Transaction for Order Processing
    const order = await prisma.$transaction(async (tx) => {
      let totalWholesaler = 0;
      let totalRetailer = 0;
      const processedItems = [];

      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.product_id },
        });

        if (!product) throw new Error(`Product ${item.product_id} not found.`);
        if (product.quantity < item.quantity) throw new Error(`Insufficient stock for ${product.name}.`);
        if (product.wholesaler_id !== wholesaler_id) throw new Error(`Product ${product.name} does not belong to the selected wholesaler.`);

        const wPrice = Number(product.base_price);
        const rPrice = Number((wPrice * 1.1).toFixed(2));

        totalWholesaler += wPrice * item.quantity;
        totalRetailer += rPrice * item.quantity;

        processedItems.push({
          product_id: product.id,
          quantity: item.quantity,
          wholesaler_price_per_unit: wPrice,
          retailer_price_per_unit: rPrice,
        });

        // Atomic Stock update
        await tx.product.update({
          where: { id: product.id },
          data: { quantity: product.quantity - item.quantity },
        });
      }

      // Create Order in DB
      const newOrder = await tx.order.create({
        data: {
          retailer_id: user.id,
          wholesaler_id: wholesaler_id,
          status: 'pending',
          total_wholesaler_price: totalWholesaler,
          total_retailer_price: totalRetailer,
          items: { create: processedItems },
        },
        include: { items: { include: { product: true } } },
      });

      // Notify Wholesaler
      const notification = await tx.notification.create({
        data: {
          user_id: wholesaler_id,
          title: 'New Order Received!',
          body: `Retailer ${user.name} placed an order for NPR ${totalWholesaler}.`,
          data: { order_id: newOrder.id },
        },
      });
      await triggerNotification(wholesaler_id, notification);

      // Broadcast to Delivery Fleet
      await triggerNotification('delivery-fleet', {
        title: 'New Delivery Available!',
        body: `A new order is ready for pickup from ${user.name}'s region.`,
        data: { order_id: newOrder.id }
      });

      return newOrder;
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    console.error('Order Creation Error:', error);
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const where: any = {};
    if (user.role === 'retailer') where.retailer_id = user.id;
    else if (user.role === 'wholesaler') where.wholesaler_id = user.id;
    else if (user.role === 'delivery') {
      where.OR = [
        { status: 'pending' },
        { delivery_person_id: user.id, status: 'accepted' },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: { include: { product: true } },
        retailer: { select: { name: true, phone: true, address: true, latitude: true, longitude: true } },
        wholesaler: { select: { name: true, phone: true, address: true, latitude: true, longitude: true } },
        delivery_person: { select: { name: true, phone: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return NextResponse.json(orders);
  } catch (error: any) {
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}
