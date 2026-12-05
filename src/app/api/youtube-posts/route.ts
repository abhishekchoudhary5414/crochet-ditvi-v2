import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const posts = await prisma.youtube_posts.findMany({
      where: { is_published: true },
      orderBy: { position: 'asc' },
    });

    return NextResponse.json({
      posts: posts.map((post: any) => ({
        id: post.id,
        title: post.title,
        url: post.youtube_url,
        videoId: post.youtube_video_id,
        position: post.position,
        isPublished: post.is_published,
      })),
    });
  } catch (error: any) {
    console.error('GET /api/youtube-posts:', error);
    return NextResponse.json({ error: 'Failed to load YouTube videos' }, { status: 500 });
  }
}
