import 'server-only';

/**
 * Turns a pasted Pinterest link into { pinId, pinUrl, imageUrl }.
 * Call it in your POST and PUT routes, then save the result with the title.
 * Runs on the server only, so the image is found once and stored, not on every page view.
 */

export interface ResolvedPin {
    pinId: string;
    pinUrl: string;
    imageUrl: string;
}

const PIN_HOST = /^(?:[a-z]{2,3}\.|www\.)?pinterest\.[a-z.]+$|^pin\.it$/i;
const PIN_ID = /\/pin\/(?:[^/?#]*--)?(\d+)/;
const OG_IMAGE = [
    /<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i,
];
const MAX_HTML = 300_000;

function assertPinterestHost(url: URL) {
    if (url.protocol !== 'https:' || !PIN_HOST.test(url.hostname)) throw new Error('Use a link from pinterest.com.');
}

/** Pinterest serves the same image at several widths; 736x is a good size to store. */
function toGoodSize(src: string) {
    return src.replace(/^(https:\/\/i\.pinimg\.com\/)(?:\d+x|originals)\//i, '$1736x/');
}

export async function resolvePin(input: string): Promise<ResolvedPin> {
    let start: URL;
    try {
        start = new URL(input.trim());
    } catch {
        throw new Error('Paste the full pin link.');
    }
    assertPinterestHost(start);

    const res = await fetch(start, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DitviCrochetBot/1.0; +https://crochet.ditvi.org)', Accept: 'text/html' },
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
    });
    if (!res.ok) throw new Error('We could not open this pin. Check the link and try again.');

    // Short pin.it links redirect to the real pin, so check where we ended up.
    const finalUrl = new URL(res.url);
    assertPinterestHost(finalUrl);

    const pinId = finalUrl.pathname.match(PIN_ID)?.[1];
    if (!pinId) throw new Error('This link is not a pin. Open the pin and copy its link.');

    const html = (await res.text()).slice(0, MAX_HTML);
    const found = OG_IMAGE.map((re) => html.match(re)?.[1]).find(Boolean);
    const imageUrl = found ? toGoodSize(found.replace(/&amp;/g, '&')) : '';
    if (!/^https:\/\/i\.pinimg\.com\//i.test(imageUrl)) throw new Error('We could not find the image for this pin. Try another pin link.');

    return { pinId, pinUrl: `https://www.pinterest.com/pin/${pinId}/`, imageUrl };
}