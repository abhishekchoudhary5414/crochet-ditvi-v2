'use client';

import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  Heart,
  MessageSquareHeart,
  PackageCheck,
  Star,
  UserRound,
  X,
} from 'lucide-react';
import styles from './ProductReviewsSection.module.css';

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

interface ProductReviewsSectionProps {
  productId: string;
  initialReviews?: ReviewItem[];
  initialRating?: number;
  initialReviewCount?: number;
}

type SortKey = 'newest' | 'highest' | 'lowest';

const PAGE_SIZE = 4;
const CLAMP_LENGTH = 180;
const STAR_VALUES = [1, 2, 3, 4, 5] as const;
const DISTRIBUTION_ROWS = [5, 4, 3, 2, 1] as const;

// Created once, reused for every card
const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const sorters: Record<SortKey, (a: ReviewItem, b: ReviewItem) => number> = {
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  highest: (a, b) => b.rating - a.rating || Date.parse(b.createdAt) - Date.parse(a.createdAt),
  lowest: (a, b) => a.rating - b.rating || Date.parse(b.createdAt) - Date.parse(a.createdAt),
};

const Stars = memo(function Stars({
  value,
  size,
  className,
}: {
  value: number;
  size: number;
  className?: string;
}) {
  return (
    <span className={className} role="img" aria-label={`${value} out of 5 stars`}>
      {STAR_VALUES.map((s) => (
        <Star
          key={s}
          size={size}
          aria-hidden="true"
          className={s <= value ? styles.starOn : styles.starOff}
        />
      ))}
    </span>
  );
});

const ReviewCard = memo(function ReviewCard({ review }: { review: ReviewItem }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.comment.length > CLAMP_LENGTH;

  return (
    <article className={styles.reviewCard}>
      <header className={styles.cardTop}>
        <div className={styles.authorGroup}>
          <span className={styles.avatar}>
            <UserRound size={18} aria-hidden="true" />
          </span>
          <div className={styles.authorText}>
            <strong className={styles.authorName}>{review.author}</strong>
            {review.verified && (
              <span className={styles.verifiedBadge}>
                <BadgeCheck size={13} aria-hidden="true" /> Verified buyer
              </span>
            )}
          </div>
        </div>
        <time className={styles.date} dateTime={review.createdAt}>
          <CalendarDays size={13} aria-hidden="true" />
          {dateFormatter.format(new Date(review.createdAt))}
        </time>
      </header>

      <Stars value={review.rating} size={15} className={styles.cardStars} />

      <p className={`${styles.comment} ${isLong && !expanded ? styles.clamped : ''}`}>
        {review.comment}
      </p>

      {isLong && (
        <button
          type="button"
          className={styles.readMore}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Show less' : 'Read more'}
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={expanded ? styles.chevronUp : styles.chevron}
          />
        </button>
      )}
    </article>
  );
});

