export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@ditvicrochet';

export interface YouTubePost {
  url: string;
  embedUrl: string;
  title?: string;
}

/**
 * Paste any YouTube video or Shorts URLs here:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 */
const RAW_YOUTUBE_URLS: { url: string; title?: string }[] = [
  {
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Handcrafted Crochet Tutorial & Behind the Scenes',
  },
  {
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    title: 'Cozy Yarn Creations — Ditvi Crochet',
  },
  {
    url: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    title: 'Stitch by Stitch: Making Our Signature Plushies',
  },
  {
    url: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/shorts/VZDF0npSHAk',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Handcrafted Crochet Tutorial & Behind the Scenes',
  },
  {
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    title: 'Cozy Yarn Creations — Ditvi Crochet',
  },
  {
    url: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    title: 'Stitch by Stitch: Making Our Signature Plushies',
  },
  {
    url: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/shorts/VZDF0npSHAk',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Handcrafted Crochet Tutorial & Behind the Scenes',
  },
  {
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    title: 'Cozy Yarn Creations — Ditvi Crochet',
  },
  {
    url: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    title: 'Stitch by Stitch: Making Our Signature Plushies',
  },
  {
    url: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/shorts/VZDF0npSHAk',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Handcrafted Crochet Tutorial & Behind the Scenes',
  },
  {
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    title: 'Cozy Yarn Creations — Ditvi Crochet',
  },
  {
    url: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    title: 'Stitch by Stitch: Making Our Signature Plushies',
  },
  {
    url: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    title: 'New Seasonal Crochet Collection Preview',
  },
  {
    url: 'https://www.youtube.com/shorts/VZDF0npSHAk',
    title: 'New Seasonal Crochet Collection Preview',
  },
];

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1).split('/')[0] || null;
    }
    if (parsed.pathname.startsWith('/shorts/')) {
      return parsed.pathname.split('/shorts/')[1]?.split('/')[0] || null;
    }
    if (parsed.pathname.startsWith('/embed/')) {
      return parsed.pathname.split('/embed/')[1]?.split('/')[0] || null;
    }
    return parsed.searchParams.get('v');
  } catch {
    return null;
  }
}

export const YOUTUBE_POSTS: YouTubePost[] = RAW_YOUTUBE_URLS.map((item) => {
  const id = extractYouTubeId(item.url);
  return {
    url: item.url,
    embedUrl: id ? `https://www.youtube.com/embed/${id}?rel=0` : item.url,
    title: item.title,
  };
});

