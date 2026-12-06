import React from 'react';
import styles from './BlogList.module.css';

/** Static SVG decor (server components, no JS shipped). Colours come from CSS classes only. */

/** Soft V-stitch texture behind the whole page. */
export function StitchField() {
  return (
    <svg className={styles.stitchField} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="blog-v-stitch" width="26" height="30" patternUnits="userSpaceOnUse">
          <path d="M4 4 L13 24 L22 4" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#blog-v-stitch)" />
    </svg>
  );
}

/** Crochet flower motif for the hero. */
export function FlowerMotif({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.flower} ${className}`} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <g className={styles.petals}>
        <circle cx="100" cy="46" r="34" />
        <circle cx="152" cy="84" r="34" />
        <circle cx="132" cy="144" r="34" />
        <circle cx="68" cy="144" r="34" />
        <circle cx="48" cy="84" r="34" />
      </g>
      <circle className={styles.flowerCore} cx="100" cy="100" r="26" />
      <circle className={styles.flowerStitch} cx="100" cy="100" r="14" />
    </svg>
  );
}

/** Loose thread that draws itself once. */
export function ThreadWave({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.thread} ${className}`} viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        className={styles.threadPath}
        d="M0 40 C60 0 120 80 180 40 C240 0 300 80 360 40 C420 0 480 80 540 40 C570 22 590 30 600 36"
      />
    </svg>
  );
}

/** Small yarn ball accent. */
export function YarnBall({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.ball} ${className}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle className={styles.ballBody} cx="60" cy="60" r="48" />
      <g className={styles.ballLines}>
        <path d="M20 46 C48 28 84 30 104 54" />
        <path d="M14 66 C44 48 86 50 108 74" />
        <path d="M26 88 C52 70 84 72 96 92" />
        <path d="M44 16 C28 48 32 82 52 104" />
        <path d="M74 14 C58 46 62 80 80 104" />
      </g>
    </svg>
  );
}