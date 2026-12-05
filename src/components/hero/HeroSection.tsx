'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, ImagePlus, Leaf, Package, Palette, ShoppingBag } from 'lucide-react';
import { getWishlist, isInWishlist, toggleWishlistItem } from '@/lib/store-sync';
import styles from './HeroSection.module.css';

/* ==========================================================================
   1. CONTENT: edit text, links and photos here
   ========================================================================== */

const CONTENT = {
  title: 'Handmade crochet that feels as warm as it looks',
  text: 'Amigurumi, bags, home decor and wearables, made in small batches with soft, skin-friendly yarn. Pick a ready piece or ask for your own colours.',
  primary: { label: 'Shop crochet', href: '/shop' },
  secondary: { label: 'Order a custom piece', href: '/custom-order' },
};

const PROMISES = [
  { icon: Leaf, title: 'Soft, skin-friendly yarn', note: 'Gentle on babies and adults' },
  { icon: Palette, title: 'Your colours', note: 'Custom shades on request' },
  { icon: Package, title: 'Packed with care', note: 'Ready to gift' },
];

/*
  Showcase cards. The "Shop by category" pills are generated from this same
  list, so labels and links only need to be edited once.
  Images go in /public/images/crochet/ (portrait or square, ~900x1000px, <300KB).
  Works with 2 to 6 items.
*/
interface ShowcaseItem {
  id: string;
  productId: string | null;
  productSlug: string | null;
  label: string;
  title: string;
  note: string;
  price: string;
  href: string;
  image: string;
  categoryImage: string;
  alt: string;
}

const FALLBACK_ITEMS: ShowcaseItem[] = [
  {
    id: 'amigurumi',
    productId: null,
    productSlug: null,
    label: 'Amigurumi',
    title: 'Little stuffed friends',
    note: 'Soft toys, stitched and stuffed by hand',
    price: 'Starting at ₹399',
    href: '/shop?category=amigurumi&page=1',
    image: '/images/crochet/amigurumi.jpg',
    categoryImage: '/images/crochet/amigurumi.jpg',
    alt: 'Handmade crochet amigurumi toy',
  },
  {
    id: 'bags',
    productId: null,
    productSlug: null,
    label: 'Bags',
    title: 'Everyday crochet bags',
    note: 'Sturdy stitches, made to carry daily',
    price: 'Starting at ₹699',
    href: '/shop?category=bags&page=1',
    image: '/images/crochet/bags.jpg',
    categoryImage: '/images/crochet/bags.jpg',
    alt: 'Handmade crochet bag',
  },
  {
    id: 'home',
    productId: null,
    productSlug: null,
    label: 'Home decor',
    title: 'Doilies, coasters & wall pieces',
    note: 'Small details that warm up a room',
    price: 'Starting at ₹199',
    href: '/shop?category=home-decor&page=1',
    image: '/images/crochet/home-decor.jpg',
    categoryImage: '/images/crochet/home-decor.jpg',
    alt: 'Handmade crochet home decor',
  },
  {
    id: 'wearables',
    productId: null,
    productSlug: null,
    label: 'Wearables',
    title: 'Beanies, scarves & more',
    note: 'Made in soft, skin-friendly yarn',
    price: 'Starting at ₹549',
    href: '/shop?category=wearables&page=1',
    image: '/images/crochet/wearables.jpg',
    categoryImage: '/images/crochet/wearables.jpg',
    alt: 'Handmade crochet beanie and scarf',
  },
];

const AUTOPLAY_MS = 6000;
const SWIPE_PX = 60;
const DRAG_START_PX = 6;

/* ==========================================================================
   2. BACKDROP: crochet items drawn as SVG behind the hero
   Each piece: s = drawing, x/y = position, w = width, r = rotation (deg),
   tone = colour, drift = optional float (value = animation delay).
   ========================================================================== */

type Shape =
  | 'yarn' | 'hook' | 'granny' | 'flower' | 'heart' | 'beanie'
  | 'bunny' | 'chain' | 'doily' | 'button' | 'cross';
type Tone = 'tPrimary' | 'tSecondary' | 'tDark';

