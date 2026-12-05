import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const URL_PATTERN = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/;

async function requireAdmin() {
  const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, secret) as any;
    return decoded.role === 'ADMIN' ? decoded : null;
  } catch {
    return null;
  }
}

function parseVideoId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  return value.match(URL_PATTERN)?.[1] ?? null;
}

function serialize(post: any) {
  return {
    id: post.id,
    title: post.title,
    url: post.youtube_url,
    videoId: post.youtube_video_id,
    position: post.position,
    isPublished: post.is_published,
  };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.youtube_posts.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Video not found' }, { status: 404 });

    let data: any = {};
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) return NextResponse.json({ error: 'Video title is required' }, { status: 400 });
      data.title = title;
    }
    if (body.url !== undefined) {
      const url = String(body.url).trim();
      const videoId = parseVideoId(url);
      if (!videoId) return NextResponse.json({ error: 'Paste a valid YouTube link' }, { status: 400 });
      const duplicate = await prisma.youtube_posts.findFirst({ where: { youtube_video_id: videoId, id: { not: id } } });
      if (duplicate) return NextResponse.json({ error: 'This video is already on your page.' }, { status: 409 });
      data.youtube_url = url;
      data.youtube_video_id = videoId;
    }
    if (body.isPublished !== undefined) data.is_published = Boolean(body.isPublished);

    const post = await prisma.youtube_posts.update({ where: { id }, data });
    return NextResponse.json({ post: serialize(post) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update YouTube video' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const existing = await prisma.youtube_posts.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    await prisma.youtube_posts.delete({ where: { id } });

    const remaining = await prisma.youtube_posts.findMany({ orderBy: { position: 'asc' } });
    await prisma.$transaction(async (tx: any) => {
      for (let i = 0; i < remaining.length; i++) {
        await tx.youtube_posts.update({ where: { id: remaining[i].id }, data: { position: i + 1 } });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete YouTube video' }, { status: 500 });
  }
}
