import React from 'react';
import styles from './About.module.css';

/**
 * Pure, static SVG decorations (server components, zero JS shipped).
 * Colours come from CSS classes in About.module.css that use global.css variables only.
 */

/** Repeating V-stitch texture, rendered once behind the whole page. */
export function StitchField() {
  return (
    <svg className={styles.stitchField} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="about-v-stitch" width="26" height="30" patternUnits="userSpaceOnUse">
          <path
            d="M4 4 L13 24 L22 4"
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#about-v-stitch)" />
    </svg>
  );
}

/** Large yarn ball with a thread tail that gently draws itself on load. */
export function YarnBall({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`${styles.yarnBall} ${className}`}
      viewBox="0 0 320 300"
      aria-hidden="true"
      focusable="false"
    >
      <circle className={styles.ballBody} cx="140" cy="130" r="104" />
      <g className={styles.ballLines}>
        <path d="M52 90 C100 60 180 62 228 100" />
        <path d="M38 126 C96 92 192 94 244 134" />
        <path d="M42 164 C100 130 196 134 240 170" />
        <path d="M60 200 C112 170 190 172 224 204" />
        <path d="M96 52 C60 110 70 190 118 232" />
        <path d="M148 28 C108 90 112 180 156 232" />
        <path d="M200 40 C168 100 172 180 200 226" />
      </g>
      <path
        className={styles.ballThread}
        d="M196 214 C250 250 250 276 290 268 C330 260 300 218 270 236 C244 252 262 284 224 288"
      />
      <circle className={styles.ballKnot} cx="224" cy="288" r="5" />
    </svg>
  );
}

/** Crochet hook, used as a quiet accent in section corners. */
export function CrochetHook({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`${styles.hook} ${className}`}
      viewBox="0 0 220 40"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className={styles.hookShaft}
        d="M8 20 H150 M150 20 C168 20 176 12 184 10 C192 8 196 14 190 18"
      />
      <rect className={styles.hookHandle} x="150" y="12" width="62" height="16" rx="8" />
    </svg>
  );
}

/** A row of chain stitches (the first stitch of almost every crochet piece). */
export function ChainStitches({ count = 14, className = '' }: { count?: number; className?: string }) {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <svg
      className={`${styles.chain} ${className}`}
      viewBox={`0 0 ${count * 22 + 8} 30`}
      aria-hidden="true"
      focusable="false"
    >
      {items.map((i) => (
        <ellipse key={i} className={styles.chainLoop} cx={16 + i * 22} cy="15" rx="12" ry="7" />
      ))}
    </svg>
  );
}