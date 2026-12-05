import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const PIN_PATTERN = /pinterest\.[a-z.]+\/pin\/(?:[^/?#]*--)?(\d+)/i;

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!token) return null;
  try {
    const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
    const decoded = jwt.verify(token, secret) as any;
    return decoded.role === 'ADMIN' ? decoded : null;
  } catch {
    return null;
  }
}

function serialize(pin: any) {
  const pinId = pin.post_url.match(PIN_PATTERN)?.[1] || '';
  return {
    id: pin.id,
    title: pin.title,
    pinUrl: pin.post_url,
    pinId,
    imageUrl: pinId ? `https://i.pinimg.com/474x/${pinId}.jpg` : '',
    position: pin.position,
    isPublished: pin.is_published,
  };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.pinterest_posts.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Pin not found' }, { status: 404 });

    const data: any = {};
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) return NextResponse.json({ error: 'Pin title is required' }, { status: 400 });
      data.title = title;
    }
    if (body.pinUrl !== undefined) {
      const pinId = String(body.pinUrl).match(PIN_PATTERN)?.[1];
      if (!pinId) return NextResponse.json({ error: 'Paste a valid Pinterest pin link' }, { status: 400 });
      const normalizedUrl = `https://www.pinterest.com/pin/${pinId}/`;
      const duplicate = await prisma.pinterest_posts.findFirst({ where: { post_url: normalizedUrl, id: { not: id } } });
      if (duplicate) return NextResponse.json({ error: 'This pin is already on your page.' }, { status: 409 });
      data.post_url = normalizedUrl;
    }
    if (body.isPublished !== undefined) data.is_published = Boolean(body.isPublished);

    const pin = await prisma.pinterest_posts.update({ where: { id }, data });
    return NextResponse.json({ post: serialize(pin) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update Pinterest pin' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const existing = await prisma.pinterest_posts.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Pin not found' }, { status: 404 });

    await prisma.pinterest_posts.delete({ where: { id } });
    const remaining = await prisma.pinterest_posts.findMany({ orderBy: { position: 'asc' } });
    await prisma.$transaction(async (tx: any) => {
      for (let i = 0; i < remaining.length; i++) {
        await tx.pinterest_posts.update({ where: { id: remaining[i].id }, data: { position: i + 1 } });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete Pinterest pin' }, { status: 500 });
  }
}