export default function ProductReviewsSection({
  productId,
  initialReviews = [],
  initialRating = 0,
  initialReviewCount = 0,
}: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [rating, setRating] = useState<number>(initialRating);
  const [reviewCount, setReviewCount] = useState<number>(initialReviewCount);
  const [filter, setFilter] = useState<number | null>(null);
  const [sort, setSort] = useState<SortKey>('newest');
  const [visible, setVisible] = useState<number>(PAGE_SIZE);

  // Fetch latest reviews on mount
  useEffect(() => {
    let ignored = false;

    async function fetchReviews() {
      try {
        const res = await fetch(`/api/reviews?productId=${productId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!ignored && data.success) {
          setReviews(data.reviews || []);
          setRating(data.averageRating || 0);
          setReviewCount(data.totalReviews || 0);
        }
      } catch (error) {
        if (!ignored) {
          console.error('Failed to load product reviews:', error);
        }
      }
    }

    fetchReviews();
    return () => {
      ignored = true;
    };
  }, [productId]);

  // Star counts for the breakdown bars
  const counts = useMemo(() => {
    const result: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of reviews) {
      const key = Math.min(5, Math.max(1, Math.round(r.rating)));
      result[key] += 1;
    }
    return result;
  }, [reviews]);

  const shown = useMemo(() => {
    const list = filter ? reviews.filter((r) => Math.round(r.rating) === filter) : reviews;
    return [...list].sort(sorters[sort]);
  }, [reviews, filter, sort]);

  const handleFilter = useCallback((star: number) => {
    setFilter((prev) => (prev === star ? null : star));
    setVisible(PAGE_SIZE);
  }, []);

  const clearFilter = useCallback(() => {
    setFilter(null);
    setVisible(PAGE_SIZE);
  }, []);

  const handleSort = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(e.target.value as SortKey);
    setVisible(PAGE_SIZE);
  }, []);

  const loadMore = useCallback(() => setVisible((v) => v + PAGE_SIZE), []);

  const displayRating = rating > 0 ? rating.toFixed(1) : '0.0';
  const page = shown.slice(0, visible);
  const remaining = shown.length - page.length;

  return (
    <section className={styles.reviewsContainer} id="customer-reviews" aria-labelledby="reviews-title">
      <header className={styles.reviewsHeader}>
        <h2 id="reviews-title" className={styles.mainTitle}>
          Customer reviews
        </h2>
        <p className={styles.subTitle}>
          Words from people who now own a piece made stitch by stitch.
        </p>
      </header>

      {/* Overview */}
      <div className={styles.overview}>
        <div className={styles.scoreCol}>
          <span className={styles.scoreNumber}>{displayRating}</span>
          <Stars value={Math.round(rating)} size={18} className={styles.scoreStars} />
          <span className={styles.totalText}>
            Based on {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        <div className={styles.distribution} role="group" aria-label="Filter reviews by rating">
          {DISTRIBUTION_ROWS.map((star) => (
            <button
              key={star}
              type="button"
              className={`${styles.distRow} ${filter === star ? styles.distRowActive : ''}`}
              aria-pressed={filter === star}
              disabled={counts[star] === 0}
              onClick={() => handleFilter(star)}
            >
              <span className={styles.distLabel}>
                {star} <Star size={12} aria-hidden="true" className={styles.starOn} />
              </span>
              <progress
                className={styles.bar}
                value={counts[star]}
                max={Math.max(reviews.length, 1)}
                aria-hidden="true"
              />
              <span className={styles.distCount}>{counts[star]}</span>
            </button>
          ))}
        </div>

        <ul className={styles.trustCol}>
          <li className={styles.trustItem}>
            <Heart size={18} aria-hidden="true" />
            <span>Every piece is handmade with care</span>
          </li>
          <li className={styles.trustItem}>
            <PackageCheck size={18} aria-hidden="true" />
            <span>Reviews come from delivered orders</span>
          </li>
        </ul>
      </div>

      {/* Toolbar */}
      {reviews.length > 0 && (
        <div className={styles.toolbar}>
          <p className={styles.resultText} aria-live="polite">
            Showing {page.length} of {shown.length}
            {filter ? ` ${filter}-star` : ''} {shown.length === 1 ? 'review' : 'reviews'}
          </p>

          <div className={styles.toolbarActions}>
            {filter && (
              <button type="button" className={styles.clearBtn} onClick={clearFilter}>
                <X size={14} aria-hidden="true" /> Clear filter
              </button>
            )}
            <label className={styles.sortWrap}>
              <ArrowDownUp size={15} aria-hidden="true" />
              <span className={styles.srOnly}>Sort reviews</span>
              <select className={styles.sortSelect} value={sort} onChange={handleSort}>
                <option value="newest">Newest first</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* List */}
      {reviews.length === 0 ? (
        <div className={styles.empty}>
          <MessageSquareHeart size={40} aria-hidden="true" className={styles.emptyIcon} />
          <h3 className={styles.emptyTitle}>No reviews yet</h3>
          <p className={styles.emptyText}>
            Once your crochet piece arrives, tell us how it turned out. Your review helps the next
            person choose.
          </p>
        </div>
      ) : (
        <>
          <div className={styles.reviewsList}>
            {page.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>

          {remaining > 0 && (
            <div className={styles.moreWrap}>
              <button type="button" className={styles.moreBtn} onClick={loadMore}>
                Show {Math.min(remaining, PAGE_SIZE)} more
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}