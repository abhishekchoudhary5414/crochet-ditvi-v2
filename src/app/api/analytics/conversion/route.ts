import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLikelyBot } from '@/lib/analytics';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (isLikelyBot(ua)) return NextResponse.json({ tracked: false, reason: 'bot' }, { status: 200 });

    const body = await req.json();
    const eventName = String(body.eventName || '').trim().slice(0, 100);
    const anonymousVisitorId = String(body.anonymousVisitorId || '').trim().slice(0, 80);
    const sessionId = String(body.sessionId || '').trim().slice(0, 80);
    const pagePath = String(body.pagePath || '/').trim().slice(0, 500);
    if (!eventName || !anonymousVisitorId || !sessionId) {
      return NextResponse.json({ error: 'Missing conversion identifiers' }, { status: 400 });
    }

    const visitor = await prisma.analyticsVisitor.findUnique({ where: { anonymousVisitorId } });
    const session = await prisma.analyticsSession.findUnique({ where: { sessionId } });
    if (!visitor || !session || session.visitorId !== visitor.id) {
      return NextResponse.json({ error: 'Unknown analytics session' }, { status: 404 });
    }

    const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 160);
    if (idempotencyKey) {
      const existing = await prisma.analyticsEvent.findUnique({ where: { idempotencyKey } });
      if (existing) return NextResponse.json({ tracked: true, duplicate: true, eventId: existing.id });
    }

    const event = await prisma.analyticsEvent.create({
      data: {
        visitorId: visitor.id,
        sessionId: session.id,
        eventName,
        pagePath,
        eventData: body.eventData && typeof body.eventData === 'object' ? body.eventData : null,
        isConversion: body.isConversion !== false,
        idempotencyKey: idempotencyKey || null,
      },
    });

    await prisma.analyticsVisitor.update({ where: { id: visitor.id }, data: { lastSeenAt: new Date() } });
    await prisma.analyticsSession.update({ where: { id: session.id }, data: { lastActivityAt: new Date() } });

    return NextResponse.json({ tracked: true, eventId: event.id });
  } catch (error: any) {
    if (String(error?.message || '').includes('Unique constraint')) {
      return NextResponse.json({ tracked: true, duplicate: true });
    }
    console.error('Analytics conversion error:', error);
    return NextResponse.json({ error: 'Could not record conversion event' }, { status: 500 });
  }
}
