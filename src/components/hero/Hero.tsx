'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Gift, Heart, Scissors } from 'lucide-react';
import styles from './Hero.module.css';

/* ---------------------------------------------------------------------------
   Sample catalogue for the interactive showcase.
   Edit labels, prices and `href` values to match your real categories.
   --------------------------------------------------------------------------- */
type Shape = 'toy' | 'bag' | 'home' | 'wear';

const ITEMS: {
  id: string;
  label: string;
  title: string;
  note: string;
  price: string;
  href: string;
  shape: Shape;
}[] = [
    {
      id: 'amigurumi',
      label: 'Amigurumi',
      title: 'Little stuffed friends',
      note: 'Soft toys, stitched and stuffed by hand',
      price: 'Starting at ₹399',
      href: '/shop?category=amigurumi&page=1',
      shape: 'toy',
    },
    {
      id: 'bags',
      label: 'Bags',
      title: 'Everyday crochet bags',
      note: 'Sturdy stitches, made to carry daily',
      price: 'Starting at ₹699',
      href: '/shop?category=bags&page=1',
      shape: 'bag',
    },
    {
      id: 'home',
      label: 'Home decor',
      title: 'Doilies, coasters & wall pieces',
      note: 'Small details that warm up a room',
      price: 'Starting at ₹199',
      href: '/shop?category=home-decor&page=1',
      shape: 'home',
    },
    {
      id: 'wearables',
      label: 'Wearables',
      title: 'Beanies, scarves & more',
      note: 'Made in soft, skin-friendly yarn',
      price: 'Starting at ₹549',
      href: '/shop?category=wearables&page=1',
      shape: 'wear',
    },
  ];

/* Yarn shades, all mapped to colours defined in global.css */
const TONES = [
  { id: 'terra', label: 'Terracotta' },
  { id: 'gold', label: 'Natural yarn' },
  { id: 'cocoa', label: 'Cocoa' },
  { id: 'sage', label: 'Sage' },
  { id: 'blue', label: 'Dusty blue' },
  { id: 'blush', label: 'Blush' },
];

const PERKS = [
  { icon: Scissors, title: 'Handmade to order', sub: 'Every piece, one maker' },
  { icon: Heart, title: 'Soft, skin-friendly yarn', sub: 'Gentle on little hands too' },
  { icon: Gift, title: 'Gift-ready', sub: 'Wrapped with a handwritten note' },
];

/* Crochet bunting: flags hang along a curved string (viewBox is 1000 x 76) */
const FLAG_COUNT = 9;
const FLAGS = Array.from({ length: FLAG_COUNT }, (_, i) => {
  const t = (i + 0.5) / FLAG_COUNT;
  const y = (1 - t) * (1 - t) * 4 + 2 * (1 - t) * t * 76 + t * t * 4;
  return { i, x: t * 100, y, tone: TONES[i % TONES.length].id };
});

type CssVars = React.CSSProperties & Record<`--${string}`, string | number>;

function GrannySquare({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <rect x="5" y="5" width="90" height="90" rx="12" className={styles.gsOuter} />
      <rect x="19" y="19" width="62" height="62" rx="9" className={styles.gsMid} />
      <rect x="32" y="32" width="36" height="36" rx="6" className={styles.gsInner} />
      <circle cx="50" cy="50" r="7" className={styles.gsCore} />
    </svg>
  );
}

