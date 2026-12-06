'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  PackageCheck,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  TicketPercent,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import styles from './AnnouncementBar.module.css';

interface AnnouncementData {
  freeThreshold: number;
  couponCode: string;
  discountPct: number;
  announcements: string[];
}

interface Slide {
  icon: LucideIcon;
  text: string;
  coupon?: boolean;
}

const ROTATE_MS = 5000;
const COPIED_MS = 2000;

// Icons used for admin-managed announcements coming from the API
const FALLBACK_ICONS: LucideIcon[] = [Sparkles, Truck, TicketPercent, ShieldCheck, PackageCheck];

// Removes leading emoji/symbols so only lucide icons are shown
const LEADING_SYMBOLS = /^[\p{Extended_Pictographic}\uFE0F\u200D\u2726\u2022\s]+/u;

const DEFAULT_DATA: AnnouncementData = {
  freeThreshold: 999,
  couponCode: 'Ditvi Crochet10',
  discountPct: 10,
  announcements: [],
};

export default function AnnouncementBar() {
  const [data, setData] = useState<AnnouncementData>(DEFAULT_DATA);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let ignored = false;

    fetch('/api/announcements')
      .then((res) => (res.ok ? res.json() : null))
      .then((resData) => {
        if (!ignored && resData && Array.isArray(resData.announcements)) {
          setData({ ...DEFAULT_DATA, ...resData });
        }
      })
      .catch((error: unknown) => {
        if (!ignored) {
          console.error('Failed to load announcements:', error);
        }
      });

    return () => {
      ignored = true;
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const slides = useMemo<Slide[]>(() => {
    const custom = data.announcements
      .map((t) => t.replace(LEADING_SYMBOLS, '').trim())
      .filter(Boolean);

    if (custom.length > 0) {
      return custom.map((text, i) => ({
        icon: FALLBACK_ICONS[i % FALLBACK_ICONS.length],
        text,
      }));
    }

    return [
      { icon: Sparkles, text: 'Ditvi Crochet: handmade crochet, stitched with natural yarn' },
      {
        icon: Truck,
        text: `Free delivery across India on orders above ₹${Number(data.freeThreshold).toLocaleString('en-IN')}`,
      },
      { icon: TicketPercent, text: '', coupon: true },
      { icon: PackageCheck, text: 'Every piece is handmade and packed with care' },
      { icon: ShieldCheck, text: 'Secure payments with Razorpay' },
    ];
  }, [data]);

  const total = slides.length;
  const current = slides[index % total];
  const running = !userPaused && !hovered && total > 1;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % total), ROTATE_MS);
    return () => clearInterval(id);
  }, [running, total]);

  const prev = useCallback(() => setIndex((i) => (i - 1 + total) % total), [total]);
  const next = useCallback(() => setIndex((i) => (i + 1) % total), [total]);
  const togglePause = useCallback(() => setUserPaused((p) => !p), []);
  const hoverOn = useCallback(() => setHovered(true), []);
  const hoverOff = useCallback(() => setHovered(false), []);

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(data.couponCode);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // clipboard unavailable: the code stays visible to copy manually
    }
  }, [data.couponCode]);

  const Icon = current.icon;

  return (
    <div
      className={styles.bar}
      role="region"
      aria-roledescription="carousel"
      aria-label="Store announcements"
      onMouseEnter={hoverOn}
      onMouseLeave={hoverOff}
      onFocus={hoverOn}
      onBlur={hoverOff}
    >
      <div className={styles.inner}>
        <button type="button" className={styles.navBtn} onClick={prev} aria-label="Previous announcement">
          <ChevronLeft size={16} aria-hidden="true" />
        </button>

        <div className={styles.stage} aria-live={running ? 'off' : 'polite'}>
          <p key={index % total} className={styles.message}>
            <Icon size={16} aria-hidden="true" className={styles.messageIcon} />
            {current.coupon ? (
              <span>
                Use code{' '}
                <button
                  type="button"
                  className={styles.couponBtn}
                  onClick={copyCode}
                  aria-label={copied ? 'Coupon code copied' : `Copy coupon code ${data.couponCode}`}
                >
                  <strong>{data.couponCode}</strong>
                  {copied ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    <Copy size={13} aria-hidden="true" />
                  )}
                </button>{' '}
                for {data.discountPct}% off
              </span>
            ) : (
              <span className={styles.text}>{current.text}</span>
            )}
          </p>
        </div>

        <div className={styles.controls}>
          <button type="button" className={styles.navBtn} onClick={next} aria-label="Next announcement">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          {total > 1 && (
            <button
              type="button"
              className={styles.navBtn}
              onClick={togglePause}
              aria-label={userPaused ? 'Play announcements' : 'Pause announcements'}
            >
              {userPaused ? (
                <Play size={14} aria-hidden="true" />
              ) : (
                <Pause size={14} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {running && <span key={index} className={styles.progress} aria-hidden="true" />}
    </div>
  );
}