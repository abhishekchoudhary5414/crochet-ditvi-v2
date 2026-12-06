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
    const [shippingConfigRow, announcementRow, coupon] = await Promise.all([
      prisma.store_settings.findUnique({
        where: { setting_key: 'shipping_config' },
        select: { setting_value: true },
      }),
      prisma.store_settings.findUnique({
        where: { setting_key: 'announcement_config' },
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

    const shippingValue = shippingConfigRow?.setting_value as
      | Record<string, unknown>
      | null
      | undefined;
    const announcementValue = announcementRow?.setting_value as
      | Record<string, unknown>
      | null
      | undefined;

    const parsedThreshold = Number(shippingValue?.freeShippingThreshold);
    const freeThreshold = Number.isFinite(parsedThreshold) && parsedThreshold >= 0
      ? parsedThreshold
      : DEFAULTS.freeThreshold;

    const couponCode =
      typeof announcementValue?.couponCode === 'string'
        ? announcementValue.couponCode
        : coupon?.code ?? DEFAULTS.couponCode;

    const configuredDiscount = Number(announcementValue?.discountPct);
    const couponDiscount = Number.isFinite(configuredDiscount) && configuredDiscount > 0
      ? configuredDiscount
      : coupon
        ? coupon.discount_type === 'PERCENTAGE'
          ? Number(coupon.discount_value)
          : 0
        : DEFAULTS.discountPct;

    const announcements = Array.isArray(announcementValue?.announcements)
      ? announcementValue.announcements.filter((item): item is string => typeof item === 'string')
      : [];

    return NextResponse.json({
      freeThreshold: Number.isFinite(freeThreshold) ? freeThreshold : DEFAULTS.freeThreshold,
      couponCode,
      discountPct: Number.isFinite(couponDiscount) ? couponDiscount : DEFAULTS.discountPct,
      announcements,
    });
  } catch (error) {
    console.error('[api/announcements] failed to load', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}