export default function Hero() {
  const [activeId, setActiveId] = useState(ITEMS[0].id);
  const [tone, setTone] = useState(TONES[0].id);
  const [wished, setWished] = useState<string[]>([]);
  const [squish, setSquish] = useState(false);
  const [swing, setSwing] = useState(false);

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const active = ITEMS.find((i) => i.id === activeId) ?? ITEMS[0];
  const isWished = wished.includes(active.id);

  /* Pointer: parallax for the whole hero, 3D tilt for the product */
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const root = rootRef.current;
    if (root) {
      const r = root.getBoundingClientRect();
      root.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
      root.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
    }
    const stage = stageRef.current;
    if (stage) {
      const s = stage.getBoundingClientRect();
      const x = (e.clientX - s.left) / s.width - 0.5;
      const y = (e.clientY - s.top) / s.height - 0.5;
      const clamp = (v: number) => Math.max(-0.6, Math.min(0.6, v));
      stage.style.setProperty('--tilt-x', `${(clamp(x) * 18).toFixed(2)}deg`);
      stage.style.setProperty('--tilt-y', `${(clamp(-y) * 14).toFixed(2)}deg`);
    }
  };

  const handlePointerLeave = () => {
    rootRef.current?.style.setProperty('--px', '0');
    rootRef.current?.style.setProperty('--py', '0');
    stageRef.current?.style.setProperty('--tilt-x', '0deg');
    stageRef.current?.style.setProperty('--tilt-y', '0deg');
  };

  const bump = () => {
    setSquish(true);
    window.setTimeout(() => setSquish(false), 500);
  };

  const kickYarn = () => {
    setSwing(true);
    window.setTimeout(() => setSwing(false), 2200);
  };

  const toggleWish = () =>
    setWished((w) => (w.includes(active.id) ? w.filter((id) => id !== active.id) : [...w, active.id]));

  return (
    <section
      ref={rootRef}
      className={styles.heroRoot}
      aria-labelledby="hero-title"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* ===================== Background: the crochet workshop ===================== */}
      <div className={styles.decor} aria-hidden="true">
        <div className={styles.poolOne} />
        <div className={styles.poolTwo} />
        <div className={styles.knit} />

        {/* A running stitch that wanders across the hero */}
        <svg className={styles.runningStitch} viewBox="0 0 1000 300" preserveAspectRatio="none" fill="none">
          <path
            className={styles.stitchLine}
            vectorEffect="non-scaling-stroke"
            d="M-20 230 C 150 130, 260 290, 420 210 S 700 120, 820 210 S 960 260, 1020 180"
          />
        </svg>

        {/* Granny squares */}
        <div className={`${styles.granny} ${styles.grannyA}`}><GrannySquare className={styles.grannySvg} /></div>
        <div className={`${styles.granny} ${styles.grannyB}`}><GrannySquare className={styles.grannySvg} /></div>
        <div className={`${styles.granny} ${styles.grannyC}`}><GrannySquare className={styles.grannySvg} /></div>

        {/* Loose yarn balls that drift with the pointer */}
        <div className={`${styles.bgBall} ${styles.toned} ${styles.ballA}`} data-tone="gold" />
        <div className={`${styles.bgBall} ${styles.toned} ${styles.ballB}`} data-tone="sage" />
        <div className={`${styles.bgBall} ${styles.toned} ${styles.ballC}`} data-tone="blush" />

        {/* Crossed crochet hooks */}
        <svg className={styles.hooks} viewBox="0 0 180 180" fill="none">
          <g className={styles.hookA}>
            <line x1="22" y1="162" x2="64" y2="120" className={styles.hookGrip} />
            <line x1="64" y1="120" x2="138" y2="46" className={styles.hookShaft} />
            <path d="M138 46 q 12 -12 22 -6 q -8 2 -10 10" className={styles.hookHead} />
          </g>
          <g className={styles.hookB}>
            <line x1="158" y1="162" x2="116" y2="120" className={styles.hookGrip} />
            <line x1="116" y1="120" x2="42" y2="46" className={styles.hookShaft} />
            <path d="M42 46 q -12 -12 -22 -6 q 8 2 10 10" className={styles.hookHead} />
          </g>
        </svg>

        {/* Stitched trim along the bottom edge */}
        <div className={styles.trim} />
      </div>

      {/* Crochet bunting along the top. Hover a flag to make it swing */}
      <div className={styles.bunting} aria-hidden="true">
        <svg className={styles.buntingString} viewBox="0 0 1000 76" preserveAspectRatio="none" fill="none">
          <path d="M0 4 Q 500 76 1000 4" vectorEffect="non-scaling-stroke" />
        </svg>
        {FLAGS.map((f) => (
          <span
            key={f.i}
            className={`${styles.flag} ${styles.toned}`}
            data-tone={f.tone}
            style={{ '--x': f.x, '--y': f.y, '--i': f.i } as CssVars}
          />
        ))}
      </div>

      {/* Hanging yarn ball (laptop and up). Click it to set it swinging */}
      <button
        type="button"
        className={`${styles.hang} ${swing ? styles.hangSwing : ''}`}
        onClick={kickYarn}
        aria-label="Give the hanging yarn ball a swing"
      >
        <span className={styles.hangThread} />
        <span className={`${styles.hangBall} ${styles.stitched} ${styles.toned}`} data-tone="terra" />
      </button>

      {/* ===================== Content ===================== */}
      <div className={styles.wrapper}>
        <div className={styles.grid}>
          {/* ---------- Left: message + actions ---------- */}
          <div className={styles.textColumn}>
            <p className={styles.badge}>
              <span className={styles.badgeDot} />
              Taking custom orders
            </p>

            <h1 id="hero-title" className={styles.title}>
              Handmade crochet, stitched slowly and made to be loved
            </h1>

            <p className={styles.subtitle}>
              Amigurumi, bags, home pieces and wearables, made by hand in soft yarn.
              Choose a shade, or send us your idea for a custom piece.
            </p>

            <div className={styles.actions}>
              <Link href="/shop" className={styles.ctaPrimary}>
                <span>Shop crochet</span>
                <ArrowRight size={18} />
              </Link>
              <Link href="/shop?custom=1" className={styles.ctaSecondary}>
                Request a custom piece
              </Link>
            </div>

            <ul className={styles.perks}>
              {PERKS.map(({ icon: Icon, title, sub }) => (
                <li key={title} className={styles.perk}>
                  <span className={styles.perkIcon}>
                    <Icon size={17} />
                  </span>
                  <span className={styles.perkText}>
                    <span className={styles.perkTitle}>{title}</span>
                    <span className={styles.perkSub}>{sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* ---------- Right: interactive showcase ---------- */}
          <div className={styles.visualColumn}>
            <div ref={stageRef} className={`${styles.stage} ${styles.toned}`} data-tone={tone}>
              <svg
                key={active.id}
                className={styles.thread}
                viewBox="0 0 400 400"
                fill="none"
                aria-hidden="true"
              >
                <path
                  className={styles.threadPath}
                  d="M-10 330 C 60 380, 120 250, 190 300 S 330 380, 410 250"
                />
                <path
                  className={styles.threadPathAlt}
                  d="M-10 70 C 80 20, 150 130, 230 80 S 340 20, 410 110"
                />
              </svg>

              <button
                type="button"
                key={`${active.id}-shape`}
                className={styles.shapeWrap}
                onClick={bump}
                aria-label={`Squish the ${active.label} sample`}
              >
                <span
                  className={`${styles.shape} ${styles.stitched} ${styles[active.shape]} ${squish ? styles.squish : ''
                    }`}
                >
                  {active.shape === 'toy' && <span className={styles.face} />}
                </span>
              </button>

              <div className={styles.infoCard} aria-live="polite">
                <div className={styles.infoText}>
                  <span className={styles.infoTitle}>{active.title}</span>
                  <span className={styles.infoNote}>{active.note}</span>
                  <span className={styles.infoPrice}>{active.price}</span>
                </div>
                <button
                  type="button"
                  className={`${styles.wish} ${isWished ? styles.wishOn : ''}`}
                  onClick={toggleWish}
                  aria-pressed={isWished}
                  aria-label={isWished ? `Remove ${active.label} from favourites` : `Save ${active.label} to favourites`}
                >
                  <Heart size={18} fill={isWished ? 'currentColor' : 'none'} />
                </button>
                <Link href={active.href} className={styles.infoLink} aria-label={`Shop ${active.label}`}>
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>

            <div className={styles.tabs} role="tablist" aria-label="Crochet categories">
              {ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={item.id === activeId}
                  className={`${styles.tab} ${item.id === activeId ? styles.tabActive : ''}`}
                  onClick={() => setActiveId(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className={styles.swatches} role="radiogroup" aria-label="Preview yarn shade">
              <span className={styles.swatchLabel}>Try a shade</span>
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === tone}
                  aria-label={t.label}
                  title={t.label}
                  data-tone={t.id}
                  className={`${styles.swatch} ${styles.toned} ${t.id === tone ? styles.swatchActive : ''}`}
                  onClick={() => setTone(t.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}