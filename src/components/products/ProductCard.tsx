'use client';

import React, { memo, useCallback, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Heart, Scissors, ShoppingBag, Star } from 'lucide-react';
import { isInWishlist, toggleWishlistItem } from '@/lib/store-sync';
import styles from './ProductCard.module.css';

export interface ProductCardProps {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  primaryImage: string;
  rating: number;
  reviewCount: number;
  /** Shown as the material chip, for example "Cotton yarn". Rename it when your data model changes. */
  primaryCrystal: string | null;
  /** @deprecated Not used any more. Kept so existing callers still compile. */
  rulingPlanet?: string | null;
  categoryName?: string;
  inStock?: boolean;
  stockQuantity?: number;
}

/* Put your crochet logo here. */
const FALLBACK_IMAGE = '/images/ditvi-crochet-logo.png';
/* Must match the event name dispatched in @/lib/store-sync. */
const WISHLIST_EVENT = 'ditvi-crochet_wishlist_updated';

const INR = new Intl.NumberFormat('en-IN');
const STARS = [0, 1, 2, 3, 4];

/**
 * One shared listener for every card on the page instead of two per card.
 * With 40 cards that is 2 window listeners instead of 80.
 */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener(WISHLIST_EVENT, notify);
    window.addEventListener('storage', notify);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener(WISHLIST_EVENT, notify);
      window.removeEventListener('storage', notify);
    }
  };
}

const getServerSnapshot = () => false;

function ProductCard({ id, slug, name, price, compareAtPrice, primaryImage, rating, reviewCount, primaryCrystal, categoryName, inStock, stockQuantity }: ProductCardProps) {
  const available = stockQuantity !== undefined
    ? stockQuantity > 0
    : inStock !== false;

  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const getSnapshot = useCallback(() => isInWishlist(id) || isInWishlist(slug), [id, slug]);
  const isWishlisted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const src = !primaryImage || failedSrc === primaryImage ? FALLBACK_IMAGE : primaryImage;
  const href = `/product/${slug}`;
  const discountPct = compareAtPrice && compareAtPrice > price ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : null;
  const filledStars = Math.round(rating);

  const handleImageError = useCallback(() => setFailedSrc(primaryImage), [primaryImage]);

  const toggleWishlist = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      toggleWishlistItem({ id, name, slug, image: src, price });
      notify(); // refresh every card showing this product, even if the store sends no event
    },
    [id, name, slug, src, price]
  );

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <Link href={href} className={styles.imageLink} tabIndex={-1} aria-hidden="true">
          <img className={styles.image} src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={handleImageError} />
        </Link>

        {discountPct && <span className={styles.discountBadge}>Save {discountPct}%</span>}

        <span className={styles.handmadeTag}>
          <Scissors size={12} aria-hidden="true" />
          Handmade
        </span>

        <button type="button" className={styles.wishlistBtn} onClick={toggleWishlist} aria-pressed={isWishlisted} aria-label={`Save ${name} to wishlist`}>
          <Heart size={18} aria-hidden="true" />
        </button>

        {!available && <span className={styles.soldOut}>Sold out</span>}
      </div>

      <div className={styles.details}>
        {(primaryCrystal || categoryName) && (
          <div className={styles.metaRow}>
            {primaryCrystal && <span className={styles.material}>{primaryCrystal}</span>}
            {categoryName && <span className={styles.category}>{categoryName}</span>}
          </div>
        )}

        <h3 className={styles.title}>
          <Link href={href} className={styles.titleLink}>
            {name}
          </Link>
        </h3>

        {reviewCount > 0 && (
          <div className={styles.ratingRow} role="img" aria-label={`Rated ${rating} out of 5 from ${reviewCount} reviews`}>
            <span className={styles.stars} aria-hidden="true">
              {STARS.map((i) => (
                <Star key={i} size={13} className={i < filledStars ? styles.starOn : styles.starOff} />
              ))}
            </span>
            <span className={styles.ratingText}>
              {rating.toFixed(1)} ({reviewCount})
            </span>
          </div>
        )}

        <div className={styles.pricingRow}>
          <div className={styles.prices}>
            <span className={styles.currentPrice}>₹{INR.format(price)}</span>
            {discountPct && compareAtPrice && <span className={styles.originalPrice}>₹{INR.format(compareAtPrice)}</span>}
          </div>
          <span className={styles.taxNote}>Incl. GST</span>
        </div>

        <span className={styles.cta} aria-hidden="true">
          <ShoppingBag size={16} />
          {available ? 'Shop now' : 'View details'}
        </span>
      </div>
    </article>
  );
}

export default memo(ProductCard);