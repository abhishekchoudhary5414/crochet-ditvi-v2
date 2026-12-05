'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, ArrowRight, ExternalLink, Video } from 'lucide-react';
import styles from './YouTubeGallery.module.css';
import { YOUTUBE_CHANNEL_URL } from './YouTubePosts';

const VISIBLE_VIDEOS = 4;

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

const Thread = () => (
  <svg className={styles.thread} viewBox="0 0 260 24" fill="none" aria-hidden="true">
    <path
      d="M4 14c14-12 24 12 38 0s24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0 24 12 38 0"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      pathLength="1"
    />
  </svg>
);

export function YouTubeVideoCard({
  embedUrl,
  url,
  title,
  index,
}: {
  embedUrl: string;
  url: string;
  title?: string;
  index: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoId = embedUrl.match(/embed\/([^?]+)/)?.[1];
  const thumbnail = videoId ? `/api/youtube-thumbnail/${encodeURIComponent(videoId)}` : '';

  return (
    <article className={styles.card}>
      <div className={styles.frame}>
        {playing ? (
          <iframe
            src={embedUrl}
            title={title || `Ditvi Crochet YouTube video ${index + 1}`}
            className={styles.iframe}
            data-loaded="true"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button type="button" className={styles.thumbnailButton} onClick={() => setPlaying(true)} aria-label={`Play ${title || 'YouTube video'}`}>
            {thumbnail && <img className={styles.thumbnail} src={thumbnail} alt={title || 'YouTube video'} loading="lazy" />}
            <span className={styles.thumbnailPlay}><Play size={28} fill="currentColor" /></span>
          </button>
        )}
      </div>
      <div className={styles.cardFooter}>
        {title && <h3 className={styles.videoTitle}>{title}</h3>}
        <a href={url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
          <ExternalLink size={14} aria-hidden="true" />
          Watch on YouTube
        </a>
      </div>
    </article>
  );
}

interface DbYoutubePost {
  id: string;
  title: string;
  url: string;
  videoId: string;
}

export default function YouTubeGallery() {
  const [videos, setVideos] = useState<DbYoutubePost[]>([]);

  useEffect(() => {
    fetch('/api/youtube-posts')
      .then((res) => res.json())
      .then((data) => setVideos(Array.isArray(data.posts) ? data.posts.slice(0, VISIBLE_VIDEOS) : []))
      .catch(() => setVideos([]));
  }, []);

  return (
    <section className={styles.section} aria-labelledby="yt-title">
      <div className={styles.decor} aria-hidden="true">
        <span className={`${styles.deco} ${styles.d1}`}><YarnBall /></span>
        <span className={`${styles.deco} ${styles.d2}`}><Hook /></span>
        <span className={`${styles.deco} ${styles.d3}`}><Hook /></span>
        <span className={`${styles.deco} ${styles.d4}`}><YarnBall /></span>
      </div>

      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.avatar} aria-hidden="true">
            <Video size={28} />
          </span>
          <h2 id="yt-title" className={styles.title}>
            Watch us stitch
          </h2>
          <Thread />
          <p className={styles.desc}>
            Step-by-step crochet tutorials, yarn unboxings, and behind-the-scenes stories from
            our studio on YouTube.
          </p>
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.followBtn}
          >
            <Video size={18} aria-hidden="true" />
            <span>@ditvicrochet</span>
            <span className={styles.followTag}>Subscribe</span>
          </a>
        </header>

        {videos.length > 0 ? (
          <div className={styles.grid}>
            {videos.map((video, i) => (
              <YouTubeVideoCard
                key={video.id}
                embedUrl={`https://www.youtube-nocookie.com/embed/${video.videoId}?rel=0`}
                url={video.url}
                title={video.title}
                index={i}
              />
            ))}
          </div>
        ) : (
          <p className={styles.empty}>No published YouTube videos yet. Add videos from the admin dashboard.</p>
        )}

        <div className={styles.actions}>
          <Link href="/youtube" className={styles.moreBtn}>
            Show more
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