interface Piece {
  s: Shape;
  x: number;
  y: number;
  w: number;
  r?: number;
  tone: Tone;
  drift?: number;
}

/* height / width; anything not listed is square */
const RATIO: Partial<Record<Shape, number>> = { hook: 24 / 160, chain: 30 / 140 };

/* Desktop scene: 1440 x 820 */
const DESKTOP: Piece[] = [
  { s: 'yarn', x: 36, y: 56, w: 112, r: -12, tone: 'tPrimary', drift: 0 },
  { s: 'granny', x: 236, y: 26, w: 80, r: 10, tone: 'tSecondary' },
  { s: 'flower', x: 540, y: 46, w: 62, tone: 'tPrimary', drift: 2 },
  { s: 'cross', x: 706, y: 62, w: 24, tone: 'tDark' },
  { s: 'hook', x: 760, y: 24, w: 230, r: 26, tone: 'tSecondary' },
  { s: 'flower', x: 1040, y: 40, w: 56, tone: 'tDark' },
  { s: 'doily', x: 1190, y: 22, w: 150, tone: 'tSecondary', drift: 1 },
  { s: 'heart', x: 1372, y: 250, w: 40, r: -12, tone: 'tPrimary', drift: 3 },
  { s: 'button', x: 1336, y: 400, w: 58, tone: 'tPrimary' },
  { s: 'yarn', x: 1282, y: 626, w: 122, r: 16, tone: 'tSecondary', drift: 1.5 },
  { s: 'granny', x: 1040, y: 704, w: 86, r: -14, tone: 'tPrimary' },
  { s: 'beanie', x: 852, y: 686, w: 92, r: 10, tone: 'tSecondary', drift: 2.5 },
  { s: 'cross', x: 770, y: 748, w: 22, tone: 'tPrimary' },
  { s: 'heart', x: 650, y: 716, w: 44, r: 14, tone: 'tPrimary' },
  { s: 'bunny', x: 330, y: 680, w: 98, r: 8, tone: 'tPrimary', drift: 0.5 },
  { s: 'cross', x: 474, y: 744, w: 24, tone: 'tSecondary' },
  { s: 'chain', x: 112, y: 700, w: 150, r: -6, tone: 'tDark' },
  { s: 'beanie', x: 18, y: 330, w: 98, r: -8, tone: 'tSecondary' },
  { s: 'cross', x: 70, y: 250, w: 22, tone: 'tPrimary' },
];

/* Mobile scene: 400 x 900 */
const MOBILE: Piece[] = [
  { s: 'yarn', x: -10, y: 18, w: 74, r: -12, tone: 'tPrimary', drift: 0 },
  { s: 'hook', x: 238, y: 36, w: 130, r: 28, tone: 'tSecondary' },
  { s: 'granny', x: 326, y: 120, w: 54, r: 10, tone: 'tSecondary' },
  { s: 'cross', x: 20, y: 150, w: 18, tone: 'tDark' },
  { s: 'flower', x: 8, y: 392, w: 46, tone: 'tPrimary', drift: 2 },
  { s: 'beanie', x: 332, y: 430, w: 58, r: 8, tone: 'tSecondary' },
  { s: 'chain', x: 14, y: 610, w: 92, r: -6, tone: 'tDark' },
  { s: 'doily', x: 292, y: 586, w: 90, tone: 'tSecondary', drift: 1 },
  { s: 'heart', x: 40, y: 800, w: 34, r: -10, tone: 'tPrimary', drift: 3 },
  { s: 'yarn', x: 150, y: 826, w: 60, r: 14, tone: 'tSecondary' },
  { s: 'bunny', x: 306, y: 794, w: 70, r: 8, tone: 'tPrimary', drift: 0.5 },
  { s: 'cross', x: 250, y: 850, w: 16, tone: 'tPrimary' },
];

/* One running thread weaving through each scene */
const THREAD_DESKTOP = 'M-20 520 C 200 440, 260 640, 520 600 S 900 770, 1100 650 S 1380 520, 1470 570';
const THREAD_MOBILE = 'M-10 300 C 80 330, 40 520, 190 540 S 380 700, 410 760';

