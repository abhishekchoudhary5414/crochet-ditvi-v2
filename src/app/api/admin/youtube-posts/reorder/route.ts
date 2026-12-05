import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

export async function PATCH(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
    const decoded = jwt.verify(token, secret) as any;
    if (decoded.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (ids.length === 0) return NextResponse.json({ error: 'Video order is required' }, { status: 400 });

    await prisma.$transaction(async (tx: any) => {
      for (let i = 0; i < ids.length; i++) {
        await tx.youtube_posts.update({
          where: { id: ids[i] },
          data: { position: i + 1 },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to reorder YouTube videos' }, { status: 500 });
  }
}
