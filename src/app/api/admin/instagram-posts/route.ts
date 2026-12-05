import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const URL_PATTERN = /instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]{5,})/i;

async function isAdminRequest() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!token) return false;
  try {
    const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
    const decoded = jwt.verify(token, secret) as any;
    return decoded.role === 'ADMIN';
  } catch {
    return false;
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

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const posts = await prisma.instagram_posts.findMany({ orderBy: { position: 'asc' } });
    return NextResponse.json({ posts: posts.map(serialize) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load Instagram posts' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const url = String(body.url || '').trim();
    const imageUrl = null;
    const parsed = parseInstagramUrl(url);

    if (!title) return NextResponse.json({ error: 'Caption is required' }, { status: 400 });
    if (!parsed) return NextResponse.json({ error: 'Paste a valid Instagram post or reel link' }, { status: 400 });

    const existing = await prisma.instagram_posts.findUnique({ where: { shortcode: parsed.shortcode } });
    if (existing) return NextResponse.json({ error: 'This post is already on your page.' }, { status: 409 });

    const last = await prisma.instagram_posts.findFirst({ orderBy: { position: 'desc' } });
    const post = await prisma.instagram_posts.create({
      data: {
        title,
        post_url: url,
        shortcode: parsed.shortcode,
        media_type: parsed.mediaType,
        image_url: imageUrl,
        position: (last?.position || 0) + 1,
        is_published: true,
      },
    });

    return NextResponse.json({ post: serialize(post) }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add Instagram post' }, { status: 500 });
  }
}
