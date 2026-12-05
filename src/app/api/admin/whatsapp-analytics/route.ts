import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [clicks, totalCount, todayCount] = await Promise.all([
      prisma.whatsapp_clicks.findMany({
        orderBy: { created_at: 'desc' },
        take: 100,
      }),
      prisma.whatsapp_clicks.count(),
      prisma.whatsapp_clicks.count({
        where: { created_at: { gte: today } },
      }),
    ]);

    const sourcesMap: Record<string, number> = {};
    for (const click of clicks) {
      const source = click.source || 'floating_button';
      sourcesMap[source] = (sourcesMap[source] || 0) + 1;
    }

    return NextResponse.json({
      clicks: clicks.map((click: any) => ({
        id: click.id,
        source: click.source,
        referrer: click.referrer,
        pageUrl: click.page_url,
        createdAt: click.created_at,
      })),
      stats: {
        total: totalCount,
        today: todayCount,
        sources: Object.entries(sourcesMap).map(([source, count]) => ({ source, count })),
      },
    });
  } catch (error: any) {
    console.error('Error fetching WhatsApp analytics:', error);
    return NextResponse.json({ error: error?.message || 'Failed to fetch WhatsApp analytics' }, { status: 500 });
  }
}