/* Points on a circle, rounded so server and client markup always match */
const ring = (n: number, cx: number, cy: number, r: number, offset = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + offset;
    return {
      cx: Number((cx + Math.cos(a) * r).toFixed(2)),
      cy: Number((cy + Math.sin(a) * r).toFixed(2)),
    };
  });

/* Static geometry, computed once at module load */
const PETALS = ring(6, 50, 50, 24);
const DOILY_EDGE = ring(12, 50, 50, 38);
const SCALLOPS = ring(18, 100, 100, 85);
const CHAIN_LINKS = [18, 44, 70, 96, 122];

function renderPieces(pieces: Piece[]) {
  return pieces.map((p, i) => {
    const h = p.w * (RATIO[p.s] ?? 1);
    const floats = p.drift !== undefined;
    return (
      <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r ?? 0} ${p.w / 2} ${h / 2})`}>
        <g
          className={floats ? styles.drift : undefined}
          style={floats ? { animationDelay: `-${p.drift! * 3}s` } : undefined}
        >
          <use href={`#cb-${p.s}`} width={p.w} height={h} className={`${styles.piece} ${styles[p.tone]}`} />
        </g>
      </g>
    );
  });
}

/* The scenes never change, so the elements are built once and reused on every render */
const DESKTOP_PIECES = renderPieces(DESKTOP);
const MOBILE_PIECES = renderPieces(MOBILE);

const { line, soft, solid } = styles;

const BACKDROP_DEFS = (
  <svg className={styles.defs} focusable="false">
    <defs>
      <symbol id="cb-yarn" viewBox="0 0 100 100">
        <circle className={soft} cx="46" cy="48" r="34" />
        <path className={line} d="M14 40 Q46 62 78 36" />
        <path className={line} d="M16 58 Q46 80 74 62" />
        <path className={line} d="M30 18 Q54 44 68 78" />
        <path className={line} d="M14 50 Q30 30 58 16" />
        <path className={line} d="M72 74 C88 82 80 94 96 92" />
      </symbol>

      <symbol id="cb-hook" viewBox="0 0 160 24">
        <path className={line} d="M30 12 H12 C5 12 3 5 9 4" />
        <rect className={soft} x="28" y="9" width="36" height="6" rx="3" />
        <rect className={soft} x="52" y="5" width="24" height="14" rx="7" />
        <rect className={soft} x="74" y="7" width="82" height="10" rx="5" />
      </symbol>

      <symbol id="cb-granny" viewBox="0 0 100 100">
        <rect className={soft} x="8" y="8" width="84" height="84" rx="12" />
        <rect className={line} x="22" y="22" width="56" height="56" rx="8" strokeDasharray="4 5" />
        <circle className={line} cx="50" cy="50" r="12" />
        <circle className={solid} cx="50" cy="50" r="4" />
        {[30, 70].flatMap((y) => [30, 70].map((x) => <circle key={`${x}-${y}`} className={line} cx={x} cy={y} r="5" />))}
      </symbol>

      <symbol id="cb-flower" viewBox="0 0 100 100">
        {PETALS.map((p, i) => (
          <circle key={i} className={soft} cx={p.cx} cy={p.cy} r="14" />
        ))}
        <circle className={soft} cx="50" cy="50" r="11" />
        <circle className={solid} cx="50" cy="50" r="3.5" />
      </symbol>

      <symbol id="cb-heart" viewBox="0 0 100 100">
        <path
          className={soft}
          d="M50 84 C14 58 10 32 28 22 C40 16 48 24 50 30 C52 24 60 16 72 22 C90 32 86 58 50 84 Z"
        />
        <path className={line} d="M32 34 Q36 30 42 32" />
      </symbol>

      <symbol id="cb-beanie" viewBox="0 0 100 100">
        <circle className={soft} cx="50" cy="16" r="10" />
        <path className={soft} d="M18 62 C18 34 34 24 50 24 C66 24 82 34 82 62 Z" />
        <rect className={soft} x="14" y="60" width="72" height="22" rx="9" />
        <path className={line} d="M26 65 V77 M38 65 V77 M50 65 V77 M62 65 V77 M74 65 V77" />
      </symbol>

      <symbol id="cb-bunny" viewBox="0 0 100 100">
        <ellipse className={soft} cx="36" cy="18" rx="7" ry="16" />
        <ellipse className={soft} cx="64" cy="18" rx="7" ry="16" />
        <ellipse className={soft} cx="50" cy="78" rx="22" ry="18" />
        <circle className={soft} cx="50" cy="46" r="21" />
        <circle className={solid} cx="43" cy="44" r="2.6" />
        <circle className={solid} cx="57" cy="44" r="2.6" />
        <path className={line} d="M46 52 Q50 56 54 52" />
      </symbol>

      <symbol id="cb-chain" viewBox="0 0 140 30">
        {CHAIN_LINKS.map((cx) => (
          <ellipse key={cx} className={line} cx={cx} cy="15" rx="14" ry="8" />
        ))}
      </symbol>

      <symbol id="cb-doily" viewBox="0 0 100 100">
        <g className={line}>
          {DOILY_EDGE.map((p, i) => (
            <circle key={i} cx={p.cx} cy={p.cy} r="9" />
          ))}
        </g>
        <circle className={soft} cx="50" cy="50" r="36" />
        <circle className={line} cx="50" cy="50" r="26" strokeDasharray="2 5" />
        <circle className={line} cx="50" cy="50" r="15" strokeDasharray="2 5" />
        <circle className={solid} cx="50" cy="50" r="3" />
      </symbol>

      <symbol id="cb-button" viewBox="0 0 100 100">
        <circle className={soft} cx="50" cy="50" r="38" />
        <circle className={line} cx="50" cy="50" r="28" />
        {[42, 58].flatMap((y) => [42, 58].map((x) => <circle key={`${x}-${y}`} className={solid} cx={x} cy={y} r="3.6" />))}
        <path className={line} d="M42 42 L58 58 M58 42 L42 58" />
      </symbol>

      <symbol id="cb-cross" viewBox="0 0 30 30">
        <path className={line} d="M6 6 L24 24 M24 6 L6 24" />
      </symbol>
    </defs>
  </svg>
);

