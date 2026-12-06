import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { parseAnalyticsRange } from '@/lib/analytics';

async function isAdmin() {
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
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const url = new URL(req.url);
    const { start, end } = parseAnalyticsRange(url.searchParams);
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 10)));
    const search = (url.searchParams.get('search') || '').toLowerCase().trim();

    const visitors = await prisma.analyticsVisitor.findMany({
      where: {
        last_seen_at: { gte: start, lte: end },
        ...(search ? { anonymous_visitor_id: { contains: search, mode: 'insensitive' } } : {}),
      },
      include: {
        analytics_sessions: { orderBy: { started_at: 'asc' } },
        analytics_page_views: { orderBy: { viewed_at: 'desc' } },
        analytics_events: { orderBy: { occurred_at: 'desc' } },
      },
      orderBy: { last_seen_at: 'desc' },
    });

    const rows = (visitors as any[]).map((visitor) => {
      const pageViews = visitor.analyticsPageViews || visitor.analytics_page_views || [];
      const sessions = visitor.analyticsSessions || visitor.analytics_sessions || [];

      const counts = new Map<string, number>();
      for (const view of pageViews) {
        const path = view.pagePath || view.page_path || '/';
        counts.set(path, (counts.get(path) || 0) + 1);
      }

      const mostVisited = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '/';
      const latestSession = sessions[sessions.length - 1];

      return {
        id: visitor.id,
        anonymousVisitorId: visitor.anonymousVisitorId || visitor.anonymousVisitor_id,
        firstVisit: visitor.firstSeenAt || visitor.first_seen_at,
        lastVisit: visitor.lastSeenAt || visitor.last_seen_at,
        totalSessions: sessions.length,
        totalPageViews: pageViews.length,
        mostVisitedPage: mostVisited,
        referrer: latestSession?.referrer || null,
        trafficSource: latestSession?.trafficSource || latestSession?.traffic_source || 'Direct',
        deviceType: latestSession?.deviceType || latestSession?.device_type || 'Unknown',
        browser: latestSession?.browser || 'Unknown',
        operatingSystem: latestSession?.operatingSystem || latestSession?.operating_system || 'Unknown',
      };
    });

    const total = rows.length;
    return NextResponse.json({
      items: rows.slice((page - 1) * pageSize, page * pageSize),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    });
  } catch (error: unknown) {
    console.error('Visitor analytics load error:', error);
    return NextResponse.json({ error: 'Could not load visitors' }, { status: 400 });
  }
}
