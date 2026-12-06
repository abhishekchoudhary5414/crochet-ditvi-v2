import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { classifyDevice, classifyTrafficSource, isLikelyBot, parseBrowser, parseOperatingSystem } from '@/lib/analytics';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const contentLength = Number(req.headers.get('content-length') || 0);
    if (contentLength > 20_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });

    const ua = req.headers.get('user-agent') || '';
    if (isLikelyBot(ua)) return NextResponse.json({ tracked: false, reason: 'bot' }, { status: 200 });

    const body = await req.json();
    const anonymousVisitorId = String(body.anonymousVisitorId || '').trim().slice(0, 80);
    const sessionId = String(body.sessionId || '').trim().slice(0, 80);
    const pageUrl = String(body.pageUrl || '').trim().slice(0, 2000);
    const pagePath = String(body.pagePath || new URL(pageUrl || 'http://localhost').pathname).trim().slice(0, 500);
    const pageTitle = String(body.pageTitle || '').trim().slice(0, 300);
    const referrer = String(body.referrer || '').trim().slice(0, 2000);
    const landingPage = String(body.landingPage || pagePath).trim().slice(0, 500);

    if (!anonymousVisitorId || !sessionId || !pagePath) {
      return NextResponse.json({ error: 'Missing tracking identifiers' }, { status: 400 });
    }

    if (/^\/admin(?:\/|$)/.test(pagePath)) {
      return NextResponse.json({ tracked: false, reason: 'admin' }, { status: 200 });
    }

    const visitor = await prisma.analyticsVisitor.upsert({
      where: { anonymousVisitorId },
      create: { anonymousVisitorId, firstSeenAt: new Date(), lastSeenAt: new Date() },
      update: { lastSeenAt: new Date() },
    });

    let session = await prisma.analyticsSession.findUnique({ where: { sessionId } });
    if (!session) {
      const url = new URL(pageUrl || 'http://localhost');
      session = await prisma.analyticsSession.create({
        data: {
          visitorId: visitor.id,
          sessionId,
          landingPage,
          previousPage: String(body.previousPage || '').slice(0, 500) || null,
          referrer: referrer || null,
          trafficSource: classifyTrafficSource(referrer, body.utmSource, body.utmMedium),
          utmSource: body.utmSource ? String(body.utmSource).slice(0, 100) : null,
          utmMedium: body.utmMedium ? String(body.utmMedium).slice(0, 100) : null,
          utmCampaign: body.utmCampaign ? String(body.utmCampaign).slice(0, 100) : null,
          deviceType: classifyDevice(ua),
          browser: parseBrowser(ua),
          operatingSystem: parseOperatingSystem(ua),
          country: body.country ? String(body.country).slice(0, 100) : null,
          startedAt: new Date(),
          lastActivityAt: new Date(),
        },
      });
    } else {
      await prisma.analyticsSession.update({
        where: { id: session.id },
        data: { lastActivityAt: new Date(), endedAt: null },
      });
    }

    const engagementDuration = Math.max(0, Math.min(86400, Number(body.engagementDuration) || 0));
    const idempotencyKey = String(body.viewId || '').trim().slice(0, 160) || `${sessionId}:${pagePath}:${Date.now()}`;

    await prisma.analyticsPageView.upsert({
      where: { idempotencyKey },
      create: {
        visitorId: visitor.id,
        sessionId: session.id,
        pageUrl: pageUrl || pagePath,
        pagePath,
        pageTitle,
        referrer: referrer || null,
        engagementDuration,
        idempotencyKey,
      },
      update: { engagementDuration },
    });

    return NextResponse.json({ tracked: true, visitorId: visitor.id, sessionId: session.id });
  } catch (error: any) {
    console.error('Analytics track error:', error);
    return NextResponse.json({ error: 'Could not record analytics event' }, { status: 500 });
  }
}
