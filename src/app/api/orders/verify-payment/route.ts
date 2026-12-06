import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { sendOrderConfirmationEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!orderId || !razorpayOrderId || !razorpayPaymentId) {
      return NextResponse.json({ error: 'Missing payment verification details' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Verify cryptographic signature if live secret is available, or allow mock simulator
    const isMock = razorpayOrderId.startsWith('order_sim_') || process.env.RAZORPAY_SECRET_KEY_ID?.includes('placeholder');
    let isValid = false;

    if (isMock) {
      isValid = true;
    } else {
      isValid = verifyRazorpaySignature({
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      });
    }

    if (!isValid) {
      await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: 'FAILED' },
      });
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    // Atomically claim the PENDING-to-PAID transition to avoid duplicate emails/restock.
    const paidTransition = await prisma.order.updateMany({
      where: { id: orderId, paymentStatus: 'PENDING' },
      data: {
        paymentStatus: 'PAID',
        razorpayPaymentId,
        razorpaySignature,
        shippingStatus: 'PROCESSING',
      },
    });

    if (paidTransition.count === 0) {
      const alreadyPaid = await prisma.order.findUnique({ where: { id: orderId } });
      return NextResponse.json({
        success: alreadyPaid?.paymentStatus === 'PAID',
        message: alreadyPaid?.paymentStatus === 'PAID' ? 'Payment already verified' : 'Payment could not be confirmed',
        order: alreadyPaid,
      }, { status: alreadyPaid?.paymentStatus === 'PAID' ? 200 : 409 });
    }

    const updatedOrder = await prisma.order.findUnique({ where: { id: orderId } });

    // Reduce stock quantities and send confirmation exactly once after successful verification.
    for (const item of order.orderItems) {
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stockQuantity: { decrement: item.quantity },
        },
      });
    }

    await sendOrderConfirmationEmail({
      to: order.customerEmail,
      customerName: order.customerName,
      orderNumber: order.orderNumber,
      totalAmount: Number(order.totalAmount),
      items: order.orderItems.map((item: any) => ({
        name: item.productName,
        quantity: item.quantity,
        price: Number(item.unitPrice),
      })),
      paymentMethod: order.paymentMethod,
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully',
      order: updatedOrder,
    });
  } catch (error: any) {
    console.error('Payment verification error:', error);
    return NextResponse.json({ error: error.message || 'Payment verification failed' }, { status: 500 });
  }
}
