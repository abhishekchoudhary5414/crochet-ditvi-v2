'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Star, Quote, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './Testimonials.module.css';

type Tone = 'clay' | 'yarn' | 'sage' | 'sky';

interface Review {
  name: string;
  location: string;
  product: string;
  review: string;
  rating: number;
  tone: Tone;
}

const reviews: Review[] = [
  {
    name: 'Aditya Singhal',
    location: 'Bengaluru, Karnataka',
    product: 'Crochet Evil Eye Keychain',
    review:
      'I ordered a few keychains as return gifts and every guest asked where they came from. The stitching is neat, the colours are bright, and the packaging was gift-ready.',
    rating: 5,
    tone: 'clay',
  },
  {
    name: 'Pooja Iyer',
    location: 'Chennai, Tamil Nadu',
    product: 'Handmade Crochet Bracelet',
    review:
      'The yarn is so soft that I forget I am wearing it. I asked for a custom colour combination and the team matched it exactly. You can feel the care in every stitch.',
    rating: 5,
    tone: 'yarn',
  },
  {
    name: 'Rohan Deshmukh',
    location: 'Mumbai, Maharashtra',
    product: 'Crochet Bag Charm',
    review:
      'Delivery was quick and the charm looks even better in person. I had a question about sizing and the support team replied within minutes. Paying by UPI was smooth.',
    rating: 5,
    tone: 'sage',
  },
  {
    name: 'Meera Nair',
    location: 'Kochi, Kerala',
    product: 'Crochet Flower Hair Clip',
    review:
      'These clips are lightweight and hold well, and the flowers look just like the photos. My daughter wears one every day and it still looks new after many washes.',
    rating: 5,
    tone: 'sky',
  },
  {
    name: 'Karan Malhotra',
    location: 'New Delhi',
    product: 'Custom Crochet Gift Set',
    review:
      'I wanted a gift set in my sister’s favourite colours and they made it exactly that way. It arrived early, beautifully packed, and she loved it.',
    rating: 5,
    tone: 'clay',
  },
  {
    name: 'Sneha Kulkarni',
    location: 'Pune, Maharashtra',
    product: 'Crochet Car Hanging',
    review:
      'The finishing is clean and there are no loose threads anywhere. I picked cash on delivery and the whole order process was easy and honest.',
    rating: 5,
    tone: 'yarn',
  },
];

const SLIDE_MS = 450;
const AUTOPLAY_MS = 5000;

/* ---------- Decorative crochet SVGs (colour comes from CSS) ---------- */

const YarnBall = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <circle cx="58" cy="58" r="46" />
    <path d="M18 44c22 10 56 10 80-4" />
    <path d="M13 62c26 12 62 12 90-6" />
    <path d="M20 82c24 10 54 8 74-8" />
    <path d="M36 18c-8 26-6 56 6 82" />
    <path d="M62 12c-6 28-4 60 8 90" />
    <path d="M86 24c4 22 2 46-10 72" />
    <path d="M96 96c10 8 14 14 20 12" />
  </svg>
);

const Hook = () => (
  <svg viewBox="0 0 140 140" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 124 112 30" />
    <path d="M112 30c8-8 20-8 22 2 1 8-8 12-14 8" />
    <path d="M60 82 76 98" />
    <ellipse cx="68" cy="90" rx="10" ry="5" transform="rotate(45 68 90)" />
    <path d="M18 124 12 130" />
  </svg>
);

const Flower = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round">
    <circle cx="84" cy="60" r="16" />
    <circle cx="72" cy="81" r="16" />
    <circle cx="48" cy="81" r="16" />
    <circle cx="36" cy="60" r="16" />
    <circle cx="48" cy="39" r="16" />
    <circle cx="72" cy="39" r="16" />
    <circle cx="60" cy="60" r="9" strokeDasharray="none" />
  </svg>
);

const GrannySquare = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="10" y="10" width="100" height="100" rx="8" />
    <rect x="28" y="28" width="64" height="64" rx="6" />
    <circle cx="60" cy="60" r="12" strokeDasharray="none" />
    <path d="M10 10 28 28M110 10 92 28M10 110l18-18M110 110 92 92" strokeDasharray="none" />
  </svg>
);

const StitchChain = () => (
  <svg viewBox="0 0 220 30" fill="none" stroke="currentColor" strokeWidth="2.5">
    {Array.from({ length: 8 }).map((_, i) => (
      <ellipse key={i} cx={16 + i * 26} cy="15" rx="12" ry="7" />
    ))}
  </svg>
);

/* ---------- Component ---------- */

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('');

const getPerView = () => {
  if (typeof window === 'undefined') return 3;
  if (window.innerWidth < 640) return 1;
  if (window.innerWidth < 1024) return 2;
  return 3;
};