const BACKDROP = (
  <div className={styles.backdrop} aria-hidden="true">
    {BACKDROP_DEFS}

    <svg
      className={`${styles.scene} ${styles.desk}`}
      viewBox="0 0 1440 820"
      preserveAspectRatio="xMidYMid slice"
      focusable="false"
    >
      <path className={styles.bgThread} d={THREAD_DESKTOP} />
      {DESKTOP_PIECES}
    </svg>

    <svg
      className={`${styles.scene} ${styles.mob}`}
      viewBox="0 0 400 900"
      preserveAspectRatio="xMidYMid slice"
      focusable="false"
    >
      <path className={styles.bgThread} d={THREAD_MOBILE} />
      {MOBILE_PIECES}
    </svg>

    {/* Keeps the text area calm so items never fight with the words */}
    <div className={styles.fade} />
  </div>
);

/* ==========================================================================
   3. SHOWCASE: photo-card carousel
   ========================================================================== */

const DECK_THREAD = 'M24 412 C 70 330, 10 250, 62 170 S 40 80, 30 52';

function roleOf(pos: number, count: number) {
  if (pos === 0) return 'front';
  if (pos === 1) return 'next';
  if (pos === count - 1 && count > 2) return 'prev';
  if (pos === 2) return 'back';
  return 'hidden';
}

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
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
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
      <path className={styles.hookTip} d="M40 13 H14 C6 13 4 6 10 5" />
      <rect className={styles.hookMetal} x="36" y="10.5" width="40" height="5" rx="2.5" />
      <rect className={styles.hookMetal} x="62" y="6" width="26" height="14" rx="7" />
      <rect className={styles.hookHandle} x="86" y="7" width="80" height="12" rx="6" />
      <rect className={styles.hookGrip} x="100" y="7" width="3" height="12" />
      <rect className={styles.hookGrip} x="114" y="7" width="3" height="12" />
    </svg>
  );
}

