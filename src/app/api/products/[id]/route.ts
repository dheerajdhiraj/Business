import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

// PUT /api/products/:id — Update product (Wholesaler only, owns the product)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user || user.role !== 'wholesaler') {
      return NextResponse.json({ msg: 'Forbidden. Wholesalers only.' }, { status: 403 });
    }

    const { id } = await params;

    // Verify ownership
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ msg: 'Product not found' }, { status: 404 });
    if (existing.wholesaler_id !== user.id) {
      return NextResponse.json({ msg: 'Forbidden. You do not own this product.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, category, base_price, quantity } = body;

    // Validate
    if (base_price !== undefined && parseFloat(base_price) <= 0) {
      return NextResponse.json({ msg: 'Price must be positive' }, { status: 400 });
    }
    if (quantity !== undefined && parseInt(quantity) < 0) {
      return NextResponse.json({ msg: 'Stock cannot be negative' }, { status: 400 });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(description !== undefined && { description }),
        ...(category && { category }),
        ...(base_price !== undefined && { base_price: parseFloat(base_price) }),
        ...(quantity !== undefined && { quantity: parseInt(quantity) }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('Product Update Error:', error);
    return NextResponse.json({ msg: error.message || 'Server error' }, { status: 500 });
  }
}

// DELETE /api/products/:id — Delete product (Wholesaler only, owns the product)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user || user.role !== 'wholesaler') {
      return NextResponse.json({ msg: 'Forbidden. Wholesalers only.' }, { status: 403 });
    }

    const { id } = await params;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ msg: 'Product not found' }, { status: 404 });
    if (existing.wholesaler_id !== user.id) {
      return NextResponse.json({ msg: 'Forbidden. You do not own this product.' }, { status: 403 });
    }

    await prisma.product.delete({ where: { id } });

    return NextResponse.json({ success: true, msg: 'Product deleted successfully' });
  } catch (error: any) {
    console.error('Product Delete Error:', error);
    return NextResponse.json({ msg: error.message || 'Server error' }, { status: 500 });
  }
}
