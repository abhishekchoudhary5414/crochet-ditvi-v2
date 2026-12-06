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
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || 10)));
    const sort = url.searchParams.get('sort') || 'pageViews';
    const direction = url.searchParams.get('direction') === 'asc' ? 'asc' : 'desc';

    const views = await prisma.analyticsPageView.findMany({
      where: { viewed_at: { gte: start, lte: end } },
      select: {
        page_path: true,
        page_url: true,
        page_title: true,
        visitor_id: true,
        session_id: true,
        engagement_duration: true,
        viewed_at: true,
      },
    });

    const grouped = new Map<string, any>();
    for (const view of views as any[]) {
      const key = view.pagePath || view.page_path;
      const row = grouped.get(key) || {
        pagePath: key,
        pageUrl: view.pageUrl || view.page_url,
        pageTitle: view.pageTitle || view.page_title,
        visitors: new Set<string>(),
        pageViews: 0,
        conversions: 0,
        durations: [] as number[],
        sessions: new Map<string, number>(),
      };
      row.visitors.add(view.visitorId || view.visitor_id);
      row.pageViews += 1;
      row.durations.push(view.engagementDuration || view.engagement_duration || 0);
      const sessionId = view.sessionId || view.session_id;
      row.sessions.set(sessionId, (row.sessions.get(sessionId) || 0) + 1);
      grouped.set(key, row);
    }

    const paths = [...grouped.keys()];
    const conversionRows = paths.length
      ? await prisma.analyticsEvent.findMany({
          where: { is_conversion: true, occurred_at: { gte: start, lte: end }, page_path: { in: paths } },
          select: { page_path: true, visitor_id: true },
        })
      : [];

    const conversionsByPath = new Map<string, { count: number; visitors: Set<string> }>();
    for (const event of conversionRows as any[]) {
      const path = event.pagePath || event.page_path;
      const row = conversionsByPath.get(path) || { count: 0, visitors: new Set<string>() };
      row.count += 1;
      row.visitors.add(event.visitorId || event.visitor_id);
      conversionsByPath.set(path, row);
    }

    let rows = [...grouped.values()].map((row: any) => {
      const conversion = conversionsByPath.get(row.pagePath);
      const bounceCount = [...row.sessions.values()].filter((count: number) => count === 1).length;
      const durations = row.durations.filter((value: number) => value > 0);
      return {
        pagePath: row.pagePath,
        pageUrl: row.pageUrl,
        pageTitle: row.pageTitle || row.pagePath,
        uniqueVisitors: row.visitors.size,
        pageViews: row.pageViews,
        conversions: conversion?.count || 0,
        conversionRate: row.visitors.size ? ((conversion?.visitors.size || 0) / row.visitors.size) * 100 : 0,
        bounceRate: row.sessions.size ? (bounceCount / row.sessions.size) * 100 : 0,
        avgTimeOnPage: durations.length ? durations.reduce((sum: number, value: number) => sum + value, 0) / durations.length : 0,
      };
    });

    if (search) rows = rows.filter((row) => row.pagePath.toLowerCase().includes(search) || row.pageTitle.toLowerCase().includes(search));

    const numericSort: Record<string, string> = {
      pageViews: 'pageViews',
      uniqueVisitors: 'uniqueVisitors',
      conversions: 'conversions',
      conversionRate: 'conversionRate',
      bounceRate: 'bounceRate',
      avgTimeOnPage: 'avgTimeOnPage',
    };
    const key = numericSort[sort] || 'pageViews';
    rows.sort((a, b) => direction === 'asc'
      ? Number(a[key as keyof typeof a]) - Number(b[key as keyof typeof b])
      : Number(b[key as keyof typeof b]) - Number(a[key as keyof typeof a]) || a.pagePath.localeCompare(b.pagePath));

    const total = rows.length;
    const items = rows.slice((page - 1) * pageSize, page * pageSize);
    return NextResponse.json({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 });
  } catch (error: unknown) {
    console.error('Page analytics load error:', error);
    return NextResponse.json({ error: 'Could not load page analytics' }, { status: 400 });
  }
}
