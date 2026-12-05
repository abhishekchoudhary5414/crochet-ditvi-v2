'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PinterestPinCard } from './PinterestGallery';
import styles from '@/app/pinterest/PinterestPage.module.css';

const POSTS_PER_LOAD = 10;

interface DbPinterestPost {
  id: string;
  title: string;
  pinUrl: string;
  pinId: string;
  imageUrl: string;
}

export function PinterestPostGrid() {
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_LOAD);
  const [posts, setPosts] = useState<DbPinterestPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/pinterest-pins', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setPosts(Array.isArray(data.posts) ? data.posts : []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const visiblePosts = posts.slice(0, visibleCount);

  if (loading) return <p className={styles.empty}>Loading Pinterest pins...</p>;

  if (visiblePosts.length === 0) {
    return <p className={styles.empty}>No Pinterest pins added yet. Add a pin from the admin dashboard.</p>;
  }

  return (
    <>
      <div className={styles.grid}>
        {visiblePosts.map((pin, i) => (
          <PinterestPinCard
            key={pin.id}
            embedUrl={`https://assets.pinterest.com/ext/embed.html?id=${pin.pinId}`}
            url={pin.pinUrl}
            title={pin.title}
            index={i}
          />
        ))}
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
