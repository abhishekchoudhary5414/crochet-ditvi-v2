export const PINTEREST_HANDLE = '@ditvicrochet';
export const PINTEREST_URL = 'https://www.pinterest.com/ditvicrochet/';

export interface PinterestPost {
  url: string;
  embedUrl: string;
  title?: string;
  image?: string;
  description?: string;
}

/**
 * Paste any Pinterest Pin URLs here:
 * - https://www.pinterest.com/pin/123456789012345678/
 * - https://pin.it/... (use full pinterest.com/pin/ID/ URL for embedding)
 */
const RAW_PINTEREST_URLS: { url: string; title?: string }[] = [
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Handmade Crochet Pattern Inspiration',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Cozy Yarn Palette & Stitch Ideas',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Amigurumi & Crochet Gift Ideas',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Ditvi Crochet Studio Moodboard',
  },
    {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Ditvi Crochet Studio Moodboard',
  },
   {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Handmade Crochet Pattern Inspiration',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Cozy Yarn Palette & Stitch Ideas',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Amigurumi & Crochet Gift Ideas',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Ditvi Crochet Studio Moodboard',
  },
    {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Ditvi Crochet Studio Moodboard',
  },
   {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Handmade Crochet Pattern Inspiration',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Cozy Yarn Palette & Stitch Ideas',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Amigurumi & Crochet Gift Ideas',
  },
  {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Ditvi Crochet Studio Moodboard',
  },
    {
    url: 'https://www.pinterest.com/pin/99360735500167749/',
    title: 'Ditvi Crochet Studio Moodboard',
  },
];

export function extractPinterestPinId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/pin\/(\d+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export const PINTEREST_POSTS: PinterestPost[] = RAW_PINTEREST_URLS.map((item) => {
  const id = extractPinterestPinId(item.url);
  return {
    url: item.url,
    embedUrl: id ? `https://assets.pinterest.com/ext/embed.html?id=${id}` : item.url,
    title: item.title,
  };
});