function Showcase({ items }: { items: ShowcaseItem[] }) {
  const count = items.length;
  const [active, setActive] = useState(0);
  const [turns, setTurns] = useState(0); // total steps taken, drives the yarn ball roll
  const [wished, setWished] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  const deckRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const dragMoved = useRef(false);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    const syncWishes = () => {
      setWished((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          if (item.productId) next[item.id] = isInWishlist(item.productId);
        });
        return next;
      });
    };

    syncWishes();
    window.addEventListener('ditvi-crochet_wishlist_updated', syncWishes);
    return () => window.removeEventListener('ditvi-crochet_wishlist_updated', syncWishes);
  }, [items]);

  const toggleWish = (item: ShowcaseItem) => {
    if (!item.productId) return;

    const result = toggleWishlistItem({
      id: item.productId,
      name: item.title,
      slug: item.productSlug || item.id,
      price: 0,
      image: item.image,
    });

    setWished((wish) => ({ ...wish, [item.id]: result.wishlisted }));
  };

  const go = (index: number, direction = 1) => {
    setActive(((index % count) + count) % count);
    setTurns((t) => t + direction);
  };
  const next = () => go(active + 1, 1);
  const prev = () => go(active - 1, -1);

  /* ---------- Pointer: hover tilt (mouse) and drag / swipe (all inputs) ---------- */
  const setVars = (vars: Record<string, string>) => {
    const el = deckRef.current;
    if (el) for (const k in vars) el.style.setProperty(k, vars[k]);
  };

  const resetDrag = () => {
    setVars({ '--drag-x': '0px', '--drag-n': '0' });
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
      if (Math.abs(dx) > DRAG_START_PX) {
        dragMoved.current = true;
        deck.setAttribute('data-dragging', 'true');
        setVars({ '--drag-x': `${dx}px`, '--drag-n': String(Math.max(-12, Math.min(12, dx / 14))) });
      }
      return;
    }

    if (e.pointerType !== 'mouse') return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const rect = deck.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width - 0.5;
      const y = (clientY - rect.top) / rect.height - 0.5;
      setVars({ '--tilt-x': `${(x * 12).toFixed(2)}deg`, '--tilt-y': `${(-y * 10).toFixed(2)}deg` });
    });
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
    cancelAnimationFrame(raf.current);
    setVars({ '--tilt-x': '0deg', '--tilt-y': '0deg' });
    setHovered(false);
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
    else if (e.key === 'ArrowLeft') prev();
  };

  const markFailed = (id: string) => setFailed((failedMap) => (failedMap[id] ? failedMap : { ...failedMap, [id]: true }));

  return (
    <div
      className={styles.carousel}
      aria-roledescription="carousel"
      aria-label="Crochet categories"
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={deckRef}
        className={styles.deck}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={handlePointerLeave}
        onClickCapture={swallowClickAfterDrag}
      >
        {/* Crocheted doily + a thread that is pulled again on every change */}
        <Doily />
        <svg className={styles.deckThread} viewBox="0 0 400 440" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path className={styles.threadRun} d={DECK_THREAD} vectorEffect="non-scaling-stroke" />
          <path
            key={active}
            className={styles.threadDraw}
            pathLength={1}
            d={DECK_THREAD}
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Cards: the active one sits in front, neighbours peek out from behind */}
        {items.map((item, i) => {
          const role = roleOf((i - active + count) % count, count);
          const isFront = role === 'front';
          const isWished = !!wished[item.id];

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
                  {failed[item.id] ? (
                    <div className={styles.placeholder}>
                      <ImagePlus size={30} aria-hidden="true" />
                      <span>Add your {item.label.toLowerCase()} photo</span>
                    </div>
                  ) : (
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
                    onClick={() => toggleWish(item)}
                    aria-pressed={isWished}
                    aria-label={isWished ? `Remove ${item.label} from favourites` : `Save ${item.label} to favourites`}
                    tabIndex={isFront ? 0 : -1}
                  >
                    <Heart size={18} fill={isWished ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>

                  <Link
                    href={item.href}
                    className={styles.go}
                    aria-label={`Shop ${item.label} category`}
                    tabIndex={isFront ? 0 : -1}
                    draggable={false}
                  >
                    <span className={styles.goText}>Shop category</span>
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

      {/* Progress thread: stitches fill in, then the next card shows */}
      <div className={styles.meta}>
        <span className={styles.metaLabel} aria-live="polite">
          {items[active].label}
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
          {items.map((item, i) => (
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
                {failed[item.id] ? (
                  <ImagePlus size={16} aria-hidden="true" />
                ) : (
                  <Image src={item.categoryImage} alt="" fill sizes="70px" className={styles.thumbPhoto} />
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

/* ==========================================================================
   4. HERO SECTION
   ========================================================================== */

export default function HeroSection({ heroProducts = [] }: HeroSectionProps) {
  const items = heroProducts.length > 0 ? toHeroItems(heroProducts) : FALLBACK_ITEMS;

  return (
    <section className={styles.section} aria-labelledby="hero-title">
      {BACKDROP}

      <div className={styles.inner}>
        {/* ---------- Left: message ---------- */}
        <div className={styles.content}>
          <h1 id="hero-title" className={styles.title}>
            {CONTENT.title}
          </h1>

          {/* Hand-stitched line that draws itself once on load */}
          <svg className={styles.stitch} viewBox="0 0 220 16" fill="none" aria-hidden="true">
            <path pathLength={1} d="M2 8 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" />
          </svg>

          <p className={styles.text}>{CONTENT.text}</p>

          <div className={styles.actions}>
            <Link href={CONTENT.primary.href} className={`${styles.btn} ${styles.primary}`}>
              <ShoppingBag size={18} aria-hidden="true" />
              <span>{CONTENT.primary.label}</span>
              <ArrowRight size={18} className={styles.arrowIcon} aria-hidden="true" />
            </Link>
            <Link href={CONTENT.secondary.href} className={`${styles.btn} ${styles.secondary}`}>
              {CONTENT.secondary.label}
            </Link>
          </div>

          <nav className={styles.cats} aria-label="Shop by category">
            <span className={styles.catsLabel}>Shop by category</span>
            <ul className={styles.catList}>
              {items.map(({ id, label, href }) => (
                <li key={id}>
                  <Link href={href} className={styles.pill}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ul className={styles.promises}>
            {PROMISES.map(({ icon: Icon, title, note }) => (
              <li key={title} className={styles.promise}>
                <span className={styles.promiseIcon}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className={styles.promiseText}>
                  <strong>{title}</strong>
                  <span>{note}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* ---------- Right: showcase ---------- */}
        <div className={styles.showcase}>
          <Showcase items={items} />
        </div>
      </div>
    </section>
  );
}

interface HeroProduct {
  category: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    imageUrl?: string | null;
    driveFileId?: string | null;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    shortDescription: string;
    price: number;
    primaryImage: string | null;
    primaryImageUrl?: string | null;
    media?: Array<{ url?: string }>;
  } | null;
}

interface HeroSectionProps {
  heroProducts?: HeroProduct[];
}

function toHeroItems(heroProducts: HeroProduct[]): ShowcaseItem[] {
  return heroProducts.map(({ category, product }) => {
    const driveImage = category.driveFileId
      ? `https://drive.google.com/thumbnail?id=${category.driveFileId}&sz=w800`
      : '';

    const categoryImage = category.imageUrl || driveImage || '';
    const productImage = product?.primaryImage || product?.primaryImageUrl || product?.media?.[0]?.url || '';

    return {
      id: category.id,
      productId: product?.id ?? null,
      productSlug: product?.slug ?? null,
      label: category.name,
      title: product?.name || category.name,
      note: category.description || product?.shortDescription || `Explore ${category.name}`,
      price: product
        ? `Starting at ₹${Math.round(Number(product.price) || 0).toLocaleString('en-IN')}`
        : 'Explore this category',
      href: `/shop?category=${encodeURIComponent(category.slug)}&page=1`,
      image: productImage || categoryImage || '/images/crochet/amigurumi.jpg',
      categoryImage: categoryImage || productImage || '/images/crochet/amigurumi.jpg',
      alt: `${product?.name || category.name} - ${category.name}`,
    };
  });
}