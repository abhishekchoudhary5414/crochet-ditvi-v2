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
    const sessions = await prisma.analyticsSession.findMany({
      where: { started_at: { gte: start, lte: end } },
      select: { traffic_source: true, device_type: true },
    });

    const sources = new Map<string, number>();
    const devices = new Map<string, number>();

    for (const session of sessions as any[]) {
      const source = session.trafficSource || session.traffic_source || 'Direct';
      const device = session.deviceType || session.device_type || 'Unknown';
      sources.set(source, (sources.get(source) || 0) + 1);
      devices.set(device, (devices.get(device) || 0) + 1);
    }

    return NextResponse.json({
      sources: [...sources].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      devices: [...devices].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    });
  } catch (error: unknown) {
    console.error('Traffic analytics load error:', error);
    return NextResponse.json({ error: 'Could not load traffic analytics' }, { status: 400 });
  }
}
