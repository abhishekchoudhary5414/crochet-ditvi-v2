'use client';

import React, { useState } from 'react';
import styles from './ProductDetail.module.css';

/* Original crochet-themed SVGs. All colours come from global.css variables. */

/** Tap to roll the yarn ball. */
export function YarnBall({ size = 72 }: { size?: number }) {
  const [rolls, setRolls] = useState(0);

  return (
    <button
      type="button"
      className={styles.yarnButton}
      onClick={() => setRolls((r) => r + 1)}
      aria-label="Roll the yarn ball"
    >
      <svg width={size * 1.4} height={size} viewBox="0 0 140 100" fill="none" aria-hidden="true">
        <path
          className={styles.yarnTail}
          d="M70 82 C92 98 104 66 118 80 S134 92 138 78"
          stroke="var(--primary)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g className={styles.yarnBody} style={{ transform: `rotate(${rolls * 360}deg)` }}>
          <circle cx="55" cy="50" r="38" fill="var(--primary)" />
          <g stroke="var(--primary-light)" strokeWidth="2.5" strokeLinecap="round" opacity="0.75">
            <path d="M22 34 C40 30 66 48 80 80" />
            <path d="M30 22 C54 22 80 42 90 64" />
            <path d="M18 50 C34 50 52 64 60 87" />
            <path d="M88 36 C66 36 38 56 28 77" />
            <path d="M78 20 C56 24 30 40 19 61" />
          </g>
        </g>
        <path d="M22 8 L92 88" stroke="var(--secondary)" strokeWidth="5" strokeLinecap="round" />
        <path d="M22 8 C15 2 10 12 19 15" stroke="var(--secondary)" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Spins gently when hovered. */
export function GrannySquare({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`${styles.grannySquare} ${className}`}
    >
      <rect x="4" y="4" width="92" height="92" rx="14" fill="var(--secondary-light)" />
      <rect x="10" y="10" width="80" height="80" rx="10" stroke="var(--primary)" strokeWidth="6" strokeDasharray="7 6" strokeLinecap="round" />
      <rect x="23" y="23" width="54" height="54" rx="9" stroke="var(--secondary)" strokeWidth="6" strokeDasharray="6 5" strokeLinecap="round" />
      <circle cx="50" cy="50" r="15" stroke="var(--primary-dark)" strokeWidth="6" strokeDasharray="5 5" strokeLinecap="round" />
      <circle cx="50" cy="50" r="5" fill="var(--primary)" />
    </svg>
  );
}

export function CrochetFlower({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className={styles.flower}>
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <ellipse
          key={angle}
          cx="20"
          cy="9"
          rx="6.5"
          ry="8"
          transform={`rotate(${angle} 20 20)`}
          fill="var(--primary-light)"
          stroke="var(--primary)"
          strokeWidth="1.8"
        />
      ))}
      <circle cx="20" cy="20" r="6" fill="var(--secondary)" />
    </svg>
  );
}

/** A row of crochet chain stitches. */
export function ChainDivider({ links = 14 }: { links?: number }) {
  return (
    <svg
      className={styles.chainDivider}
      viewBox={`0 0 ${links * 22 + 8} 20`}
      width={links * 22 + 8}
      height="20"
      fill="none"
      aria-hidden="true"
    >
      {Array.from({ length: links }, (_, i) => (
        <ellipse
          key={i}
          className={styles.chainLink}
          style={{ animationDelay: `${i * 60}ms` }}
          cx={15 + i * 22}
          cy="10"
          rx="13"
          ry="6"
          stroke={i % 2 ? 'var(--secondary)' : 'var(--primary)'}
          strokeWidth="2.5"
        />
      ))}
    </svg>
  );
}

/** Scalloped crochet edging along the top of a card. */
export function ScallopEdge() {
  const scallops = Array.from({ length: 20 }, (_, i) => i * 30);
  return (
    <svg className={styles.scallop} viewBox="0 0 600 22" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 0 ${scallops.map(() => 'q15 36 30 0').join(' ')} Z`} fill="var(--primary-light)" />
      {scallops.map((x) => (
        <circle key={x} cx={x + 15} cy="8" r="3" fill="var(--primary)" />
      ))}
    </svg>
  );
}