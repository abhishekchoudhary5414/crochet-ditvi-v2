import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { parseAnalyticsRange } from '@/lib/analytics';

async function admin() {
  const token = (await cookies()).get('admin_token')?.value;
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026') as { role?: string };
    return decoded.role === 'ADMIN';
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  if (!(await admin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { start, end } = parseAnalyticsRange(new URL(req.url).searchParams);
    const events = await prisma.analyticsEvent.findMany({
      where: { is_conversion: true, occurred_at: { gte: start, lte: end } },
      orderBy: { occurred_at: 'asc' },
    });
    const visitors = await prisma.analyticsVisitor.count({
      where: { last_seen_at: { gte: start, lte: end } },
    });

    const byEvent = new Map<string, number>();
    const trend = new Map<string, { conversions: number; visitors: Set<string> }>();

    for (const event of events as any[]) {
      const eventName = event.eventName || event.event_name || 'Event';
      byEvent.set(eventName, (byEvent.get(eventName) || 0) + 1);

      const occurredAt = event.occurredAt || event.occurred_at;
      const date = new Date(occurredAt).toISOString().slice(0, 10);
      const row = trend.get(date) || { conversions: 0, visitors: new Set<string>() };
      row.conversions += 1;
      row.visitors.add(event.visitorId || event.visitor_id);
      trend.set(date, row);
    }

    const uniqueConverting = new Set((events as any[]).map((event) => event.visitorId || event.visitor_id)).size;

    return NextResponse.json({
      totalConversions: events.length,
      conversionRate: visitors ? (uniqueConverting / visitors) * 100 : 0,
      events: [...byEvent].map(([eventName, count]) => ({ eventName, count })).sort((a, b) => b.count - a.count),
      trend: [...trend].map(([date, row]) => ({ date, conversions: row.conversions, uniqueVisitors: row.visitors.size })),
    });
  } catch (error: unknown) {
    console.error('Conversion analytics load error:', error);
    return NextResponse.json({ error: 'Could not load conversions' }, { status: 400 });
  }
}
