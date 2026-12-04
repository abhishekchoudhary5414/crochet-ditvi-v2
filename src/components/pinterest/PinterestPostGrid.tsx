'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { PINTEREST_POSTS } from './PinterestPosts';
import styles from '@/app/pinterest/PinterestPage.module.css';

const POSTS_PER_LOAD = 8;

export default function PinterestPostGrid() {
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_LOAD);
  const visiblePosts = PINTEREST_POSTS.slice(0, visibleCount);

  if (visiblePosts.length === 0) {
    return (
      <p className={styles.empty}>
        No Pinterest pins added yet. Add your pins in{' '}
        <code>src/components/pinterest/PinterestPosts.ts</code>.
      </p>
    );
  }

  return (
    <>
      <div className={styles.grid}>
        {visiblePosts.map((pin) => (
          <article className={styles.card} key={pin.url + pin.title}>
            <a href={pin.url} target="_blank" rel="noopener noreferrer" className={styles.imageLink}>
              <Image
                src={pin.image ?? ''}
                alt={pin.title ?? 'Pinterest pin'}
                width={600}
                height={760}
                className={styles.image}
                sizes="(max-width: 640px) 50vw, (max-width: 1200px) 33vw, 25vw"
              />
            </a>
            <div className={styles.cardFooter}>
              <h2 className={styles.pinTitle}>{pin.title}</h2>
              <p className={styles.pinDescription}>{pin.description}</p>
              <a href={pin.url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
                <ExternalLink size={14} aria-hidden="true" />
                View on Pinterest
              </a>
            </div>
          </article>
        ))}
      </div>

      {visibleCount < PINTEREST_POSTS.length && (
        <div className={styles.actions}>
          <button type="button" className={styles.showMoreBtn} onClick={() => setVisibleCount((count) => count + POSTS_PER_LOAD)}>
            Show more
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
