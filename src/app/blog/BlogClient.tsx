'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, ChevronDown, Flower2, Search, Sparkles, User, X } from 'lucide-react';
import styles from './BlogList.module.css';

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  imageUrl: string;
  author: string;
  dateLabel: string;
  tags: string[];
};

const PAGE_SIZE = 9;
const ALL = 'All';

function PostImage({ post, priority = false }: { post: BlogPost; priority?: boolean }) {
  if (!post.imageUrl) {
    return (
      <div className={styles.imageFallback} aria-hidden="true">
        <Flower2 size={40} />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={post.imageUrl}
      alt={post.title}
      className={styles.image}
      width={800}
      height={500}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}

function PostMeta({ post }: { post: BlogPost }) {
  return (
    <div className={styles.meta}>
      <span className={styles.metaItem}>
        <User size={13} aria-hidden="true" />
        {post.author}
      </span>
      <span className={styles.metaItem}>
        <Calendar size={13} aria-hidden="true" />
        {post.dateLabel}
      </span>
    </div>
  );
}

export default function BlogExplorer({ posts, topTags }: { posts: BlogPost[]; topTags: string[] }) {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState(ALL);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const deferredQuery = useDeferredValue(query);

  // Lower-cased search text is built once, not on every keystroke.
  const index = useMemo(
    () => posts.map((p) => `${p.title} ${p.summary} ${p.author} ${p.tags.join(' ')}`.toLowerCase()),
    [posts],
  );

  const results = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q && tag === ALL) return posts;
    return posts.filter((p, i) => (!q || index[i].includes(q)) && (tag === ALL || p.tags.includes(tag)));
  }, [posts, index, deferredQuery, tag]);

  const filtering = deferredQuery.trim() !== '' || tag !== ALL;
  const featured = !filtering ? results[0] : undefined;
  const rest = featured ? results.slice(1) : results;
  const shown = rest.slice(0, visible);
  const remaining = rest.length - shown.length;

  const reset = () => {
    setQuery('');
    setTag(ALL);
    setVisible(PAGE_SIZE);
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={18} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search crochet articles"
            aria-label="Search crochet articles"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
          />
          {query && (
            <button type="button" className={styles.clearBtn} aria-label="Clear search" onClick={() => setQuery('')}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        {topTags.length > 0 && (
          <div className={styles.tagRow} role="group" aria-label="Filter by topic">
            {[ALL, ...topTags].map((t) => (
              <button
                key={t}
                type="button"
                className={styles.tagBtn}
                aria-pressed={tag === t}
                onClick={() => {
                  setTag(t);
                  setVisible(PAGE_SIZE);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className={styles.count} aria-live="polite">
        Showing {results.length} {results.length === 1 ? 'article' : 'articles'}
      </p>

      {featured && (
        <Link href={`/blog/${featured.slug}`} className={styles.featured}>
          <div className={styles.featuredImage}>
            <PostImage post={featured} priority />
            <span className={styles.featuredBadge}>
              <Sparkles size={13} aria-hidden="true" />
              <span>Featured</span>
            </span>
          </div>
          <div className={styles.featuredBody}>
            <PostMeta post={featured} />
            {featured.tags[0] && <span className={styles.tagPill}>{featured.tags[0]}</span>}
            <h2 className={styles.featuredTitle}>{featured.title}</h2>
            <p className={styles.featuredSummary}>{featured.summary}</p>
            <span className={styles.readMore}>
              <span>Read article</span>
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}

      {shown.length > 0 && (
        <div className={styles.grid}>
          {shown.map((p) => (
            <Link href={`/blog/${p.slug}`} key={p.id} className={styles.card}>
              <div className={styles.imageWrap}>
                <PostImage post={p} />
                {p.tags[0] && <span className={styles.badge}>{p.tags[0]}</span>}
              </div>
              <div className={styles.content}>
                <PostMeta post={p} />
                <h3 className={styles.cardTitle}>{p.title}</h3>
                <p className={styles.summary}>{p.summary}</p>
                <span className={styles.readMore}>
                  <span>Read article</span>
                  <ArrowRight size={14} className={styles.arrow} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {results.length === 0 && (
        <div className={styles.empty}>
          <Flower2 size={34} aria-hidden="true" />
          <h3 className={styles.emptyTitle}>{posts.length === 0 ? 'No articles yet' : 'No articles match your search'}</h3>
          <p className={styles.emptyText}>
            {posts.length === 0
              ? 'We are stitching up our first stories. Meanwhile, browse our handmade crochet collection.'
              : 'Try a different word, or clear the filters to see every article.'}
          </p>
          {posts.length === 0 ? (
            <Link href="/shop" className={styles.primaryBtn}>
              <span>Shop crochet</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <button type="button" className={styles.primaryBtn} onClick={reset}>
              <X size={16} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      )}

      {remaining > 0 && (
        <div className={styles.moreWrap}>
          <button type="button" className={styles.secondaryBtn} onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            <ChevronDown size={18} aria-hidden="true" />
            <span>Show {Math.min(remaining, PAGE_SIZE)} more</span>
          </button>
        </div>
      )}
    </>
  );
}