'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { YouTubeVideoCard } from './YouTubeGallery';
import styles from '@/app/youtube/YouTubePage.module.css';

const VIDEOS_PER_LOAD = 8;

interface DbYoutubePost {
  id: string;
  title: string;
  url: string;
  videoId: string;
}

export default function YouTubeVideoGrid() {
  const [visibleCount, setVisibleCount] = useState(VIDEOS_PER_LOAD);
  const [videos, setVideos] = useState<DbYoutubePost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/youtube-posts', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setVideos(Array.isArray(data.posts) ? data.posts : []))
      .catch(() => setVideos([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const visibleVideos = videos.slice(0, visibleCount);

  if (loading) return <p className={styles.empty}>Loading YouTube videos...</p>;

  if (visibleVideos.length === 0) {
    return (
      <p className={styles.empty}>
        No YouTube videos added yet. Add a video from the admin YouTube manager.
      </p>
    );
  }

  return (
    <>
      <div className={styles.grid}>
        {visibleVideos.map((video, i) => (
          <YouTubeVideoCard
            key={video.id}
            embedUrl={`https://www.youtube-nocookie.com/embed/${video.videoId}?rel=0`}
            url={video.url}
            title={video.title}
            index={i}
          />
        ))}

        {visibleCount < videos.length && (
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
      </div>
    </>
  );
}
