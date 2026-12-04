'use client';

import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import styles from './InstagramGallery.module.css';

const YarnBall = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <circle cx="58" cy="58" r="46" />
    <path d="M18 44c22 10 56 10 80-4" />
    <path d="M13 62c26 12 62 12 90-6" />
    <path d="M20 82c24 10 54 8 74-8" />
    <path d="M36 18c-8 26-6 56 6 82" />
    <path d="M62 12c-6 28-4 60 8 90" />
    <path d="M86 24c4 22 2 46-10 72" />
  </svg>
);

export default function InstagramPostCard({ embedUrl, url, index }: { embedUrl: string; url: string; index: number }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <article className={styles.card}>
      <div className={styles.frame}>
        {!loaded && (
          <div className={styles.skeleton} aria-hidden="true">
            <span className={styles.skeletonMotif}><YarnBall /></span>
          </div>
        )}
        <iframe
          src={embedUrl}
          title={`Instagram post ${index + 1} from @ditvicrochet`}
          className={styles.iframe}
          data-loaded={loaded ? 'true' : 'false'}
          loading="lazy"
          scrolling="no"
          allowFullScreen
          onLoad={() => setLoaded(true)}
        />
      </div>
      <a href={url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
        <ExternalLink size={14} aria-hidden="true" />
        Open on Instagram
      </a>
    </article>
  );
}
