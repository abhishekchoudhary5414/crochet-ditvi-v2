// Paste your Instagram post / reel URLs here (newest first).
// The home section shows the first 4. The /instagram page can show all of them.
export const INSTAGRAM_URL = 'https://www.instagram.com/ditvicrochet';

export const INSTAGRAM_POST_URLS: string[] = [
    'https://www.instagram.com/p/REPLACE_WITH_SHORTCODE_1/',
    'https://www.instagram.com/p/REPLACE_WITH_SHORTCODE_2/',
    'https://www.instagram.com/reel/REPLACE_WITH_SHORTCODE_3/',
    'https://www.instagram.com/p/REPLACE_WITH_SHORTCODE_4/',
    // 'https://www.instagram.com/p/...',
];

export type InstagramPost = { url: string; embedUrl: string };

// Accepts /p/, /reel/, /reels/ and /tv/ links (with or without query strings)
export function toPost(url: string): InstagramPost | null {
    const match = url.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/i);
    if (!match) return null;
    const type = match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase();
    const code = match[2];
    return {
        url: `https://www.instagram.com/${type}/${code}/`,
        embedUrl: `https://www.instagram.com/${type}/${code}/embed`,
    };
}

export const INSTAGRAM_POSTS: InstagramPost[] = INSTAGRAM_POST_URLS
    .map(toPost)
    .filter((p): p is InstagramPost => p !== null);