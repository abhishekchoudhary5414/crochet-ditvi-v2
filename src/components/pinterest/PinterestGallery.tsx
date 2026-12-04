'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ArrowRight, ArrowLeft, ExternalLink } from 'lucide-react';
import styles from './PinterestGallery.module.css';
import { PINTEREST_POSTS, PINTEREST_URL, PINTEREST_HANDLE } from './PinterestPosts';

const VISIBLE_PINS = 6;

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
    </svg>
);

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

                {/* Transparent layer: lets touch users swipe past the iframe and makes the whole pin tappable */}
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

export default function PinterestGallery() {
    const pins = PINTEREST_POSTS.slice(0, VISIBLE_PINS);
    const trackRef = useRef<HTMLDivElement>(null);
    const rafRef = useRef<number | null>(null);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);
    const [progress, setProgress] = useState(0);
    const [hasOverflow, setHasOverflow] = useState(false);

    const update = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        const max = el.scrollWidth - el.clientWidth;
        setHasOverflow(max > 4);
        setCanPrev(el.scrollLeft > 4);
        setCanNext(el.scrollLeft < max - 4);
        setProgress(max > 0 ? el.scrollLeft / max : 0);
    }, []);

    const onScroll = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(update);
    }, [update]);

    useEffect(() => {
        update();
        const el = trackRef.current;
        if (!el) return;
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => {
            ro.disconnect();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [update, pins.length]);

    const scrollByCard = (dir: 1 | -1) => {
        const el = trackRef.current;
        if (!el) return;
        const card = el.querySelector('article') as HTMLElement | null;
        const gap = parseFloat(getComputedStyle(el).columnGap || '16') || 16;
        const step = card ? card.offsetWidth + gap : el.clientWidth * 0.8;
        el.scrollBy({ left: dir * step, behavior: 'smooth' });
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            scrollByCard(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            scrollByCard(-1);
        }
    };

    return (
        <section className={styles.section} aria-labelledby="pin-title">
            <div className={styles.decor} aria-hidden="true">
                <span className={`${styles.deco} ${styles.d1}`}><YarnBall /></span>
                <span className={`${styles.deco} ${styles.d2}`}><Hook /></span>
                <span className={`${styles.deco} ${styles.d3}`}><Hook /></span>
                <span className={`${styles.deco} ${styles.d4}`}><YarnBall /></span>
            </div>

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
                            className={styles.track}
                            onScroll={onScroll}
                            onKeyDown={onKeyDown}
                            role="region"
                            aria-label="Pinterest pins, scroll horizontally"
                            tabIndex={0}
                        >
                            {pins.map((pin, i) => (
                                <PinterestPinCard
                                    key={`${pin.url}-${i}`}
                                    embedUrl={pin.embedUrl}
                                    url={pin.url}
                                    title={pin.title}
                                    index={i}
                                />
                            ))}
                        </div>

                        <div className={styles.controls} data-hidden={hasOverflow ? 'false' : 'true'}>
                            <button
                                type="button"
                                className={styles.arrow}
                                onClick={() => scrollByCard(-1)}
                                disabled={!canPrev}
                                aria-label="Previous pins"
                            >
                                <ArrowLeft size={18} aria-hidden="true" />
                            </button>

                            <div className={styles.progress} aria-hidden="true">
                                <span
                                    className={styles.progressBar}
                                    style={{ transform: `translateX(${progress * 150}%)` }}
                                />
                            </div>

                            <button
                                type="button"
                                className={styles.arrow}
                                onClick={() => scrollByCard(1)}
                                disabled={!canNext}
                                aria-label="Next pins"
                            >
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        </div>
                    </>
                ) : (
                    <p className={styles.empty}>
                        Paste your Pinterest pin URLs in <code>src/components/pinterest/PinterestPosts.ts</code> to
                        show them here.
                    </p>
                )}

                <div className={styles.actions}>
                    <Link href="/pinterest" className={styles.moreBtn}>
                        Browse all pins
                        <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    );
}