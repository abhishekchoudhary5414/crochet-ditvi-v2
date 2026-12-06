'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { trackPageView } from '@/lib/analytics-tracker';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTracked = useRef('');

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const key = `${pathname}?${searchParams.toString()}`;
    if (lastTracked.current === key) return;
    lastTracked.current = key;
    const timeout = window.setTimeout(trackPageView, 150);
    return () => window.clearTimeout(timeout);
  }, [pathname, searchParams]);

  return null;
}
