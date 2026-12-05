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
      prisma.shippingConfig.findFirst({
        select: { freeShippingThreshold: true },
      }),
      prisma.coupon.findFirst({
        where: {
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { discountPct: 'desc' },
        select: { code: true, discountPct: true },
      }),
    ]);

    return NextResponse.json({
      freeThreshold: Number(shipping?.freeShippingThreshold ?? DEFAULTS.freeThreshold),
      couponCode: coupon?.code ?? DEFAULTS.couponCode,
      discountPct: coupon?.discountPct ?? DEFAULTS.discountPct,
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