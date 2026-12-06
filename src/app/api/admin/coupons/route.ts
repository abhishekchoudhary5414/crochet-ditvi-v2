import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { code: 'asc' },
    });
    const normalized = coupons.map((coupon: any) => ({
      ...coupon,
      discountPct: Number(coupon.discount_value ?? coupon.discountValue ?? 0),
      minOrderValue: Number(coupon.minimum_order_amount ?? coupon.minimumOrderAmount ?? 0),
      maxDiscount: (coupon.maximum_discount ?? coupon.maximumDiscount) == null
        ? null
        : Number(coupon.maximum_discount ?? coupon.maximumDiscount),
      isActive: coupon.is_active !== false,
      expiresAt: coupon.expires_at,
    }));
    return NextResponse.json({ coupons: normalized });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch coupons' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || '').trim().toUpperCase();
    const discountPct = Number(body.discountPct);
    const minOrderValue = Number(body.minOrderValue ?? 0);
    const maxDiscount = body.maxDiscount !== undefined && body.maxDiscount !== '' && body.maxDiscount !== null
      ? Number(body.maxDiscount)
      : null;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    if (!code || code.length < 3) {
      return NextResponse.json({ error: 'Coupon code must be at least 3 characters' }, { status: 400 });
    }
    if (Number.isNaN(discountPct) || discountPct <= 0 || discountPct > 90) {
      return NextResponse.json({ error: 'Discount percentage must be between 1 and 90' }, { status: 400 });
    }

    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json({ error: `Coupon "${code}" already exists` }, { status: 409 });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        discount_type: 'PERCENTAGE',
        discount_value: discountPct,
        minimum_order_amount: Number.isNaN(minOrderValue) ? 0 : minOrderValue,
        maximum_discount: maxDiscount,
        is_active: isActive,
        expires_at: expiresAt,
      },
    });

    const normalizedCoupon = {
      ...coupon,
      discountPct: Number(coupon.discount_value ?? coupon.discountValue ?? 0),
      minOrderValue: Number(coupon.minimum_order_amount ?? coupon.minimumOrderAmount ?? 0),
      maxDiscount: (coupon.maximum_discount ?? coupon.maximumDiscount) == null
        ? null
        : Number(coupon.maximum_discount ?? coupon.maximumDiscount),
      isActive: coupon.is_active !== false,
      expiresAt: coupon.expires_at,
    };

    return NextResponse.json({ coupon: normalizedCoupon }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create coupon' }, { status: 500 });
  }
}
