'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { Heart, Scissors, Sparkles } from 'lucide-react';
import styles from './Loader.module.css';

export interface LoaderProps {
  /** page: full-screen overlay · section: fills its container · inline: small spinner next to text */
  variant?: 'page' | 'section' | 'inline';
  /** Main line of text. Defaults depend on the variant. */
  message?: string;
  /** Rotating crochet tips under the message (page and section only). */
  showTips?: boolean;
  className?: string;
}

const DEFAULT_MESSAGE = 'Crocheting your page…';
const DEFAULT_INLINE_MESSAGE = 'Loading…';
const TIP_INTERVAL_MS = 2600;

const TIPS = [
  { Icon: Sparkles, text: 'Winding fresh yarn…' },
  { Icon: Scissors, text: 'Counting every stitch…' },
  { Icon: Heart, text: 'Weaving in the loose ends…' },
  { Icon: Sparkles, text: 'Almost ready, something cozy is on the way.' },
] as const;

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(' ');

/* ---------- Yarn ball + hook (pure SVG, animated with CSS only) ---------- */

const YarnBall = memo(function YarnBall() {
  return (
    <svg viewBox="0 0 200 140" className={styles.yarnSvg} aria-hidden="true" focusable="false">
      <g className={styles.ballGroup}>
        <circle className={styles.ball} cx="70" cy="62" r="42" />
        <path className={styles.wrap} d="M36 50 Q70 72 104 42" />
        <path className={styles.wrap} d="M32 66 Q70 92 108 62" />
        <path className={styles.wrap} d="M40 86 Q72 102 100 84" />
        <ellipse className={styles.shine} cx="52" cy="42" rx="11" ry="6" />
      </g>
      <path
        className={styles.thread}
        pathLength={100}
        d="M111 70 C140 74 150 96 128 104 C108 112 124 128 160 120"
      />
      <g className={styles.hookGroup}>
        <path className={styles.hook} d="M180 26 L152 116" />
        <path className={styles.hook} d="M152 116 Q149 123 142 121" />
      </g>
    </svg>
  );
});

/* ---------- Decorative background (rendered once, never re-renders) ---------- */

const Background = memo(function Background() {
  return (
    <svg
      className={styles.bg}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="dc-chain" width="36" height="20" patternUnits="userSpaceOnUse">
          <ellipse className={styles.chainLoop} cx="18" cy="10" rx="14" ry="6" />
        </pattern>
        <symbol id="dc-yarn" viewBox="0 0 40 40">
          <circle className={styles.symBall} cx="20" cy="20" r="16" />
          <path className={styles.symArc} d="M8 16 Q20 26 32 14" />
          <path className={styles.symArc} d="M6 24 Q20 34 34 22" />
        </symbol>
        <symbol id="dc-square" viewBox="0 0 60 60">
          <rect className={styles.symSquare} x="4" y="4" width="52" height="52" rx="8" />
          <rect className={styles.symSquare} x="14" y="14" width="32" height="32" rx="6" />
          <rect className={styles.symSquare} x="24" y="24" width="12" height="12" rx="4" />
        </symbol>
      </defs>

      {/* chain-stitch borders */}
      <rect x="0" y="0" width="1200" height="60" fill="url(#dc-chain)" />
      <rect x="0" y="740" width="1200" height="60" fill="url(#dc-chain)" />

      {/* loose threads */}
      <path className={styles.bgLine} d="M-20 220 C200 140 400 300 620 210 S1000 120 1220 230" />
      <path className={styles.bgLine} d="M-20 600 C220 680 420 520 640 610 S1000 700 1220 590" />

      {/* floating yarn balls and granny squares */}
      <use href="#dc-yarn" className={cx(styles.deco, styles.floatA)} x="80" y="110" width="90" height="90" />
      <use href="#dc-yarn" className={cx(styles.deco, styles.floatB)} x="1040" y="90" width="70" height="70" />
      <use href="#dc-yarn" className={cx(styles.deco, styles.floatB)} x="130" y="560" width="72" height="72" />
      <use href="#dc-yarn" className={cx(styles.deco, styles.floatA)} x="990" y="530" width="100" height="100" />
      <use href="#dc-square" className={cx(styles.deco, styles.spinSlow)} x="960" y="300" width="70" height="70" />
      <use href="#dc-square" className={cx(styles.deco, styles.spinSlow)} x="170" y="330" width="56" height="56" />
    </svg>
  );
});

/* ---------- Loader ---------- */

function Loader({ variant = 'page', message, showTips = true, className }: LoaderProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const [stitches, setStitches] = useState(0);
  const withTips = showTips && variant !== 'inline';

  /* The only timer: runs just for page/section loaders with tips, cleared on unmount */
  useEffect(() => {
    if (!withTips) return;
    const id = setInterval(() => setTipIndex((i) => (i + 1) % TIPS.length), TIP_INTERVAL_MS);
    return () => clearInterval(id);
  }, [withTips]);

  const addStitch = useCallback(() => setStitches((n) => n + 1), []);

  if (variant === 'inline') {
    return (
      <span className={cx(styles.inline, className)} role="status" aria-live="polite">
        <span className={styles.inlineBall}>
          <YarnBall />
        </span>
        <span className={styles.inlineText}>{message ?? DEFAULT_INLINE_MESSAGE}</span>
      </span>
    );
  }

  const { Icon, text } = TIPS[tipIndex];
  const popClass = stitches === 0 ? undefined : stitches % 2 ? styles.popA : styles.popB;

  return (
    <div className={cx(variant === 'page' ? styles.page : styles.section, className)} aria-busy="true">
      <Background />

      <div className={styles.content}>
        <span className={styles.brand}>
          <Scissors size={16} aria-hidden="true" />
          Ditvi Crochet
        </span>

        <button
          type="button"
          className={styles.yarnBtn}
          onClick={addStitch}
          aria-label="Tap the yarn ball to add a stitch"
        >
          <span className={cx(styles.yarnWrap, popClass)}>
            <YarnBall />
          </span>
        </button>

        <div className={styles.text} role="status" aria-live="polite">
          <p className={styles.title}>{message ?? DEFAULT_MESSAGE}</p>
        </div>

        <div className={styles.stitches} aria-hidden="true">
          <span className={styles.stitch} />
          <span className={styles.stitch} />
          <span className={styles.stitch} />
          <span className={styles.stitch} />
          <span className={styles.stitch} />
          <span className={styles.stitch} />
          <span className={styles.stitch} />
        </div>

        {withTips && (
          <p key={tipIndex} className={styles.tip} aria-hidden="true">
            <Icon size={16} />
            <span>{text}</span>
          </p>
        )}

        <p className={stitches === 0 ? styles.hint : styles.counter} aria-hidden="true">
          {stitches === 0
            ? 'Tap the yarn ball while you wait'
            : `${stitches} ${stitches === 1 ? 'stitch' : 'stitches'} made`}
        </p>
      </div>
    </div>
  );
}

export default memo(Loader);