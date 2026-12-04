'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, ImagePlus } from 'lucide-react';
import styles from './Hero.module.css';

/* ---------------------------------------------------------------------------
   EDIT THIS LIST to add your own crochet photos.
   1. Put your images in /public/images/crochet/ (or any URL allowed in
      next.config.js).
   2. Change `image`, `alt`, text, price and `href` for each card.
   Works with 2 to 6 items. Tip: portrait or square photos, about 900 x 1000 px,
   under 300 KB.
   --------------------------------------------------------------------------- */
interface ShowcaseItem {
  id: string;
  label: string;
  title: string;
  note: string;
  price: string;
  href: string;
  image: string;
  alt: string;
}

const ITEMS: ShowcaseItem[] = [
  {
    id: 'amigurumi',
    label: 'Amigurumi',
    title: 'Little stuffed friends',
    note: 'Soft toys, stitched and stuffed by hand',
    price: 'Starting at ₹399',
    href: '/shop?category=amigurumi&page=1',
    image: '/images/crochet/amigurumi.jpg',
    alt: 'Handmade crochet amigurumi toy',
  },
  {
    id: 'bags',
    label: 'Bags',
    title: 'Everyday crochet bags',
    note: 'Sturdy stitches, made to carry daily',
    price: 'Starting at ₹699',
    href: '/shop?category=bags&page=1',
    image: '/images/crochet/bags.jpg',
    alt: 'Handmade crochet bag',
  },
  {
    id: 'home',
    label: 'Home decor',
    title: 'Doilies, coasters & wall pieces',
    note: 'Small details that warm up a room',
    price: 'Starting at ₹199',
    href: '/shop?category=home-decor&page=1',
    image: '/images/crochet/home-decor.jpg',
    alt: 'Handmade crochet home decor',
  },
  {
    id: 'wearables',
    label: 'Wearables',
    title: 'Beanies, scarves & more',
    note: 'Made in soft, skin-friendly yarn',
    price: 'Starting at ₹549',
    href: '/shop?category=wearables&page=1',
    image: '/images/crochet/wearables.jpg',
    alt: 'Handmade crochet beanie and scarf',
  },
];

const AUTOPLAY_MS = 6000;
const SWIPE_PX = 60;

/* Scallops of the crocheted doily behind the cards (computed once) */
const SCALLOPS = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  return {
    cx: Number((100 + Math.cos(a) * 85).toFixed(2)),
    cy: Number((100 + Math.sin(a) * 85).toFixed(2)),
  };
});

function Doily() {
  return (
    <svg className={styles.doily} viewBox="0 0 200 200" aria-hidden="true">
      <g className={styles.doilyScallops}>
        {SCALLOPS.map((s, i) => (
          <circle key={i} cx={s.cx} cy={s.cy} r="14" />
        ))}
      </g>
      <circle className={styles.doilyDisc} cx="100" cy="100" r="88" />
      <circle className={styles.doilyRound} cx="100" cy="100" r="76" />
      <circle className={styles.doilyRound} cx="100" cy="100" r="64" />
    </svg>
  );
}

function YarnBall({ turns }: { turns: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <g className={styles.ballSpin} style={{ transform: `rotate(${turns * 90}deg)` }}>
        <circle cx="46" cy="50" r="34" fill="currentColor" fillOpacity="0.18" />
        <path d="M13 42 Q46 64 79 38" />
        <path d="M16 60 Q46 82 74 64" />
        <path d="M30 20 Q54 46 68 80" />
        <path d="M14 52 Q30 32 58 18" />
      </g>
      <path d="M72 76 C88 84 78 94 96 92" />
    </svg>
  );
}

