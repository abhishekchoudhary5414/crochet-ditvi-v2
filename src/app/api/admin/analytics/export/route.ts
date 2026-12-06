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
    const { start, end } = parseAnalyticsRange(new URL(req.url).searchParams);
    const rows = await prisma.analyticsPageView.findMany({
      where: { viewed_at: { gte: start, lte: end } },
      orderBy: { viewed_at: 'desc' },
      take: 50000,
      select: {
        page_url: true,
        page_path: true,
        page_title: true,
        viewed_at: true,
        visitor_id: true,
        session_id: true,
        engagement_duration: true,
      },
    });

    const headers = ['Page URL', 'Page Path', 'Page Title', 'Viewed At', 'Visitor ID', 'Session ID', 'Engagement Seconds'];
    const csv = [
      headers,
      ...(rows as any[]).map((row) => [
        row.pageUrl || row.page_url,
        row.pagePath || row.page_path,
        row.pageTitle || row.page_title,
        row.viewedAt || row.viewed_at,
        row.visitorId || row.visitor_id,
        row.sessionId || row.session_id,
        row.engagementDuration || row.engagement_duration || 0,
      ]),
    ].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="website-analytics.csv"',
      },
    });
  } catch (error: unknown) {
    console.error('Analytics export error:', error);
    return NextResponse.json({ error: 'Could not export analytics' }, { status: 400 });
  }
}
