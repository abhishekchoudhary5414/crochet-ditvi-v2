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
        order_number: {
          equals: orderNumber,
          mode: 'insensitive',
        },
      },
      select: {
        order_number: true,
        payment_method: true,
        payment_status: true,
        status: true,
        tracking_number: true,
        shipping_provider: true,
        created_at: true,
      },
    });
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const normalizedOrder = {
      orderNumber: order.orderNumber,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      shippingStatus: order.shippingStatus,
      trackingNumber: order.trackingNumber,
      trackingCourier: order.trackingCourier,
      createdAt: order.createdAt,
    };

    return NextResponse.json(
      { order: normalizedOrder },
      { headers: { 'Cache-Control': 'private, no-store, max-age=0' } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Could not load order';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
