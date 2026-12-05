import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const URL_PATTERN = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/;

function requireAdmin() {
  const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
  return { secret };
}

async function isAdminRequest() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, requireAdmin().secret) as any;
    return decoded.role === 'ADMIN';
  } catch {
    return false;
  }
}

function parseVideoId(input: string): string | null {
  const value = input.trim();
  if (ID_PATTERN.test(value)) return value;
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

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const posts = await prisma.youtube_posts.findMany({ orderBy: { position: 'asc' } });
    return NextResponse.json({ posts: posts.map(serialize) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load YouTube videos' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const url = String(body.url || '').trim();
    const videoId = parseVideoId(url);
    if (!title) return NextResponse.json({ error: 'Video title is required' }, { status: 400 });
    if (!videoId) return NextResponse.json({ error: 'Paste a valid YouTube link' }, { status: 400 });

    const existing = await prisma.youtube_posts.findUnique({ where: { youtube_video_id: videoId } });
    if (existing) return NextResponse.json({ error: 'This video is already on your page.' }, { status: 409 });

    const last = await prisma.youtube_posts.findFirst({ orderBy: { position: 'desc' } });
    const post = await prisma.youtube_posts.create({
      data: {
        title,
        youtube_url: url,
        youtube_video_id: videoId,
        position: (last?.position || 0) + 1,
        is_published: true,
      },
    });
    return NextResponse.json({ post: serialize(post) }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add YouTube video' }, { status: 500 });
  }
}
