'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, ArrowRight } from 'lucide-react';
import styles from './InstagramGallery.module.css';
import InstagramPostCard from './InstagramPostCard';

const VISIBLE_POSTS = 4;

/* ---------- Crochet SVGs (colour comes from CSS via currentColor) ---------- */

const YarnBall = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <circle cx="58" cy="58" r="46" />
    <path d="M18 44c22 10 56 10 80-4" />
    <path d="M13 62c26 12 62 12 90-6" />
    <path d="M20 82c24 10 54 8 74-8" />
    <path d="M36 18c-8 26-6 56 6 82" />
    <path d="M62 12c-6 28-4 60 8 90" />
    <path d="M86 24c4 22 2 46-10 72" />
    <path d="M96 96c10 8 14 14 20 12" />
  </svg>
);

const Hook = () => (
  <svg viewBox="0 0 140 140" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 124 112 30" />
    <path d="M112 30c8-8 20-8 22 2 1 8-8 12-14 8" />
    <path d="M60 82 76 98" />
    <ellipse cx="68" cy="90" rx="10" ry="5" transform="rotate(45 68 90)" />
  </svg>
);

const Flower = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round">
    <circle cx="84" cy="60" r="16" />
    <circle cx="72" cy="81" r="16" />
    <circle cx="48" cy="81" r="16" />
    <circle cx="36" cy="60" r="16" />
    <circle cx="48" cy="39" r="16" />
    <circle cx="72" cy="39" r="16" />
    <circle cx="60" cy="60" r="9" strokeDasharray="none" />
  </svg>
);

const GrannySquare = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="10" y="10" width="100" height="100" rx="8" />
    <rect x="28" y="28" width="64" height="64" rx="6" />
    <circle cx="60" cy="60" r="12" strokeDasharray="none" />
    <path d="M10 10 28 28M110 10 92 28M10 110l18-18M110 110 92 92" strokeDasharray="none" />
  </svg>
);

const Heart = () => (
  <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M60 100C20 72 14 48 26 34c10-12 26-8 34 4 8-12 24-16 34-4 12 14 6 38-34 66Z" />
  </svg>
);

const Thread = () => (
  <svg className={styles.thread} viewBox="0 0 260 24" fill="none" aria-hidden="true">
    <path
      d="M4 14c14-12 24 12 38 0s24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      pathLength="1"
    />
  </svg>
);

/* ---------- Section ---------- */

interface DbInstagramPost {
  id: string;
  title: string;
  url: string;
  shortcode: string;
  mediaType: 'post' | 'reel';
  imageUrl: string | null;
}

export default function InstagramGallery() {
  const [posts, setPosts] = useState<DbInstagramPost[]>([]);

  useEffect(() => {
    fetch('/api/instagram-posts')
      .then((res) => res.json())
      .then((data) => setPosts(Array.isArray(data.posts) ? data.posts.slice(0, VISIBLE_POSTS) : []))
      .catch(() => setPosts([]));
  }, []);

  const visiblePosts = posts.slice(0, VISIBLE_POSTS);

  return (
    <section className={styles.section} aria-labelledby="insta-title">
      {/* Background crochet decorations */}
      <div className={styles.decor} aria-hidden="true">
        <span className={`${styles.deco} ${styles.d1}`}><YarnBall /></span>
        <span className={`${styles.deco} ${styles.d2}`}><Hook /></span>
        <span className={`${styles.deco} ${styles.d3}`}><Flower /></span>
        <span className={`${styles.deco} ${styles.d4}`}><GrannySquare /></span>
        <span className={`${styles.deco} ${styles.d5}`}><Heart /></span>
        <span className={`${styles.deco} ${styles.d6}`}><YarnBall /></span>
        <span className={`${styles.deco} ${styles.d7}`}><Flower /></span>
        <span className={`${styles.deco} ${styles.d8}`}><Hook /></span>
      </div>

      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.avatar} aria-hidden="true">
            <YarnBall />
          </span>
          <h2 id="insta-title" className={styles.title}>
            Fresh off the hook
          </h2>
          <Thread />
          <p className={styles.desc}>
            New colours, behind-the-scenes stitching and happy customers, straight from our
            Instagram. Tag us to get featured.
          </p>
          <a
            href="https://www.instagram.com/ditvicrochet/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.followBtn}
          >
            <Camera size={18} aria-hidden="true" />
            <span>@ditvicrochet</span>
            <span className={styles.followTag}>Follow</span>
          </a>
        </header>

        {visiblePosts.length > 0 ? (
          <div className={styles.grid}>
            {posts.map((post, i) => {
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
        ) : (
          <p className={styles.empty}>
            Add your Instagram post links in <code>instagramPosts.ts</code> to show them here.
          </p>
        )}

        <div className={styles.actions}>
          <Link href="/instagram" className={styles.moreBtn}>
            Show more
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}