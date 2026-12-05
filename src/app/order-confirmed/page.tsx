'use client';

import React, { Suspense, memo, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import CheckIcon from '@mui/icons-material/Check';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import {
  Mail
} from 'lucide-react';
import LocalLaundryServiceOutlinedIcon from '@mui/icons-material/LocalLaundryServiceOutlined';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import styles from './OrderConfirmed.module.css';

/* ---------- Types ---------- */
interface OrderInfo {
  shippingStatus?: string;
  trackingNumber?: string;
  trackingCourier?: string;
  paymentMethod?: string;
  paymentStatus?: string;
}

type CopyKey = 'order' | 'track';

/* ---------- Static data (created once, outside the component) ---------- */
const STEPS = [
  { title: 'Order confirmed', sub: 'We have received it', Icon: CheckIcon },
  { title: 'Handmade & packed', sub: 'Crafted with care', Icon: FavoriteBorderIcon },
  { title: 'Shipped', sub: 'On its way to you', Icon: LocalShippingOutlinedIcon },
  { title: 'Delivered', sub: 'At your doorstep', Icon: LocationOnOutlinedIcon },
] as const;

const CARE_TIPS = [
  {
    title: 'Gentle hand wash',
    text: 'Use cool water and mild soap. Never wring or twist the stitches.',
    Icon: LocalLaundryServiceOutlinedIcon,
  },
  {
    title: 'Dry flat, out of the sun',
    text: 'Reshape softly and let it air dry on a clean towel in the shade.',
    Icon: WbSunnyOutlinedIcon,
  },
  {
    title: 'Store folded',
    text: 'Keep it in a breathable cotton bag. Hangers can stretch the yarn.',
    Icon: Inventory2OutlinedIcon,
  },
] as const;

// One-time celebration pieces: tiny hearts and yarn beads that drift down and fade
const CONFETTI = [
  { left: 6, delay: 0.1, dur: 3.4, heart: true, color: 0, size: 1 },
  { left: 14, delay: 0.5, dur: 3.1, heart: false, color: 1, size: 0.55 },
  { left: 22, delay: 0.2, dur: 3.6, heart: true, color: 2, size: 0.9 },
  { left: 31, delay: 0.7, dur: 3.2, heart: false, color: 3, size: 0.5 },
  { left: 40, delay: 0.3, dur: 3.5, heart: true, color: 1, size: 1.1 },
  { left: 49, delay: 0.9, dur: 3.0, heart: false, color: 0, size: 0.6 },
  { left: 58, delay: 0.15, dur: 3.3, heart: true, color: 3, size: 0.85 },
  { left: 66, delay: 0.6, dur: 3.7, heart: false, color: 2, size: 0.5 },
  { left: 74, delay: 0.35, dur: 3.2, heart: true, color: 0, size: 1 },
  { left: 82, delay: 0.8, dur: 3.4, heart: false, color: 1, size: 0.6 },
  { left: 90, delay: 0.25, dur: 3.6, heart: true, color: 2, size: 0.9 },
  { left: 96, delay: 0.55, dur: 3.1, heart: false, color: 3, size: 0.5 },
] as const;

const COLOR_CLASSES = ['c0', 'c1', 'c2', 'c3'] as const;

function getStepIndex(status: string): number {
  const s = status.toUpperCase();
  if (s.includes('OUT_FOR')) return 2;
  if (s.includes('DELIVERED')) return 3;
  if (s.includes('SHIP') || s.includes('TRANSIT') || s.includes('DISPATCH')) return 2;
  return 1;
}

function prettify(value: string): string {
  return value.replace(/_/g, ' ');
}

/* ---------- Static decorative background (renders once) ---------- */
const BackgroundArt = memo(function BackgroundArt() {
  return (
    <div className={styles.bgLayer} aria-hidden="true">
      <svg className={styles.bgPattern} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="oc-stitch" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M10 10 l6 6 m0 -6 l-6 6" className={styles.stitchA} />
            <path d="M32 32 l6 6 m0 -6 l-6 6" className={styles.stitchB} />
            <circle cx="36" cy="12" r="1.5" className={styles.dotA} />
            <circle cx="12" cy="36" r="1.5" className={styles.dotB} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#oc-stitch)" />
      </svg>

      {/* Dashed thread across the top */}
      <svg
        className={styles.threadTop}
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className={styles.threadPath}
          d="M0 110 C 200 20, 380 190, 580 100 S 900 30, 1090 110 S 1330 180, 1440 100"
        />
      </svg>

      {/* Yarn ball – top left */}
      <svg className={styles.yarnTL} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.yarnStroke}>
          <circle cx="58" cy="58" r="44" className={styles.yarnFill} />
          <path d="M18 46 Q58 76 98 44" />
          <path d="M16 62 Q58 92 100 60" />
          <path d="M26 28 Q64 52 92 30" />
          <path d="M34 90 Q54 62 80 92" />
          <path d="M92 86 C112 98, 108 116, 82 112" />
        </g>
      </svg>

      {/* Granny-square motif – right */}
      <svg className={styles.grannyR} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.grannyStroke}>
          <rect x="8" y="8" width="104" height="104" rx="10" />
          <rect x="26" y="26" width="68" height="68" rx="8" />
          <rect x="42" y="42" width="36" height="36" rx="6" />
          <circle cx="60" cy="60" r="8" className={styles.grannyFill} />
          <path d="M60 8 V26 M60 94 V112 M8 60 H26 M94 60 H112" />
        </g>
      </svg>

      {/* Crochet hook – left */}
      <svg className={styles.hookL} viewBox="0 0 220 60" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.hookStroke}>
          <path d="M10 44 L170 22" />
          <path d="M170 22 C186 20, 196 12, 188 8 C182 5, 176 10, 180 15" />
          <circle cx="22" cy="42" r="6" className={styles.hookGrip} />
        </g>
      </svg>

      {/* Hearts – bottom left */}
      <svg className={styles.heartsBL} viewBox="0 0 160 130" xmlns="http://www.w3.org/2000/svg">
        <path
          className={styles.heartA}
          d="M56 60 C56 42 28 40 28 62 C28 80 56 96 56 104 C56 96 84 80 84 62 C84 40 56 42 56 60 Z"
        />
        <path
          className={styles.heartB}
          d="M118 32 C118 22 100 21 100 34 C100 45 118 54 118 60 C118 54 136 45 136 34 C136 21 118 22 118 32 Z"
        />
      </svg>

      {/* Chain stitches – bottom right */}
      <svg className={styles.chainBR} viewBox="0 0 240 70" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.chainStroke}>
          <ellipse cx="34" cy="35" rx="26" ry="14" />
          <ellipse cx="78" cy="35" rx="26" ry="14" />
          <ellipse cx="122" cy="35" rx="26" ry="14" />
          <ellipse cx="166" cy="35" rx="26" ry="14" />
          <ellipse cx="210" cy="35" rx="26" ry="14" />
        </g>
      </svg>
    </div>
  );
});

