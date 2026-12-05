'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from '@/app/instagram/InstagramPage.module.css';
import InstagramPostCard from './InstagramPostCard';

const POSTS_PER_LOAD = 8;

interface DbInstagramPost {
  id: string;
  title: string;
  url: string;
  shortcode: string;
  mediaType: 'post' | 'reel';
  imageUrl: string | null;
}

export default function InstagramPostGrid() {
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_LOAD);
  const [posts, setPosts] = useState<DbInstagramPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/instagram-posts', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setPosts(Array.isArray(data.posts) ? data.posts : []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const visiblePosts = posts.slice(0, visibleCount);

  if (loading) return <p className={styles.empty}>Loading Instagram posts...</p>;

  if (visiblePosts.length === 0) {
    return (
      <p className={styles.empty}>
        No Instagram posts added yet. Add a post or reel from the admin dashboard.
      </p>
    );
  }

  return (
    <>
      <div className={styles.grid}>
        {visiblePosts.map((post, i) => {
          const path = post.mediaType === 'reel' ? 'reel' : 'p';
          return (
            <InstagramPostCard
              key={post.id}
              embedUrl={`https://www.instagram.com/${path}/${post.shortcode}/embed`}
              url={post.url}
              index={i}
            />
          );
        })}
      </div>

      {visibleCount < posts.length && (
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
