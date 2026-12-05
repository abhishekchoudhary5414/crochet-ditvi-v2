'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ArrowRight, ExternalLink } from 'lucide-react';
import styles from './PinterestGallery.module.css';
import { PINTEREST_HANDLE, PINTEREST_URL } from './PinterestPosts';

/* ------------------------------------------------------------------ */
/* Crochet background: one seamless tile of line-art crochet items,    */
/* repeated across the whole section. Colours come from CSS tokens.    */
/* ------------------------------------------------------------------ */

type Item = { id: string; x: number; y: number; w: number; h: number; r: number; tone: 'p' | 's' };

const TILE = 440;

const ITEMS: Item[] = [
  { id: 'yarn', x: 24, y: 20, w: 78, h: 78, r: -10, tone: 'p' },
  { id: 'hook', x: 250, y: 14, w: 84, h: 84, r: 8, tone: 's' },
  { id: 'granny', x: 150, y: 130, w: 66, h: 66, r: 6, tone: 's' },
  { id: 'heart', x: 340, y: 170, w: 60, h: 60, r: 12, tone: 'p' },
  { id: 'flower', x: 28, y: 214, w: 66, h: 66, r: -8, tone: 's' },
  { id: 'scissors', x: 230, y: 270, w: 62, h: 62, r: -18, tone: 'p' },
  { id: 'chain', x: 300, y: 340, w: 112, h: 28, r: -6, tone: 's' },
  { id: 'beanie', x: 110, y: 330, w: 68, h: 68, r: 8, tone: 'p' },
  { id: 'yarn', x: 360, y: 80, w: 44, h: 44, r: 20, tone: 's' },
  { id: 'flower', x: 150, y: 14, w: 40, h: 40, r: 14, tone: 'p' },
  { id: 'heart', x: 14, y: 350, w: 38, h: 38, r: -14, tone: 's' },
];

function CrochetBackground({ className }: { className?: string }) {
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        {/* yarn ball */}
        <symbol id="cb-yarn" viewBox="0 0 120 120">
          <circle cx="58" cy="58" r="46" />
          <path d="M18 44c22 10 56 10 80-4M13 62c26 12 62 12 90-6M20 82c24 10 54 8 74-8" />
          <path d="M36 18c-8 26-6 56 6 82M62 12c-6 28-4 60 8 90M86 24c4 22 2 46-10 72" />
          <path d="M96 96c10 8 14 14 20 12" />
        </symbol>

        {/* crochet hook */}
        <symbol id="cb-hook" viewBox="0 0 140 140">
          <path d="M18 124 112 30" />
          <path d="M112 30c8-8 20-8 22 2 1 8-8 12-14 8" />
          <path d="M60 82 76 98" />
          <ellipse cx="68" cy="90" rx="10" ry="5" transform="rotate(45 68 90)" />
        </symbol>

        {/* granny square */}
        <symbol id="cb-granny" viewBox="0 0 100 100">
          <rect x="8" y="8" width="84" height="84" rx="10" />
          <rect x="22" y="22" width="56" height="56" rx="7" strokeDasharray="2 7" />
          <rect x="36" y="36" width="28" height="28" rx="4" />
          <path d="M8 50h84M50 8v84" strokeDasharray="1 8" />
        </symbol>

        {/* amigurumi heart */}
        <symbol id="cb-heart" viewBox="0 0 100 100">
          <path d="M50 86C14 60 8 32 28 22c12-5 22 4 22 14 0-10 10-19 22-14 20 10 14 38-22 64Z" />
          <path d="M50 40v32" strokeDasharray="2 7" />
          <path d="M38 48l12 8 12-8" strokeDasharray="2 7" />
        </symbol>

        {/* crochet flower */}
        <symbol id="cb-flower" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="9" />
          <circle cx="74" cy="50" r="14" />
          <circle cx="62" cy="71" r="14" />
          <circle cx="38" cy="71" r="14" />
          <circle cx="26" cy="50" r="14" />
          <circle cx="38" cy="29" r="14" />
          <circle cx="62" cy="29" r="14" />
        </symbol>

        {/* scissors */}
        <symbol id="cb-scissors" viewBox="0 0 100 100">
          <circle cx="28" cy="80" r="11" />
          <circle cx="72" cy="80" r="11" />
          <path d="M34 70 66 12M66 70 34 12" />
        </symbol>

        {/* chain stitches */}
        <symbol id="cb-chain" viewBox="0 0 160 40">
          <ellipse cx="20" cy="20" rx="17" ry="10" />
          <ellipse cx="52" cy="20" rx="17" ry="10" />
          <ellipse cx="84" cy="20" rx="17" ry="10" />
          <ellipse cx="116" cy="20" rx="17" ry="10" />
          <ellipse cx="146" cy="20" rx="13" ry="10" />
        </symbol>

        {/* beanie with pom-pom */}
        <symbol id="cb-beanie" viewBox="0 0 100 100">
          <path d="M20 68C20 28 80 28 80 68" />
          <rect x="14" y="68" width="72" height="16" rx="6" />
          <path d="M30 68V52M42 68V42M54 68V42M66 68V52" strokeDasharray="2 6" />
          <circle cx="50" cy="22" r="10" />
        </symbol>

        <pattern id="crochet-bg-tile" width={TILE} height={TILE} patternUnits="userSpaceOnUse">
          <g fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {(['p', 's'] as const).map((tone) => (
              <g key={tone} className={tone === 'p' ? styles.tonePrimary : styles.toneSecondary} stroke="currentColor">
                {ITEMS.filter((it) => it.tone === tone).map((it, i) => (
                  <use
                    key={`${it.id}-${i}`}
                    href={`#cb-${it.id}`}
                    x={it.x}
                    y={it.y}
                    width={it.w}
                    height={it.h}
                    transform={`rotate(${it.r} ${it.x + it.w / 2} ${it.y + it.h / 2})`}
                  />
                ))}
              </g>
            ))}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#crochet-bg-tile)" />
    </svg>
  );
}