/* ---------- One-time celebration (static, plays once) ---------- */
const Celebration = memo(function Celebration() {
  return (
    <div className={styles.celebration} aria-hidden="true">
      {CONFETTI.map((p, i) => {
        const style = {
          left: `${p.left}%`,
          fontSize: `${p.size}rem`,
          animationDelay: `${p.delay}s`,
          animationDuration: `${p.dur}s`,
        } as React.CSSProperties;
        return p.heart ? (
          <span key={i} className={`${styles.piece} ${styles[COLOR_CLASSES[p.color]]}`} style={style}>
            <FavoriteIcon fontSize="inherit" />
          </span>
        ) : (
          <span
            key={i}
            className={`${styles.piece} ${styles.bead} ${styles[COLOR_CLASSES[p.color]]}`}
            style={style}
          />
        );
      })}
    </div>
  );
});

/* ---------- Care tips (static) ---------- */
const CareTips = memo(function CareTips() {
  return (
    <section className={styles.careCard} aria-labelledby="care-title">
      <div className={styles.cardTitleRow}>
        <h2 id="care-title">Caring for your crochet</h2>
        <span>Keep every stitch soft and beautiful</span>
      </div>
      <ul className={styles.careGrid}>
        {CARE_TIPS.map(({ title, text, Icon }) => (
          <li key={title} className={styles.careItem}>
            <span className={styles.careIcon}>
              <Icon fontSize="inherit" />
            </span>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
});

/* ---------- Page content ---------- */
function OrderConfirmedContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get('orderNumber') || '';
  const isCod = searchParams.get('cod') === 'true';

  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(Boolean(orderNumber));
  const [copied, setCopied] = useState<CopyKey | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!orderNumber) return;
    const controller = new AbortController();
    let cancelled = false;

    fetch(`/api/orders/status?orderNumber=${encodeURIComponent(orderNumber)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.order) setOrder(data.order);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingOrder(false);
      });

    return () => {
      cancelled = true;
      controller.abort(new DOMException('OrderConfirmedPage unmounted', 'AbortError'));
    };
  }, [orderNumber]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const copy = useCallback(async (text: string, key: CopyKey) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1800);
    } catch {
      // Clipboard not available: ignore
    }
  }, []);

  const handleTrackClick = useCallback(() => {
    try {
      sessionStorage.setItem('ditvi-crochet_track_order_num', orderNumber);
    } catch {
      // Ignore
    }
  }, [orderNumber]);

  const status = order?.shippingStatus || 'PROCESSING';
  const stepIndex = getStepIndex(status);
  const hasTracking = Boolean(order?.trackingNumber);
  const trackingNumber = order?.trackingNumber || 'Available after dispatch';
  const isCodOrder = isCod || order?.paymentMethod === 'COD';
  const paymentLabel = order?.paymentStatus || (isCod ? 'COD' : 'Verified');

  return (
    <div className={styles.page}>
      <BackgroundArt />

      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <div className={styles.confirmationGrid}>
          {/* Hero */}
          <section className={styles.heroCard}>
            <Celebration />

            <div className={styles.iconRing}>
              <svg className={styles.ringSvg} viewBox="0 0 100 100" aria-hidden="true">
                <circle className={styles.ringCircle} cx="50" cy="50" r="46" />
              </svg>
              <CheckIcon className={styles.ringCheck} />
            </div>

            <span className={styles.badge}>
              {isCodOrder ? (
                <PaymentsOutlinedIcon fontSize="inherit" />
              ) : (
                <VerifiedUserOutlinedIcon fontSize="inherit" />
              )}
              {isCodOrder ? 'Cash on Delivery' : 'Payment confirmed'}
            </span>

            <h1>
              Thank you for choosing <span className={styles.brand}>Ditvi Crochet</span>!
            </h1>
            <p className={styles.intro}>
              Your handmade crochet pieces are confirmed. Each one will be lovingly finished, checked
              and packed before dispatch, and we will keep you updated at every step of its journey
              to you.
            </p>

            <div className={styles.orderMeta}>
              <div className={styles.metaItem}>
                <span>Order number</span>
                <div className={styles.metaValueRow}>
                  <strong>{orderNumber ? `#${orderNumber}` : '—'}</strong>
                  {orderNumber && (
                    <button
                      type="button"
                      className={`${styles.copyBtn} ${copied === 'order' ? styles.copied : ''}`}
                      onClick={() => copy(orderNumber, 'order')}
                      aria-label="Copy order number"
                    >
                      {copied === 'order' ? (
                        <CheckIcon fontSize="inherit" />
                      ) : (
                        <ContentCopyIcon fontSize="inherit" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className={styles.metaItem}>
                <span>Estimated delivery</span>
                <strong>3–5 business days</strong>
              </div>
            </div>

            <div className={styles.actions}>
              <Link href="/track-order" onClick={handleTrackClick} className={styles.primaryAction}>
                <LocalShippingOutlinedIcon fontSize="inherit" />
                <span>Track your order</span>
              </Link>
              <Link href="/shop" className={styles.secondaryAction}>
                <span>Continue shopping</span>
                <ArrowForwardIcon fontSize="inherit" />
              </Link>
            </div>
          </section>

          {/* Delivery summary */}
          <aside className={styles.summaryCard}>
            <div className={styles.summaryTitle}>
              <LocalShippingOutlinedIcon />
              <h2>Delivery summary</h2>
            </div>

            <div className={styles.statusBlock}>
              <span className={styles.statusLabel}>Current status</span>
              <div className={styles.statusValue}>
                <span className={styles.statusDot} />
                {prettify(status)}
              </div>
            </div>

            <div className={styles.summaryRows} aria-busy={loadingOrder}>
              <div className={styles.summaryRow}>
                <span>Courier</span>
                {loadingOrder ? (
                  <span className={`${styles.skel} ${styles.skelW1}`} />
                ) : (
                  <strong>{order?.trackingCourier || 'Ditvi Express'}</strong>
                )}
              </div>
              <div className={styles.summaryRow}>
                <span>Tracking ID</span>
                {loadingOrder ? (
                  <span className={`${styles.skel} ${styles.skelW2}`} />
                ) : (
                  <strong className={styles.trackValue}>
                    {trackingNumber}
                    {hasTracking && (
                      <button
                        type="button"
                        className={`${styles.copyBtn} ${copied === 'track' ? styles.copied : ''}`}
                        onClick={() => copy(trackingNumber, 'track')}
                        aria-label="Copy tracking ID"
                      >
                        {copied === 'track' ? (
                          <CheckIcon fontSize="inherit" />
                        ) : (
                          <ContentCopyIcon fontSize="inherit" />
                        )}
                      </button>
                    )}
                  </strong>
                )}
              </div>
              <div className={styles.summaryRow}>
                <span>Payment</span>
                {loadingOrder ? (
                  <span className={`${styles.skel} ${styles.skelW1}`} />
                ) : (
                  <strong>{prettify(paymentLabel)}</strong>
                )}
              </div>
            </div>
          </aside>

          {/* Order journey */}
          <section className={styles.timelineCard} aria-labelledby="journey-title">
            <div className={styles.cardTitleRow}>
              <h2 id="journey-title">Your crochet journey</h2>
              <span>
                <Mail fontSize="inherit" /> We will email you at every update
              </span>
            </div>

            <ol className={styles.timeline}>
              {STEPS.map(({ title, sub, Icon }, i) => {
                const done = i < stepIndex || (stepIndex === 3 && i === 3);
                const current = i === stepIndex && !done;
                return (
                  <li
                    key={title}
                    className={`${styles.step} ${done ? styles.stepDone : ''} ${current ? styles.stepCurrent : ''
                      }`}
                    aria-current={current ? 'step' : undefined}
                  >
                    <div className={styles.stepIcon}>
                      <Icon fontSize="inherit" />
                    </div>
                    <div className={styles.stepText}>
                      <strong>{title}</strong>
                      <span>{sub}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <CareTips />
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

export default function OrderConfirmedPage() {
  return (
    <Suspense fallback={<div className={styles.page} />}>
      <OrderConfirmedContent />
    </Suspense>
  );
}