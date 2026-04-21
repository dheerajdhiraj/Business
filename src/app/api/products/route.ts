import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, checkRateLimit } from '@/lib/auth';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { ProductSchema } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
  if (!checkRateLimit(ip, 20)) {
    return NextResponse.json({ msg: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ msg: 'Unauthorized' }, { status: 401 });

    const user = await getAuthUser(token);
    if (!user || user.role !== 'wholesaler') {
      return NextResponse.json({ msg: 'Unauthorized. Wholesalers only.' }, { status: 401 });
    }

    const formData = await request.formData();
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const basePrice = formData.get('basePrice');
    const stock = formData.get('stock');
    const image = formData.get('image') as File;

    // 1. Zod Validation
    const validation = ProductSchema.safeParse({ name, description, category, basePrice, stock });
    if (!validation.success) {
      return NextResponse.json({ msg: 'Invalid product data', errors: validation.error.flatten().fieldErrors }, { status: 400 });
    }

    if (!image) return NextResponse.json({ msg: 'Product image is required' }, { status: 400 });

    // 2. File Security: Check size/type
    if (image.size > 5 * 1024 * 1024) {
      return NextResponse.json({ msg: 'Image too large (max 5MB)' }, { status: 400 });
    }
    if (!image.type.startsWith('image/')) {
      return NextResponse.json({ msg: 'Invalid file type' }, { status: 400 });
    }

    // 3. Cloudinary Upload
    const image_url = await uploadToCloudinary(image);
    if (!image_url) {
      return NextResponse.json({ msg: 'Cloudinary upload failed' }, { status: 500 });
    }

    // 4. Create Product
    const product = await prisma.product.create({
      data: {
        name: validation.data.name,
        description: validation.data.description ?? null,
        category: validation.data.category,
        base_price: validation.data.basePrice,
        quantity: validation.data.stock,
        images: [image_url],
        wholesaler_id: user.id,
      },
    });

    return NextResponse.json({ ...product, image_url: image_url }, { status: 201 });
  } catch (error: any) {
    console.error('Product Creation Error:', error);
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const wholesalerId = searchParams.get('wholesalerId');

    const where: any = {};
    if (category) where.category = category;
    if (wholesalerId) where.wholesaler_id = wholesalerId;

    const products = await prisma.product.findMany({
      where,
      include: {
        wholesaler: {
          select: { name: true, phone: true, address: true }
        }
      },
      orderBy: { created_at: 'desc' }
    });
    const mappedProducts = products.map((p: any) => ({
      ...p,
      image_url: Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : null,
    }));

    return NextResponse.json(mappedProducts);
  } catch (error: any) {
    return NextResponse.json({ msg: error.message }, { status: 500 });
  }
}