function CrochetHook() {
  return (
    <svg viewBox="0 0 170 26" aria-hidden="true">
      {/* hooked tip + shaft */}
      <path
        d="M40 13 H14 C6 13 4 6 10 5"
        fill="none"
        stroke="var(--secondary)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="36" y="10.5" width="40" height="5" rx="2.5" fill="var(--secondary)" />
      {/* thumb rest */}
      <rect x="62" y="6" width="26" height="14" rx="7" fill="var(--secondary)" />
      {/* handle */}
      <rect x="86" y="7" width="80" height="12" rx="6" fill="var(--primary)" />
      <rect x="100" y="7" width="3" height="12" fill="var(--primary-dark)" opacity="0.35" />
      <rect x="114" y="7" width="3" height="12" fill="var(--primary-dark)" opacity="0.35" />
    </svg>
  );
}

export default function Hero() {
  const [active, setActive] = useState(0);
  const [turns, setTurns] = useState(0); // total steps taken, drives the yarn ball roll
  const [wished, setWished] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);

  const deckRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const dragMoved = useRef(false);

  const count = ITEMS.length;

  const go = (index: number, direction = 1) => {
    setActive(((index % count) + count) % count);
    setTurns((t) => t + direction);
  };

  const next = () => go(active + 1, 1);
  const prev = () => go(active - 1, -1);

  const roleOf = (pos: number) => {
    if (pos === 0) return 'front';
    if (pos === 1) return 'next';
    if (pos === count - 1 && count > 2) return 'prev';
    if (pos === 2) return 'back';
    return 'hidden';
  };

  /* ---------- Pointer: hover tilt (mouse) and drag / swipe (all inputs) ---------- */
  const setVar = (name: string, value: string) => deckRef.current?.style.setProperty(name, value);

  const resetDrag = () => {
    setVar('--drag-x', '0px');
    setVar('--drag-n', '0');
    deckRef.current?.removeAttribute('data-dragging');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragStart.current = e.clientX;
    dragMoved.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const deck = deckRef.current;
    if (!deck) return;

    if (dragStart.current !== null) {
      const dx = e.clientX - dragStart.current;
      if (Math.abs(dx) > 6) {
        dragMoved.current = true;
        deck.setAttribute('data-dragging', 'true');
        setVar('--drag-x', `${dx}px`);
        setVar('--drag-n', String(Math.max(-12, Math.min(12, dx / 14))));
      }
      return;
    }

    if (e.pointerType !== 'mouse') return;
    const rect = deck.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setVar('--tilt-x', `${(x * 12).toFixed(2)}deg`);
    setVar('--tilt-y', `${(-y * 10).toFixed(2)}deg`);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    const dx = e.clientX - dragStart.current;
    dragStart.current = null;
    resetDrag();
    if (Math.abs(dx) > SWIPE_PX) (dx < 0 ? next : prev)();
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    endDrag(e);
    setVar('--tilt-x', '0deg');
    setVar('--tilt-y', '0deg');
    setPaused(false);
  };

  /* A drag must never count as a click on a card, link or button */
  const swallowClickAfterDrag = (e: React.MouseEvent) => {
    if (dragMoved.current) {
      e.preventDefault();
      e.stopPropagation();
      dragMoved.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  };

  const toggleWish = (id: string) =>
    setWished((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));

  const markFailed = (id: string) => setFailed((f) => (f.includes(id) ? f : [...f, id]));

  const current = ITEMS[active];

  return (
    <div
      className={styles.root}
      aria-roledescription="carousel"
      aria-label="Crochet categories"
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={deckRef}
        className={styles.deck}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={handlePointerLeave}
        onClickCapture={swallowClickAfterDrag}
      >
        {/* Backdrop: crocheted doily + a thread that is pulled again on every change */}
        <Doily />
        <svg className={styles.thread} viewBox="0 0 400 440" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path
            className={styles.threadRun}
            d="M24 412 C 70 330, 10 250, 62 170 S 40 80, 30 52"
            vectorEffect="non-scaling-stroke"
          />
          <path
            key={active}
            className={styles.threadDraw}
            pathLength={1}
            d="M24 412 C 70 330, 10 250, 62 170 S 40 80, 30 52"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Cards: the active one sits in front, neighbours peek out from behind */}
        {ITEMS.map((item, i) => {
          const pos = (i - active + count) % count;
          const role = roleOf(pos);
          const isFront = role === 'front';
          const hasImage = !failed.includes(item.id);
          const isWished = wished.includes(item.id);

          return (
            <article
              key={item.id}
              className={styles.card}
              data-role={role}
              aria-hidden={!isFront}
              onClick={() => {
                if (role === 'next' || role === 'back') go(i, 1);
                else if (role === 'prev') go(i, -1);
              }}
            >
              <div className={styles.frame}>
                <span className={styles.tape} aria-hidden="true" />

                <div className={styles.photo}>
                  {hasImage ? (
                    <Image
                      src={item.image}
                      alt={isFront ? item.alt : ''}
                      fill
                      sizes="(max-width: 640px) 70vw, (max-width: 1024px) 380px, 420px"
                      className={styles.img}
                      priority={i === 0}
                      draggable={false}
                      onError={() => markFailed(item.id)}
                    />
                  ) : (
                    <div className={styles.placeholder}>
                      <ImagePlus size={30} aria-hidden="true" />
                      <span>Add your {item.label.toLowerCase()} photo</span>
                    </div>
                  )}
                  <span className={styles.chip}>{item.label}</span>
                </div>

                <div className={styles.caption}>
                  <div className={styles.captionText}>
                    <h3 className={styles.cTitle}>{item.title}</h3>
                    <p className={styles.cNote}>{item.note}</p>
                    <span className={styles.cPrice}>{item.price}</span>
                  </div>

                  <button
                    type="button"
                    className={`${styles.wish} ${isWished ? styles.wishOn : ''}`}
                    onClick={() => toggleWish(item.id)}
                    aria-pressed={isWished}
                    aria-label={isWished ? `Remove ${item.label} from favourites` : `Save ${item.label} to favourites`}
                    tabIndex={isFront ? 0 : -1}
                  >
                    <Heart size={18} fill={isWished ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>

                  <Link
                    href={item.href}
                    className={styles.go}
                    aria-label={`Shop ${item.label}`}
                    tabIndex={isFront ? 0 : -1}
                    draggable={false}
                  >
                    <span className={styles.goText}>Shop</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}

        {/* Decorations on top of the cards */}
        <span className={styles.hook} aria-hidden="true">
          <CrochetHook />
        </span>
        <span className={styles.sticker} aria-hidden="true">
          <span>Hand</span>
          <span>made</span>
        </span>
        <span className={styles.ball} aria-hidden="true">
          <YarnBall turns={turns} />
        </span>
      </div>

      {/* A thread that is "pulled" while the timer runs: stitches fill in, then the next card shows */}
      <div className={styles.meta}>
        <span className={styles.metaLabel} aria-live="polite">
          {current.label}
        </span>
        <span className={styles.metaCount}>
          {active + 1} of {count}
        </span>
      </div>
      <div className={styles.progress} aria-hidden="true">
        <span
          key={active}
          className={styles.progressFill}
          style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
          data-paused={paused}
          onAnimationEnd={next}
        />
      </div>

      {/* Controls: arrows plus photo thumbnails */}
      <div className={styles.controls}>
        <button type="button" className={styles.arrow} onClick={prev} aria-label="Previous category">
          <ChevronLeft size={20} aria-hidden="true" />
        </button>

        <div className={styles.thumbs} role="tablist" aria-label="Choose a category">
          {ITEMS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={item.label}
              className={`${styles.thumb} ${i === active ? styles.thumbActive : ''}`}
              onClick={() => go(i, i > active ? 1 : -1)}
            >
              <span className={styles.thumbImg}>
                {failed.includes(item.id) ? (
                  <ImagePlus size={16} aria-hidden="true" />
                ) : (
                  <Image src={item.image} alt="" fill sizes="64px" className={styles.thumbPhoto} />
                )}
              </span>
              <span className={styles.thumbLabel}>{item.label}</span>
            </button>
          ))}
        </div>

        <button type="button" className={styles.arrow} onClick={next} aria-label="Next category">
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}