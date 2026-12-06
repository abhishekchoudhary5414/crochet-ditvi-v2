export type AnalyticsRange = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';

export function parseAnalyticsRange(searchParams: URLSearchParams) {
  const range = (searchParams.get('range') || '30d') as AnalyticsRange;
  const now = new Date();
  let start: Date;
  let end = new Date(now);

  if (range === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (range === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '90d') {
    start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  } else if (range === 'all') {
    start = new Date('2020-01-01T00:00:00.000Z');
  } else if (range === 'custom') {
    const startText = searchParams.get('start');
    const endText = searchParams.get('end');
    if (!startText || !endText) throw new Error('Custom range requires start and end dates');
    start = new Date(`${startText}T00:00:00.000Z`);
    end = new Date(`${endText}T23:59:59.999Z`);
  } else {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    throw new Error('Invalid date range');
  }

  const duration = end.getTime() - start.getTime();
  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - duration);
  return { start, end, previousStart, previousEnd };
}

export function percentageChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

export function classifyTrafficSource(referrer: string, utmSource?: string, utmMedium?: string) {
  const source = (utmSource || '').toLowerCase();
  const medium = (utmMedium || '').toLowerCase();
  if (source || medium) {
    if (medium.includes('social') || ['facebook', 'instagram', 'pinterest', 'linkedin', 'twitter', 'x'].includes(source)) return 'Social';
    if (medium.includes('email') || source.includes('mail')) return 'Email';
    if (medium.includes('referral') || medium.includes('affiliate')) return 'Referral';
  }
  if (!referrer) return 'Direct';
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (/google|bing|yahoo|duckduckgo|yandex|baidu/.test(host)) return 'Organic Search';
    if (/facebook|instagram|pinterest|linkedin|twitter|t\.co|x\.com/.test(host)) return 'Social';
    return 'Referral';
  } catch {
    return 'Other';
  }
}

export function classifyDevice(userAgent: string) {
  if (/tablet|ipad|kindle|playbook|silk/i.test(userAgent)) return 'Tablet';
  if (/mobile|android|iphone|ipod|iemobile|opera mini/i.test(userAgent)) return 'Mobile';
  return 'Desktop';
}

export function parseBrowser(userAgent: string) {
  if (/Edg\/|EdgiOS/i.test(userAgent)) return 'Edge';
  if (/OPR\/|Opera/i.test(userAgent)) return 'Opera';
  if (/Firefox|FxiOS/i.test(userAgent)) return 'Firefox';
  if (/Chrome|CriOS/i.test(userAgent)) return 'Chrome';
  if (/Safari/i.test(userAgent)) return 'Safari';
  return 'Unknown';
}

export function parseOperatingSystem(userAgent: string) {
  if (/Windows/i.test(userAgent)) return 'Windows';
  if (/Android/i.test(userAgent)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iOS';
  if (/Mac OS X|Macintosh/i.test(userAgent)) return 'macOS';
  if (/Linux/i.test(userAgent)) return 'Linux';
  return 'Unknown';
}

export function isLikelyBot(userAgent: string) {
  return /bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|headlesschrome/i.test(userAgent);
}
