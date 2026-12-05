import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const pins = await prisma.pinterest_posts.findMany({
      where: { is_published: true },
      orderBy: { position: 'asc' },
    });

    return NextResponse.json({
      posts: pins.map((pin: any) => {
        const match = pin.post_url.match(/\/pin\/([0-9]+)/);
        const pinId = match?.[1] || '';
        const imageUrl = pinId
          ? `https://i.pinimg.com/474x/${pinId}.jpg`
          : 'https://i.pinimg.com/474x/';

        return {
          id: pin.id,
          title: pin.title,
          pinUrl: pin.post_url,
          pinId,
          imageUrl,
          position: pin.position,
          isPublished: pin.is_published,
        };
      }),
    });
  } catch (error: any) {
    console.error('GET /api/pinterest-pins:', error);
    return NextResponse.json({ error: 'Failed to load Pinterest pins' }, { status: 500 });
  }
}
