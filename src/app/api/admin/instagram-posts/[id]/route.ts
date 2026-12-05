import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const URL_PATTERN = /instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]{5,})/i;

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

function parseInstagramUrl(input: string) {
  const match = input.trim().match(URL_PATTERN);
  if (!match) return null;
  return {
    shortcode: match[2],
    mediaType: match[1].toLowerCase() === 'p' ? 'post' : 'reel',
  };
}

function serialize(post: any) {
  return {
    id: post.id,
    title: post.title,
    url: post.post_url,
    shortcode: post.shortcode,
    mediaType: post.media_type === 'reel' ? 'reel' : 'post',
    imageUrl: post.image_url,
    position: post.position,
    isPublished: post.is_published,
  };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.instagram_posts.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const data: any = {};
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) return NextResponse.json({ error: 'Caption is required' }, { status: 400 });
      data.title = title;
    }
    if (body.url !== undefined) {
      const url = String(body.url).trim();
      const parsed = parseInstagramUrl(url);
      if (!parsed) return NextResponse.json({ error: 'Paste a valid Instagram post or reel link' }, { status: 400 });
      const duplicate = await prisma.instagram_posts.findFirst({ where: { shortcode: parsed.shortcode, id: { not: id } } });
      if (duplicate) return NextResponse.json({ error: 'This post is already on your page.' }, { status: 409 });
      data.post_url = url;
      data.shortcode = parsed.shortcode;
      data.media_type = parsed.mediaType;
    }
    if (body.imageUrl !== undefined) data.image_url = body.imageUrl ? String(body.imageUrl).trim() : null;
    if (body.isPublished !== undefined) data.is_published = Boolean(body.isPublished);

    const post = await prisma.instagram_posts.update({ where: { id }, data });
    return NextResponse.json({ post: serialize(post) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update Instagram post' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const existing = await prisma.instagram_posts.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    await prisma.instagram_posts.delete({ where: { id } });
    const remaining = await prisma.instagram_posts.findMany({ orderBy: { position: 'asc' } });
    await prisma.$transaction(async (tx: any) => {
      for (let i = 0; i < remaining.length; i++) {
        await tx.instagram_posts.update({ where: { id: remaining[i].id }, data: { position: i + 1 } });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete Instagram post' }, { status: 500 });
  }
}
