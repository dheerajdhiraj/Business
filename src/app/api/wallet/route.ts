import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, checkRateLimit } from '@/lib/auth';
import { WalletTopupSchema } from '@/lib/schemas';

const KHALTI_SECRET = process.env.KHALTI_SECRET || 'your-khalti-test-secret-key';

/**
 * Verifies a Khalti payment token server-side.
 * This is CRITICAL to prevent users from spoofing wallet topups.
 */
async function verifyKhaltiPayment(token: string, amount: number): Promise<boolean> {
  try {
    const response = await fetch('https://khalti.com/api/v2/payment/verify/', {
      method: 'POST',
      headers: {
        'Authorization': `Key ${KHALTI_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: token,
        amount: amount * 100, // Khalti expects paisas (100 paisa = 1 Rupee)
      }),
      signal: AbortSignal.timeout(8000), // 8 second timeout to prevent edge function stall
    });

    const data = await response.json();
    return response.ok && data.idx === token;
  } catch (error) {
    console.error('Khalti Verification Failed:', error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  if (!checkRateLimit(ip, 10)) {
    return NextResponse.json({ msg: 'Too many topup attempts' }, { status: 429 });
  }

  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    
    // 1. Zod Validation
    const validation = WalletTopupSchema.safeParse(body);
    if (!validation.success) {
        return NextResponse.json({ msg: 'Invalid topup request' }, { status: 400 });
    }

    const { amount, payment_token } = validation.data;

    // 2. SERVER-SIDE PAYMENT VERIFICATION
    const isVerified = await verifyKhaltiPayment(payment_token, amount);
    if (!isVerified) {
      console.warn(`CRITICAL SECURITY ALERT: Failed wallet topup verification for User ${user.id}. Token: ${payment_token}`);
      return NextResponse.json({ msg: 'Payment verification failed. Please contact support.' }, { status: 400 });
    }

    // 3. Update Wallet Balance Atomically
    const updatedUser = await prisma.$transaction(async (tx) => {
      // Prevent duplicate processing of the same token
      const existingTx = await tx.walletTransaction.findFirst({
        where: { description: { contains: payment_token } }
      });
      
      if (existingTx) {
          throw new Error("Payment already processed.");
      }

      await tx.walletTransaction.create({
        data: {
          user_id: user.id,
          amount: amount,
          type: 'credit',
          description: `Wallet topup via Khalti [Token: ${payment_token}]`,
        }
      });

      return await tx.user.update({
        where: { id: user.id },
        data: { wallet_balance: { increment: amount } }
      });
    });

    return NextResponse.json({ 
        msg: 'Wallet topped up successfully', 
        balance: updatedUser.wallet_balance 
    });

  } catch (error: any) {
    console.error('Wallet Topup Error:', error);
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const transactions = await prisma.walletTransaction.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
      take: 20
    });

    return NextResponse.json(transactions);
  } catch (error: any) {
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}
