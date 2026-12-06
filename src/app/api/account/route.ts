import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_token')?.value;
  if (!token) return null;

  try {
    const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
    const decoded = jwt.verify(token, secret) as { userId?: string };
    return decoded.userId || null;
  } catch {
    return null;
  }
}

export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    const response = NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    response.cookies.delete('customer_token');
    return response;
  }

  try {
    // 1. Fetch user profile & addresses with selected fields
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        created_at: true,
        addresses: {
          select: {
            id: true,
            full_name: true,
            phone: true,
            address_line1: true,
            address_line2: true,
            landmark: true,
            city: true,
            state: true,
            pincode: true,
            is_default: true,
          },
          orderBy: [{ is_default: 'desc' }, { created_at: 'desc' }],
        },
      },
    });

    if (!user) {
      const response = NextResponse.json({ error: 'Account not found' }, { status: 404 });
      response.cookies.delete('customer_token');
      return response;
    }

    // 2. Fetch recent orders directly by indexed userId & lean fields
    const orders = await prisma.order.findMany({
      where: {
        OR: [{ user_id: userId }, { customer_email: user.email }],
      },
      select: {
        id: true,
        order_number: true,
        total_amount: true,
        status: true,
        created_at: true,
        order_items: {
          select: {
            id: true,
            product_id: true,
            quantity: true,
            products: {
              select: {
                id: true,
                name: true,
                primary_image_url: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 15,
    });

    const response = NextResponse.json({ user, orders });
    response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Could not load account' }, { status: 500 });
  }
}
