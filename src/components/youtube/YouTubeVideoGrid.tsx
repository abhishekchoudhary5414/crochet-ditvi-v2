'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { YOUTUBE_POSTS } from './YouTubePosts';
import { YouTubeVideoCard } from './YouTubeGallery';
import styles from '@/app/youtube/YouTubePage.module.css';

const VIDEOS_PER_LOAD = 8;

export default function YouTubeVideoGrid() {
  const [visibleCount, setVisibleCount] = useState(VIDEOS_PER_LOAD);
  const visibleVideos = YOUTUBE_POSTS.slice(0, visibleCount);

  if (visibleVideos.length === 0) {
    return (
      <p className={styles.empty}>
        No YouTube videos added yet. Paste your video URLs in{' '}
        <code>src/components/youtube/YouTubePosts.ts</code>.
      </p>
    );
  }

  return (
    <>
      <div className={styles.grid}>
        {visibleVideos.map((video, i) => (
          <YouTubeVideoCard
            key={`${video.url}-${i}`}
            embedUrl={video.embedUrl}
            url={video.url}
            title={video.title}
            index={i}
          />
        ))}
      </div>

      {visibleCount < YOUTUBE_POSTS.length && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.showMoreBtn}
            onClick={() => setVisibleCount((count) => count + VIDEOS_PER_LOAD)}
          >
            Show more
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
