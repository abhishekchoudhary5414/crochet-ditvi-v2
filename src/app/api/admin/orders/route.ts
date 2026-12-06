import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOrderStatusEmail } from '@/lib/email';
import { recordStatusSale, recordStatusRelease } from '@/lib/inventory';

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
        order_items: {
          include: { products: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ orders });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH function to handle updates for order fulfillment status and tracking details
export async function PATCH(req: Request) {
  try {
    const { orderId, shippingStatus, trackingNumber, trackingCourier, paymentStatus } = await req.json();
    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const validStatuses = [
      'PROCESSING',
      'PACKED',
      'DISPATCHED',
      'SHIPPED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
      'REFUNDED',
    ];
    if (shippingStatus && !validStatuses.includes(shippingStatus)) {
      return NextResponse.json({ error: 'Invalid delivery status' }, { status: 400 });
    }

    const validPaymentStatuses = ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED'];
    if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
      return NextResponse.json({ error: 'Invalid payment status' }, { status: 400 });
    }

    // Auto synchronize paymentStatus if order is marked CANCELLED
    let newPaymentStatus = paymentStatus;
    if (shippingStatus === 'CANCELLED' && (!paymentStatus || paymentStatus === 'PENDING')) {
      newPaymentStatus = 'CANCELLED';
    }

    const order = await prisma.$transaction(async (tx: any) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          ...(shippingStatus ? { status: shippingStatus } : {}),
          ...(newPaymentStatus ? { payment_status: newPaymentStatus } : {}),
          ...(trackingNumber ? { tracking_number: trackingNumber.trim() } : {}),
          ...(trackingCourier ? { shipping_provider: trackingCourier.trim() } : {}),
        },
      });

      if (shippingStatus === 'DELIVERED' && existing.shippingStatus !== 'DELIVERED') {
        await recordStatusSale(tx, orderId);
      }
      if ((shippingStatus === 'CANCELLED' || shippingStatus === 'REFUNDED') && existing.shippingStatus !== shippingStatus) {
        await recordStatusRelease(tx, orderId, shippingStatus === 'CANCELLED' ? 'CANCELLATION' : 'RELEASE', `Inventory released by ${shippingStatus.toLowerCase()} status`);
      }
      return updated;
    });

    if (shippingStatus && existing.shippingStatus !== shippingStatus) {
      try {
        await sendOrderStatusEmail({
          to: order.customerEmail,
          customerName: order.customerName,
          orderNumber: order.orderNumber,
          status: shippingStatus,
          trackingNumber: order.trackingNumber,
          trackingCourier: order.trackingCourier,
          amount: order.totalAmount,
        });
      } catch (mailErr) {
        console.warn('Could not send status email:', mailErr);
      }
    }

    const message = shippingStatus
      ? `Status updated to ${shippingStatus.replaceAll('_', ' ')}`
      : 'Order updated successfully';
    return NextResponse.json({ success: true, order, message });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Could not update order status' }, { status: 500 });
  }
}
