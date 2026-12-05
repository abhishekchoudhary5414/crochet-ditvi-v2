import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const PIN_PATTERN = /pinterest\.[a-z.]+\/pin\/(?:[^/?#]*--)?(\d+)/i;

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

function parsePinId(input: string) {
  return input.trim().match(PIN_PATTERN)?.[1] || null;
}

function serialize(pin: any) {
  const pinId = parsePinId(pin.post_url) || '';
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

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const pins = await prisma.pinterest_posts.findMany({ orderBy: { position: 'asc' } });
    return NextResponse.json({ posts: pins.map(serialize) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load Pinterest pins' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const pinUrl = String(body.pinUrl || '').trim();
    const pinId = parsePinId(pinUrl);

    if (!title) return NextResponse.json({ error: 'Pin title is required' }, { status: 400 });
    if (!pinId) return NextResponse.json({ error: 'Paste a valid Pinterest pin link' }, { status: 400 });

    const normalizedUrl = `https://www.pinterest.com/pin/${pinId}/`;
    const existing = await prisma.pinterest_posts.findUnique({ where: { post_url: normalizedUrl } });
    if (existing) return NextResponse.json({ error: 'This pin is already on your page.' }, { status: 409 });

    const last = await prisma.pinterest_posts.findFirst({ orderBy: { position: 'desc' } });
    const pin = await prisma.pinterest_posts.create({
      data: {
        title,
        post_url: normalizedUrl,
        position: (last?.position || 0) + 1,
        is_published: true,
      },
    });

    return NextResponse.json({ post: serialize(pin) }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add Pinterest pin' }, { status: 500 });
  }
}