const Thread = () => (
  <svg className={styles.thread} viewBox="0 0 260 24" fill="none" aria-hidden="true">
    <path
      d="M4 14c14-12 24 12 38 0s24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      pathLength="1"
    />
  </svg>
);

/* ------------------------------------------------------------------ */

export function PinterestPinCard({
  embedUrl,
  url,
  title,
  index,
}: {
  embedUrl: string;
  url: string;
  title?: string;
  index: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const label = title || `Ditvi Crochet Pinterest pin ${index + 1}`;

  return (
    <article className={styles.card} data-tilt={index % 2 === 0 ? 'left' : 'right'}>
      <span className={styles.tape} aria-hidden="true" />

      <div className={styles.frame}>
        {!loaded && (
          <div className={styles.skeleton} aria-hidden="true">
            <Bookmark size={32} />
          </div>
        )}
        <iframe
          src={embedUrl}
          title={label}
          className={styles.iframe}
          data-loaded={loaded ? 'true' : 'false'}
          loading="lazy"
          scrolling="no"
          tabIndex={-1}
          onLoad={() => setLoaded(true)}
        />

        {/* Transparent layer: touch users can swipe past the iframe, and the whole pin is tappable */}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.shield}
          aria-label={`${label} – open on Pinterest`}
        >
          <span className={styles.hoverHint}>
            <ExternalLink size={16} aria-hidden="true" />
            Open on Pinterest
          </span>
        </a>

        <button
          type="button"
          className={styles.saveBtn}
          data-saved={saved ? 'true' : 'false'}
          aria-pressed={saved}
          aria-label={saved ? 'Remove from favourites' : 'Add to favourites'}
          onClick={() => setSaved((s) => !s)}
        >
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.cardFooter}>
        {title && <h3 className={styles.pinTitle}>{title}</h3>}
        <a href={url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
          View pin
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

interface DbPinterestPost {
  id: string;
  title: string;
  pinUrl: string;
  pinId: string;
  imageUrl: string;
}

const HOME_PINS = 8;

export default function PinterestGallery({ initialPins }: { initialPins?: DbPinterestPost[] }) {
  const [pins, setPins] = useState<DbPinterestPost[]>(initialPins ?? []);

  useEffect(() => {
    if (initialPins) return;
    fetch('/api/pinterest-pins')
      .then((res) => res.json())
      .then((data) => setPins(Array.isArray(data.posts) ? data.posts.slice(0, HOME_PINS) : []))
      .catch(() => setPins([]));
  }, [initialPins]);

  const trackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);

  // Mobile only: show how far through the swipe row the person is.
  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 0);
  }, []);

  const onScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(update);
  }, [update]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <section className={styles.section} aria-labelledby="pin-title">
      <CrochetBackground className={styles.bg} />
      <div className={styles.bgFade} aria-hidden="true" />

      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.avatar} aria-hidden="true">
              <Bookmark size={26} />
            </span>
            <h2 id="pin-title" className={styles.title}>
              Pinned for inspiration
            </h2>
            <Thread />
            <p className={styles.desc}>
              Crochet patterns, colour palettes and handmade gift ideas from our Pinterest boards.
            </p>
          </div>

          <a
            href={PINTEREST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.followBtn}
          >
            <Bookmark size={18} aria-hidden="true" />
            <span>{PINTEREST_HANDLE}</span>
            <span className={styles.followTag}>Follow</span>
          </a>
        </header>

        {pins.length > 0 ? (
          <>
            <div
              ref={trackRef}
              className={styles.grid}
              onScroll={onScroll}
              role="list"
              aria-label="Pinterest pins"
            >
              {pins.map((pin, i) => (
                <div role="listitem" className={styles.cell} key={`${pin.id}-${i}`}>
                  <PinterestPinCard
                    embedUrl={`https://assets.pinterest.com/ext/embed.html?id=${pin.pinId}`}
                    url={pin.pinUrl}
                    title={pin.title}
                    index={i}
                  />
                </div>
              ))}
            </div>

            <div className={styles.progress} aria-hidden="true">
              <span
                className={styles.progressBar}
                style={{ transform: `translateX(${progress * 150}%)` }}
              />
            </div>
          </>
        ) : (
          <p className={styles.empty}>
            No Pinterest pins are published yet. Add and publish pins from the admin dashboard.
          </p>
        )}

        <div className={styles.actions}>
          <Link href="/pinterest" className={styles.moreBtn}>
            Show more
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}