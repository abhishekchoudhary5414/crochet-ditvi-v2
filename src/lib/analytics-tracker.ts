const VISITOR_KEY = 'ditvi_analytics_visitor_id';
const SESSION_KEY = 'ditvi_analytics_session_id';
const SESSION_TTL = 30 * 60 * 1000;

function randomId(prefix: string) {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${random}`;
}

export function getAnonymousVisitorId() {
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = randomId('visitor');
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

export function getAnalyticsSessionId() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.expiresAt > Date.now()) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: parsed.id, expiresAt: Date.now() + SESSION_TTL }));
        return parsed.id as string;
      }
    } catch {}
  }
  const id = randomId('session');
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, expiresAt: Date.now() + SESSION_TTL }));
  return id;
}

export function getUtmParams() {
  const params = new URLSearchParams(location.search);
  return {
    utmSource: params.get('utm_source') || undefined,
    utmMedium: params.get('utm_medium') || undefined,
    utmCampaign: params.get('utm_campaign') || undefined,
  };
}

export async function trackPageView() {
  if (!isAnalyticsTrackingAllowed() || location.pathname.startsWith('/admin')) return;
  const payload = {
    anonymousVisitorId: getAnonymousVisitorId(),
    sessionId: getAnalyticsSessionId(),
    pageUrl: location.href,
    pagePath: location.pathname,
    pageTitle: document.title,
    referrer: document.referrer || undefined,
    landingPage: sessionStorage.getItem('ditvi_analytics_landing') || location.pathname,
    previousPage: sessionStorage.getItem('ditvi_analytics_previous') || undefined,
    viewId: `${getAnalyticsSessionId()}:${location.pathname}:${location.search || ''}`,
    engagementDuration: 0,
    ...getUtmParams(),
  };

  const previous = sessionStorage.getItem('ditvi_analytics_previous');
  if (previous !== location.pathname) {
    sessionStorage.setItem('ditvi_analytics_previous', location.pathname);
  }
  if (!sessionStorage.getItem('ditvi_analytics_landing')) {
    sessionStorage.setItem('ditvi_analytics_landing', location.pathname);
  }

  navigator.sendBeacon
    ? navigator.sendBeacon('/api/analytics/track', new Blob([JSON.stringify(payload)], { type: 'application/json' }))
    : void fetch('/api/analytics/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true }).catch(() => {});
}

export async function trackConversion(eventName: string, eventData?: Record<string, unknown>, idempotencyKey?: string) {
  if (!isAnalyticsTrackingAllowed() || location.pathname.startsWith('/admin')) return;
  const payload = {
    anonymousVisitorId: getAnonymousVisitorId(),
    sessionId: getAnalyticsSessionId(),
    eventName,
    pagePath: location.pathname,
    eventData,
    isConversion: true,
    idempotencyKey: idempotencyKey || `${getAnalyticsSessionId()}:${eventName}:${location.pathname}`,
  };
  await fetch('/api/analytics/conversion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

export function isAnalyticsTrackingAllowed() {
  if (navigator.doNotTrack === '1') return false;
  try {
    return localStorage.getItem('ditvi_analytics_opt_out') !== '1';
  } catch {
    return true;
  }
}
