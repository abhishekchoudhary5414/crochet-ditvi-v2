import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get('orderNumber')?.trim();
  if (!orderNumber) return NextResponse.json({ error: 'Order number is required' }, { status: 400 });

  try {
    const order = await prisma.order.findFirst({
      where: {
        orderNumber: {
          equals: orderNumber,
          mode: 'insensitive',
        },
      },
      select: {
        orderNumber: true,
        paymentMethod: true,
        paymentStatus: true,
        shippingStatus: true,
        trackingNumber: true,
        trackingCourier: true,
        createdAt: true,
      },
    });
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    return NextResponse.json(
      { order },
      { headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Could not load order';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
