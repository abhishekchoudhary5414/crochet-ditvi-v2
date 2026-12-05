import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await params;
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return NextResponse.json({ error: 'Invalid YouTube video ID' }, { status: 400 });
  }

  const qualityOrder = ['hqdefault', 'mqdefault', 'sddefault', 'default'];

  for (const quality of qualityOrder) {
    try {
      const response = await fetch(`https://i.ytimg.com/vi/${videoId}/${quality}.jpg`, {
        cache: 'force-cache',
      });
      if (!response.ok) continue;
      const bytes = await response.arrayBuffer();
      return new NextResponse(bytes, {
        headers: {
          'Content-Type': response.headers.get('content-type') || 'image/jpeg',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    } catch {
      // Try next thumbnail quality.
    }
  }

  return NextResponse.json({ error: 'Thumbnail unavailable' }, { status: 404 });
}
