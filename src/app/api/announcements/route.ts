import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Rebuild the cached response at most once every 5 minutes, so the database
// is not hit on every page view and coupon expiry is still checked regularly.
export const revalidate = 300;

const DEFAULTS = {
  freeThreshold: 399,
  couponCode: 'DITVICROCHET10',
  discountPct: 10,
} as const;

export async function GET() {
  try {
    const [shipping, coupon] = await Promise.all([
      prisma.store_settings.findFirst({
        where: { setting_key: 'freeShippingThreshold' },
        select: { setting_value: true },
      }),
      prisma.coupons.findFirst({
        where: {
          is_active: true,
          AND: [
            { OR: [{ starts_at: null }, { starts_at: { lte: new Date() } }] },
            { OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] },
          ],
        },
        orderBy: { discount_value: 'desc' },
        select: { code: true, discount_type: true, discount_value: true },
      }),
    ]);

    const shippingValue = shipping?.setting_value;
    const freeThreshold =
      typeof shippingValue === 'number'
        ? shippingValue
        : shippingValue && typeof shippingValue === 'object' && 'value' in shippingValue
          ? Number((shippingValue as { value: unknown }).value)
          : DEFAULTS.freeThreshold;

    const couponDiscount = coupon
      ? coupon.discount_type === 'PERCENTAGE'
        ? Number(coupon.discount_value)
        : 0
      : DEFAULTS.discountPct;

    return NextResponse.json({
      freeThreshold: Number.isFinite(freeThreshold) ? freeThreshold : DEFAULTS.freeThreshold,
      couponCode: coupon?.code ?? DEFAULTS.couponCode,
      discountPct: Number.isFinite(couponDiscount) ? couponDiscount : DEFAULTS.discountPct,
      // Copy and icons live in AnnouncementBar, which builds the crochet
      // messages from the values above. An empty array keeps those defaults.
      announcements: [],
    });
  } catch (error) {
    console.error('[api/announcements] failed to load', error);
    // Non-2xx responses are not cached, and the component keeps its defaults.
    return NextResponse.json({ success: false }, { status: 500 });
  }
}