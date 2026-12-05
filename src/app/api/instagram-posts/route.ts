import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const posts = await prisma.instagram_posts.findMany({
      where: { is_published: true },
      orderBy: { position: 'asc' },
    });

    return NextResponse.json({
      posts: posts.map((post: any) => ({
        id: post.id,
        title: post.title,
        url: post.post_url,
        shortcode: post.shortcode,
        mediaType: post.media_type === 'reel' ? 'reel' : 'post',
        imageUrl: post.image_url,
        position: post.position,
        isPublished: post.is_published,
      })),
    });
  } catch (error: any) {
    console.error('GET /api/instagram-posts:', error);
    return NextResponse.json({ error: 'Failed to load Instagram posts' }, { status: 500 });
  }
}
