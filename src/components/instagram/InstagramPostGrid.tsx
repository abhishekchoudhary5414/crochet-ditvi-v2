'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { INSTAGRAM_POSTS } from './InstagramPosts';
import InstagramPostCard from './InstagramPostCard';
import styles from '@/app/instagram/InstagramPage.module.css';

const POSTS_PER_LOAD = 8;

export default function InstagramPostGrid() {
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_LOAD);
  const visiblePosts = INSTAGRAM_POSTS.slice(0, visibleCount);

  if (visiblePosts.length === 0) {
    return (
      <p className={styles.empty}>
        No Instagram posts added yet. Add your post URLs to{' '}
        <code>src/components/instagram/InstagramPosts.tsx</code>.
      </p>
    );
  }

  return (
    <>
      <div className={styles.grid}>
        {visiblePosts.map((post, i) => (
          <InstagramPostCard
            key={post.url}
            embedUrl={post.embedUrl}
            url={post.url}
            index={i}
          />
        ))}
      </div>

      {visibleCount < INSTAGRAM_POSTS.length && (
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
