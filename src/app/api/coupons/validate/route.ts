import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const now = new Date();
    const activeCoupons = await prisma.coupon.findMany({
      where: {
        is_active: true,
        OR: [{ expires_at: null }, { expires_at: { gt: now } }],
      },
      orderBy: { discount_value: 'desc' },
    });

    const preferred =
      activeCoupons.find((c: any) => c.code === 'WELCOME10') ||
      activeCoupons.find((c: any) => c.code === 'Ditvi Crochet10') ||
      activeCoupons[0] ||
      null;

    return NextResponse.json({
      offer: preferred
        ? {
            code: preferred.code,
            discountPct: Number(preferred.discount_value ?? preferred.discountValue ?? 0),
            minOrderValue: Number(preferred.minimum_order_amount ?? preferred.minimumOrderAmount ?? 0),
            maxDiscount: (preferred.maximum_discount ?? preferred.maximumDiscount) == null
              ? null
              : Number(preferred.maximum_discount ?? preferred.maximumDiscount),
          }
        : null,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load offer' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || '').trim().toUpperCase();
    const subtotal = Number(body.subtotal || 0);

    if (!code) {
      return NextResponse.json({ error: 'Please enter a coupon code' }, { status: 400 });
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const isActive = coupon?.is_active ?? coupon?.isActive;
    if (!coupon || isActive !== true) {
      return NextResponse.json({ error: 'Invalid or inactive coupon code' }, { status: 404 });
    }

    const expiresAt = coupon.expires_at ?? coupon.expiresAt;
    if (expiresAt && expiresAt < new Date()) {
      return NextResponse.json({ error: 'This coupon has expired' }, { status: 400 });
    }

    const discountPct = Number(coupon.discount_value ?? coupon.discountValue ?? 0);
    const minOrderValue = Number(coupon.minimum_order_amount ?? coupon.minimumOrderAmount ?? 0);
    const maximumDiscount = coupon.maximum_discount ?? coupon.maximumDiscount;
    const maxDiscount = maximumDiscount == null ? null : Number(maximumDiscount);

    if (subtotal < minOrderValue) {
      return NextResponse.json(
        { error: `Minimum order value of ₹${minOrderValue} required for ${coupon.code}` },
        { status: 400 }
      );
    }

    const discountType = coupon.discount_type ?? coupon.discountType;
    let discountAmount = discountType === 'FIXED'
      ? discountPct
      : Math.round((subtotal * discountPct) / 100);
    if (maxDiscount !== null && discountAmount > maxDiscount) {
      discountAmount = Math.round(maxDiscount);
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        code: coupon.code,
        discountPct,
        minOrderValue,
        maxDiscount,
      },
      discountAmount,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to validate coupon' }, { status: 500 });
  }
}
