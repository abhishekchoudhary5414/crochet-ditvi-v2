'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PINTEREST_POSTS } from './PinterestPosts';
import { PinterestPinCard } from './PinterestGallery';
import styles from '@/app/pinterest/PinterestPage.module.css';

const POSTS_PER_LOAD = 10;

export function PinterestPostGrid() {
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
        {visiblePosts.map((pin, i) => (
          <PinterestPinCard
            key={`${pin.url}-${i}`}
            embedUrl={pin.embedUrl}
            url={pin.url}
            title={pin.title}
            index={i}
          />
        ))}
      </div>

      {visibleCount < PINTEREST_POSTS.length && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.showMoreBtn}
            onClick={() => setVisibleCount((count) => count + POSTS_PER_LOAD)}
          >
            Show more
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
