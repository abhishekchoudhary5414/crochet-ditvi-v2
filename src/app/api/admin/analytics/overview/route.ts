import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { parseAnalyticsRange, percentageChange } from '@/lib/analytics';

async function isAdmin() {
  const token = (await cookies()).get('admin_token')?.value;
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026') as any;
    return decoded.role === 'ADMIN';
  } catch { return false; }
}

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { start, end, previousStart, previousEnd } = parseAnalyticsRange(new URL(req.url).searchParams);

    const [visitors, previousVisitors, pageViews, previousPageViews, sessions, previousSessions, conversions, previousConversions] = await Promise.all([
      prisma.analyticsVisitor.count({ where: { last_seen_at: { gte: start, lte: end } } }),
      prisma.analyticsVisitor.count({ where: { last_seen_at: { gte: previousStart, lte: previousEnd } } }),
      prisma.analyticsPageView.count({ where: { viewed_at: { gte: start, lte: end } } }),
      prisma.analyticsPageView.count({ where: { viewed_at: { gte: previousStart, lte: previousEnd } } }),
      prisma.analyticsSession.findMany({ where: { started_at: { gte: start, lte: end } }, select: { id: true } }),
      prisma.analyticsSession.findMany({ where: { started_at: { gte: previousStart, lte: previousEnd } }, select: { id: true } }),
      prisma.analyticsEvent.findMany({ where: { is_conversion: true, occurred_at: { gte: start, lte: end } }, select: { visitor_id: true } }),
      prisma.analyticsEvent.findMany({ where: { is_conversion: true, occurred_at: { gte: previousStart, lte: previousEnd } }, select: { visitor_id: true } }),
    ]);

    const currentSessionIds = sessions.map((s: any) => s.id);
    const currentViews = currentSessionIds.length
      ? await prisma.analyticsPageView.findMany({ where: { session_id: { in: currentSessionIds } }, select: { session_id: true } })
      : [];
    const currentViewCounts = new Map<string, number>();
    for (const view of currentViews as any[]) {
      const sessionId = view.session_id || view.sessionId;
      currentViewCounts.set(sessionId, (currentViewCounts.get(sessionId) || 0) + 1);
    }
    const bounceSessions = [...currentViewCounts.values()].filter((count) => count === 1).length;
    const bounceRate = sessions.length ? (bounceSessions / sessions.length) * 100 : 0;
    const convertingVisitors = new Set(conversions.map((event: any) => event.visitorId)).size;
    const conversionRate = visitors ? (convertingVisitors / visitors) * 100 : 0;

    const previousSessionIds = previousSessions.map((s: any) => s.id);
    const previousViews = previousSessionIds.length
      ? await prisma.analyticsPageView.findMany({ where: { session_id: { in: previousSessionIds } }, select: { session_id: true } })
      : [];
    const previousViewCounts = new Map<string, number>();
    for (const view of previousViews as any[]) {
      const sessionId = view.session_id || view.sessionId;
      previousViewCounts.set(sessionId, (previousViewCounts.get(sessionId) || 0) + 1);
    }
    const previousBounceCount = [...previousViewCounts.values()].filter((count) => count === 1).length;

    const trend = {
      visitors: percentageChange(visitors, previousVisitors),
      pageViews: percentageChange(pageViews, previousPageViews),
      uniqueVisitors: percentageChange(visitors, previousVisitors),
      pagesPerVisit: percentageChange(sessions.length ? pageViews / sessions.length : 0, previousSessions.length ? previousPageViews / previousSessions.length : 0),
      bounceRate: percentageChange(bounceRate, previousSessions.length ? (previousBounceCount / previousSessions.length) * 100 : 0),
      conversionRate: percentageChange(conversionRate, previousVisitors ? (new Set(previousConversions.map((event: any) => event.visitorId)).size / previousVisitors) * 100 : 0),
    };

    const dailyMap = new Map<string, { visitors: Set<string>; pageViews: number; conversions: number }>();
    const dayRows = await prisma.$queryRawUnsafe<Array<{ day: Date; unique_visitors: bigint; page_views: bigint; conversions: bigint }>>(
      `SELECT d.day,
        (SELECT count(DISTINCT pv.visitor_id) FROM analytics_page_views pv WHERE pv.viewed_at >= d.day AND pv.viewed_at < d.day + INTERVAL '1 day' AND pv.viewed_at >= $1::timestamptz AND pv.viewed_at <= $2::timestamptz) AS unique_visitors,
        (SELECT count(*) FROM analytics_page_views pv WHERE pv.viewed_at >= d.day AND pv.viewed_at < d.day + INTERVAL '1 day') AS page_views,
        (SELECT count(*) FROM analytics_events ae WHERE ae.is_conversion = true AND ae.occurred_at >= d.day AND ae.occurred_at < d.day + INTERVAL '1 day') AS conversions
      FROM generate_series(date_trunc('day', $1::timestamptz), date_trunc('day', $2::timestamptz), INTERVAL '1 day') d(day)
      ORDER BY d.day`, start, end
    ).catch(() => [] as any);

    const trendSeries = dayRows.map((row: any) => ({
      date: new Date(row.day).toISOString().slice(0, 10),
      visitors: Number(row.unique_visitors || 0),
      pageViews: Number(row.page_views || 0),
      conversions: Number(row.conversions || 0),
    }));

    return NextResponse.json({
      range: { start: start.toISOString(), end: end.toISOString() },
      summary: {
        totalVisitors: visitors,
        uniqueVisitors: visitors,
        totalPageViews: pageViews,
        pagesPerVisit: sessions.length ? pageViews / sessions.length : 0,
        bounceRate,
        conversions: conversions.length,
        conversionRate,
      },
      comparison: trend,
      trendSeries,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Could not load analytics' }, { status: 400 });
  }
}
