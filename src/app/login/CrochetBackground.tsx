import React from 'react';
import styles from './AuthPage.module.css';

/* Decorative only. All colours come from global.css through the CSS module. */

function YarnBall() {
  return (
    <svg viewBox="0 0 120 120" fill="none">
      <circle cx="56" cy="56" r="42" className={styles.svgFill} />
      <g className={styles.svgLine}>
        <circle cx="56" cy="56" r="42" />
        <path d="M22 32C48 38 78 62 88 88M16 48C40 52 66 74 72 96M32 20C60 28 90 50 97 66" />
        <path d="M90 32C66 36 34 62 28 88M96 48C76 52 52 74 44 96M76 18C52 24 22 46 15 68" />
        <path d="M82 87C94 104 106 96 114 112" />
      </g>
    </svg>
  );
}

function GrannyFlower() {
  const angles = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg viewBox="0 0 120 120" fill="none">
      {angles.map((a) => (
        <ellipse key={a} cx="60" cy="30" rx="13" ry="22" transform={`rotate(${a} 60 60)`} className={styles.svgPetal} />
      ))}
      <circle cx="60" cy="60" r="20" className={styles.svgFill} />
      <circle cx="60" cy="60" r="20" className={styles.svgStitch} />
      <circle cx="60" cy="60" r="9" className={styles.svgStitch} />
    </svg>
  );
}

function HookAndLoop() {
  return (
    <svg viewBox="0 0 120 120" fill="none">
      <g className={styles.svgHook}>
        <path d="M18 104L88 34C94 28 104 28 104 20C104 12 94 12 90 18C87 23 92 28 97 25" />
      </g>
      <path d="M40 82C22 62 8 84 26 92C44 100 62 82 76 98C86 109 100 106 108 96" className={styles.svgLine} />
    </svg>
  );
}

function GrannySquare() {
  return (
    <svg viewBox="0 0 120 120" fill="none">
      <rect x="12" y="12" width="96" height="96" rx="14" className={styles.svgPetal} />
      <rect x="24" y="24" width="72" height="72" rx="12" className={styles.svgStitch} />
      <rect x="38" y="38" width="44" height="44" rx="10" className={styles.svgFill} />
      <path d="M60 48C66 40 78 50 70 60C80 70 66 80 60 72C54 80 40 70 50 60C42 50 54 40 60 48Z" className={styles.svgLine} />
    </svg>
  );
}

export default function CrochetBackground() {
  return (
    <div className={styles.bgLayer} aria-hidden="true">
      <svg className={styles.bgThread} viewBox="0 0 1440 800" preserveAspectRatio="none" fill="none">
        <path pathLength={1} d="M-20 160C220 40 300 320 520 220S760 20 960 140S1220 360 1460 200" />
        <path pathLength={1} d="M-20 640C180 520 360 780 600 680S900 520 1100 660S1330 760 1460 600" />
      </svg>
      <div className={`${styles.motif} ${styles.motifOne}`}><YarnBall /></div>
      <div className={`${styles.motif} ${styles.motifTwo}`}><GrannyFlower /></div>
      <div className={`${styles.motif} ${styles.motifThree}`}><HookAndLoop /></div>
      <div className={`${styles.motif} ${styles.motifFour}`}><GrannySquare /></div>
      <div className={`${styles.motif} ${styles.motifFive}`}><GrannyFlower /></div>
      <div className={`${styles.motif} ${styles.motifSix}`}><YarnBall /></div>
    </div>
  );
}