import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getRazorpayClient } from '@/lib/razorpay';
import { calculateShippingAndTax, isValidIndianMobile, isValidIndianPinCode } from '@/lib/india-localization';
import { computeUnitPrice } from '@/lib/cart-pricing';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { reserveOrderItems } from '@/lib/inventory';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      customerName,
      customerEmail,
      customerPhone,
      flatBuilding,
      streetArea,
      landmark,
      city,
      state,
      pinCode,
      paymentMethod,
      items,
      couponCode,
    } = body;

    if (!customerName || !customerEmail || !customerPhone) {
      return NextResponse.json({ error: 'Customer contact information is incomplete' }, { status: 400 });
    }

    if (!isValidIndianMobile(customerPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit Indian mobile number (+91)' },
        { status: 400 }
      );
    }

    if (!isValidIndianPinCode(pinCode)) {
      return NextResponse.json(
        { error: 'Please enter a valid 6-digit Indian PIN code' },
        { status: 400 }
      );
    }

    if (!flatBuilding || !streetArea || !city || !state) {
      return NextResponse.json({ error: 'Complete delivery address is required' }, { status: 400 });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // Server-side calculation & stock check
    const productIds = items.map((i: any) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    let subtotal = 0;
    const orderItemsData: any[] = [];
    const emailItems: Array<{ name: string; quantity: number; price: number }> = [];

    for (const item of items) {
      const prod = dbProducts.find((p: any) => p.id === item.productId);
      if (!prod) {
        return NextResponse.json({ error: `Product not found` }, { status: 400 });
      }
      if (!prod.inStock || prod.stockQuantity < item.quantity) {
        return NextResponse.json(
          { error: `Sorry, "${prod.name}" is currently low in stock` },
          { status: 400 }
        );
      }
      const unitPrice = computeUnitPrice(prod, item.tier, Boolean(item.ritual), Boolean(item.giftWrap));
      const itemTotal = unitPrice * item.quantity;
      subtotal += itemTotal;
      orderItemsData.push({
        product_id: prod.id,
        product_name: prod.name,
        product_sku: prod.sku,
        quantity: item.quantity,
        unit_price: unitPrice,
        gift_wrap: Boolean(item.giftWrap),
        gift_wrap_price: item.giftWrap ? Number(prod.giftWrapPrice || 0) : 0,
        colors: item.color ? [item.color] : [],
        personal_note: [
          item.wristSize ? `Size: ${item.wristSize}` : null,
          item.color ? `Colour: ${item.color}` : null,
        ].filter(Boolean).join(' · ') || null,
        discount_amount: 0,
        tax_amount: 0,
        total_price: itemTotal,
      });
      emailItems.push({
        name: prod.name,
        quantity: item.quantity,
        price: unitPrice,
      });
    }

    // Shipping config
    const shippingConfig = await prisma.store_settings.findUnique({
      where: { setting_key: 'shipping_config' },
    });
    const shippingValue =
      (shippingConfig?.setting_value as Record<string, unknown> | null) ?? {};
    const freeShippingThreshold = Number(shippingValue.freeShippingThreshold ?? 999);
    const flatRate = Number(shippingValue.flatRate ?? 79);
    const codFee = Number(shippingValue.codFee ?? 49);
    const codEnabled = shippingValue.codEnabled !== false;
    const gstPercentage = Number(shippingValue.gstPercentage ?? 18);

    if (paymentMethod === 'COD' && !codEnabled) {
      return NextResponse.json({ error: 'Cash on Delivery is currently disabled' }, { status: 400 });
    }

    // Coupon verification
    let discountAmount = 0;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.toUpperCase() },
      });
      const notExpired = !(coupon?.expires_at ?? coupon?.expiresAt) || (coupon.expires_at ?? coupon.expiresAt) > new Date();
      const isActive = coupon?.is_active ?? coupon?.isActive;
      const minOrderValue = Number(coupon?.minimum_order_amount ?? coupon?.minimumOrderAmount ?? 0);
      const discountPct = Number(coupon?.discount_value ?? coupon?.discountValue ?? 0);
      const maxDiscountValue = coupon?.maximum_discount ?? coupon?.maximumDiscount;
      if (coupon && isActive && notExpired && subtotal >= minOrderValue) {
        discountAmount = Math.round((subtotal * discountPct) / 100);
        if (maxDiscountValue != null && discountAmount > Number(maxDiscountValue)) {
          discountAmount = Math.round(Number(maxDiscountValue));
        }
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const calc = calculateShippingAndTax({
      subtotal: discountedSubtotal,
      paymentMethod,
      flatRate,
      freeShippingThreshold,
      codFee,
      gstPercentage,
    });

    const orderNumber = `Ditvi Crochet-IN-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    let razorpayOrderId: string | null = null;
    let paymentStatus = 'PENDING';

    if (paymentMethod === 'RAZORPAY') {
      const rzp = getRazorpayClient();
      if (rzp) {
        const rzpOrder = await rzp.orders.create({
          amount: Math.round(calc.total * 100),
          currency: 'INR',
          receipt: orderNumber,
          notes: {
            customerName,
            customerPhone,
            pinCode,
          },
        });
        razorpayOrderId = rzpOrder.id;
      } else {
        razorpayOrderId = `order_sim_${Date.now()}`;
      }
    }

    const order = await prisma.$transaction(async (tx: any) => {
      const created = await tx.order.create({
        data: {
          order_number: orderNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          shipping_address: {
            flatBuilding,
            streetArea,
            landmark: landmark || null,
            city,
            state,
            pinCode,
            phone: customerPhone,
            name: customerName,
          },
          billing_address: {
            flatBuilding,
            streetArea,
            landmark: landmark || null,
            city,
            state,
            pinCode,
            phone: customerPhone,
            name: customerName,
          },
          subtotal,
          discount_amount: discountAmount,
          coupon_code: couponCode ? couponCode.toUpperCase() : null,
          shipping_amount: calc.shippingFee,
          tax_amount: calc.taxAmount,
          total_amount: calc.total,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          razorpay_order_id: razorpayOrderId,
          status: 'PROCESSING',
          order_items: {
            create: orderItemsData,
          },
        },
      });

      await reserveOrderItems(tx, created.id);

      return created;
    });

    // Send confirmation email asynchronously (Requirement 9)
    // COD is confirmed at order creation. Razorpay confirmation is sent after successful payment verification/webhook.
    if (paymentMethod === 'COD') {
      sendOrderConfirmationEmail({
        to: customerEmail,
        customerName,
        orderNumber,
        totalAmount: calc.total,
        items: emailItems,
        paymentMethod,
      }).catch(console.error);
    }

    return NextResponse.json({
      success: true,
      order,
      razorpay: {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_live_RycgNUibMa94PO',
        orderId: razorpayOrderId,
        amount: Math.round(calc.total * 100),
        currency: 'INR',
        name: 'Ditvi Crochet',
        description: `Order ${orderNumber} - Crochet Creations`,
      },
    });
  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process order' }, { status: 500 });
  }
}
