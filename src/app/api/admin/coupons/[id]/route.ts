import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const data: Record<string, any> = {};
    if (body.code !== undefined) data.code = String(body.code).trim().toUpperCase();
    if (body.discountPct !== undefined) {
      data.discount_type = 'PERCENTAGE';
      data.discount_value = Number(body.discountPct);
    }
    if (body.minOrderValue !== undefined) data.minimum_order_amount = Number(body.minOrderValue);
    if (body.maxDiscount !== undefined) {
      data.maximum_discount =
        body.maxDiscount === null || body.maxDiscount === '' ? null : Number(body.maxDiscount);
    }
    if (body.isActive !== undefined) data.is_active = Boolean(body.isActive);
    if (body.expiresAt !== undefined) {
      data.expires_at = body.expiresAt ? new Date(body.expiresAt) : null;
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data,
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

    return NextResponse.json({ coupon: normalizedCoupon });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update coupon' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.coupon.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete coupon' }, { status: 500 });
  }
}