export default function Testimonials() {
  const total = reviews.length;

  const [perView, setPerView] = useState(3);
  const [pos, setPos] = useState(3); // index inside the extended (cloned) list
  const [animate, setAnimate] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const locked = useRef(false);
  const timer = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Clones on both sides make the loop seamless
  const extended = [
    ...reviews.slice(-perView),
    ...reviews,
    ...reviews.slice(0, perView),
  ];
  const realIndex = (((pos - perView) % total) + total) % total;

  // Cards per screen: 1 mobile, 2 tablet, 3 desktop
  useEffect(() => {
    const update = () => {
      const next = getPerView();
      setPerView((prev) => {
        if (prev !== next) {
          locked.current = false;
          setAnimate(false);
          setPos(next);
        }
        return next;
      });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  const moveTo = useCallback(
    (target: number) => {
      if (locked.current) return;
      locked.current = true;
      setAnimate(true);
      setPos(target);

      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        // After the slide ends, silently jump from a clone to the real card
        setAnimate(false);
        setPos((p) => (((p - perView) % total) + total) % total + perView);
        locked.current = false;
      }, reduceMotion ? 0 : SLIDE_MS);
    },
    [perView, total, reduceMotion]
  );

  const next = useCallback(() => moveTo(pos + 1), [moveTo, pos]);
  const prev = useCallback(() => moveTo(pos - 1), [moveTo, pos]);

  // Auto-advance, paused on hover / focus
  useEffect(() => {
    if (paused || reduceMotion) return;
    const id = window.setInterval(next, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion, next]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 45) (delta < 0 ? next : prev)();
    touchStartX.current = null;
  };

  const average = reviews.reduce((s, r) => s + r.rating, 0) / total;

  return (
    <section className={styles.section} aria-labelledby="testimonials-title">
      {/* Background crochet decorations */}
      <div className={styles.decor} aria-hidden="true">
        <span className={`${styles.deco} ${styles.decoYarn}`}><YarnBall /></span>
        <span className={`${styles.deco} ${styles.decoHook}`}><Hook /></span>
        <span className={`${styles.deco} ${styles.decoFlower}`}><Flower /></span>
        <span className={`${styles.deco} ${styles.decoGranny}`}><GrannySquare /></span>
        <span className={`${styles.deco} ${styles.decoChainTop}`}><StitchChain /></span>
        <span className={`${styles.deco} ${styles.decoChainBottom}`}><StitchChain /></span>
      </div>

      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="testimonials-title" className={styles.title}>
            Loved by our customers
          </h2>
          <span className={styles.stitchLine} aria-hidden="true" />
          <p className={styles.subtitle}>
            Real words from people who wear and gift our crochet pieces.
          </p>
          <div className={styles.summary}>
            <span className={styles.summaryStars} aria-hidden="true">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} className={styles.starFill} />
              ))}
            </span>
            <span className={styles.summaryText}>
              <strong>{average.toFixed(1)}</strong> from {total} verified orders
            </span>
          </div>
        </header>

        <div
          className={styles.slider}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div
            className={styles.viewport}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            role="region"
            aria-roledescription="carousel"
            aria-label="Customer reviews"
          >
            <div
              className={`${styles.track} ${animate ? styles.animated : ''}`}
              style={{ '--per-view': perView, '--pos': pos } as React.CSSProperties}
            >
              {extended.map((r, i) => {
                const isClone = i < perView || i >= perView + total;
                return (
                  <div
                    key={`${r.name}-${i}`}
                    className={styles.slide}
                    aria-hidden={isClone || undefined}
                  >
                    <article className={styles.card} data-tone={r.tone}>
                      <Quote size={44} className={styles.quoteIcon} aria-hidden="true" />

                      <div className={styles.stars} aria-label={`${r.rating} out of 5 stars`}>
                        {[...Array(r.rating)].map((_, s) => (
                          <Star key={s} size={17} className={styles.starFill} />
                        ))}
                      </div>

                      <blockquote className={styles.reviewText}>{r.review}</blockquote>

                      <div className={styles.productTag}>
                        <span>Bought</span>
                        <strong>{r.product}</strong>
                      </div>

                      <div className={styles.authorRow}>
                        <div className={styles.author}>
                          <span className={styles.avatar}>{getInitials(r.name)}</span>
                          <div>
                            <div className={styles.authorName}>{r.name}</div>
                            <div className={styles.authorLocation}>{r.location}</div>
                          </div>
                        </div>
                        <div className={styles.verifiedBadge}>
                          <CheckCircle size={14} aria-hidden="true" /> Verified
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.controls}>
            <button type="button" className={styles.arrow} onClick={prev} aria-label="Previous review">
              <ChevronLeft size={20} />
            </button>

            <div className={styles.dots}>
              {reviews.map((r, i) => (
                <button
                  key={r.name}
                  type="button"
                  className={`${styles.dot} ${i === realIndex ? styles.dotActive : ''}`}
                  onClick={() => moveTo(perView + i)}
                  aria-label={`Go to review ${i + 1} of ${total}`}
                  aria-current={i === realIndex}
                />
              ))}
            </div>

            <button type="button" className={styles.arrow} onClick={next} aria-label="Next review">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}