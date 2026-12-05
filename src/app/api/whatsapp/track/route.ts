import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { source = 'floating_button', referrer, pageUrl } = body;

    // Validate input
    if (typeof source !== 'string' || (referrer && typeof referrer !== 'string') || (pageUrl && typeof pageUrl !== 'string')) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    const track = await prisma.whatsapp_clicks.create({
      data: {
        source: String(source),
        referrer: referrer ? String(referrer) : null,
        page_url: pageUrl ? String(pageUrl) : null,
      },
    });

    return NextResponse.json({ success: true, id: track.id });
  } catch (error: any) {
    console.error('CRITICAL: Error tracking WhatsApp click:', error?.message || error);
    return NextResponse.json({ error: error?.message || 'Failed to record click' }, { status: 500 });
  }
}
