'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Star,
  ShoppingCart,
  Heart,
  Sparkles,
  Check,
  Zap,
  ImageOff,
  Leaf,
  Scissors,
} from 'lucide-react';
import { addToCart, isInWishlist, toggleWishlistItem } from '@/lib/store-sync';
import styles from './ShopProductCard.module.css';

export interface ShopProductCardProps {
  id: string;
  slug: string;
  name: string;
  /** Short product description, shown on 2 lines */
  description?: string | null;
  price: number;
  compareAtPrice: number | null;
  primaryImage: string | null;
  rating?: number;
  reviewCount?: number;
  /** Yarn / material, e.g. "Cotton Yarn", "Merino Wool" */
  material?: string | null;
  /** Category, e.g. "Amigurumi", "Bags", "Home Decor" */
  category?: string | null;
  isBestSeller?: boolean;
  stockQuantity?: number;
}

const LOW_STOCK_LIMIT = 5;
const ADDED_RESET_MS = 1800;
const inr = new Intl.NumberFormat('en-IN');

function ShopProductCard({
  id,
  slug,
  name,
  description,
  price,
  compareAtPrice,
  primaryImage,
  rating = 0,
  reviewCount = 0,
  material,
  category,
  isBestSeller = false,
  stockQuantity,
}: ShopProductCardProps) {
  const router = useRouter();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showImage = Boolean(primaryImage) && !imgError;
  const available = stockQuantity === undefined || stockQuantity > 0;
  const lowStock =
    stockQuantity !== undefined && stockQuantity > 0 && stockQuantity <= LOW_STOCK_LIMIT;
  const sellingPrice = Number(price) || 0;
  const originalPrice = compareAtPrice == null ? null : Number(compareAtPrice);
  const validOriginalPrice =
    originalPrice !== null && Number.isFinite(originalPrice) && originalPrice > sellingPrice
      ? originalPrice
      : null;
  const discountPct = validOriginalPrice
    ? Math.max(1, Math.round(((validOriginalPrice - sellingPrice) / validOriginalPrice) * 100))
    : null;
  const productHref = `/product/${slug}`;
  const shortDescription = description?.trim() || '';

  // Keep the heart in sync with other tabs / components
  useEffect(() => {
    const sync = () => setIsWishlisted(isInWishlist(id) || isInWishlist(slug));
    sync();
    window.addEventListener('ditvi-crochet_wishlist_updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('ditvi-crochet_wishlist_updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, [id, slug]);

  // Clear the "Added" timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const addItem = useCallback(() => {
    addToCart({
      productId: id,
      id,
      name,
      slug,
      unitPrice: sellingPrice,
      price: sellingPrice,
      image: primaryImage ?? '',
      quantity: 1,
    });
  }, [id, name, slug, sellingPrice, primaryImage]);

  const handleWishlist = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const { wishlisted } = toggleWishlistItem({
        id,
        name,
        slug,
        image: primaryImage ?? '',
        price: sellingPrice,
      });
      setIsWishlisted(wishlisted);
    },
    [id, name, slug, primaryImage, sellingPrice]
  );

  // Cart icon: add and stay on the page
  const handleAddToCart = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!available) return;
      addItem();
      setIsAdded(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setIsAdded(false), ADDED_RESET_MS);
    },
    [available, addItem]
  );

  // Get Now: open the product detail page so the customer can choose options
  const handleGetNow = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!available) return;
      router.push(productHref);
    },
    [available, productHref, router]
  );

  return (
    <article className={`${styles.card} ${!available ? styles.unavailable : ''}`}>
      {/* Image: 100% width, fixed height */}
      <div className={styles.media}>
        {showImage ? (
          <Link href={productHref} className={styles.imageLink} tabIndex={-1} aria-hidden="true">
            <img
              src={primaryImage as string}
              alt={name}
              className={styles.image}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
            />
          </Link>
        ) : (
          <div className={styles.placeholder} role="img" aria-label={name}>
            <ImageOff size={28} />
            <span>Photo coming soon</span>
          </div>
        )}

        <div className={styles.badges}>
          {isBestSeller && (
            <span className={`${styles.badge} ${styles.badgeBest}`}>
              <Sparkles size={11} />
              Bestseller
            </span>
          )}
          {discountPct && (
            <span className={`${styles.badge} ${styles.badgeSale}`}>{discountPct}% OFF</span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          className={`${styles.wishBtn} ${isWishlisted ? styles.wishActive : ''}`}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={isWishlisted}
        >
          <Heart size={17} />
        </button>

        {lowStock && <span className={styles.stockChip}>Only {stockQuantity} left</span>}

        {!available && (
          <div className={styles.soldOutOverlay}>
            <span>Sold Out</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className={styles.body}>
        <div className={styles.meta}>
          <span className={styles.pill}>
            <Leaf size={12} />
            <span className={styles.pillText}>{material || 'Handmade'}</span>
          </span>
          {category && (
            <span className={`${styles.pill} ${styles.pillAlt}`}>
              <Scissors size={12} />
              <span className={styles.pillText}>{category}</span>
            </span>
          )}
        </div>

        {/* Title: always 1 line */}
        <h3 className={styles.titleWrap}>
          <Link href={productHref} className={styles.title} title={name}>
            {name}
          </Link>
        </h3>

        {/* Description: always 2 lines */}
        <p className={styles.description}>{shortDescription}</p>

        <div className={styles.rating}>
          {reviewCount > 0 ? (
            <>
              <span className={styles.ratingPill}>
                {rating.toFixed(1)}
                <Star size={11} />
              </span>
              <span className={styles.reviewCount}>
                ({inr.format(reviewCount)} {reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </>
          ) : (
            <span className={styles.reviewCount}>New · be the first to review</span>
          )}
        </div>

        <div className={styles.priceRow}>
          <span className={styles.price}>₹{inr.format(sellingPrice)}</span>
          {discountPct && validOriginalPrice && (
            <>
              <span className={styles.mrp}>₹{inr.format(validOriginalPrice)}</span>
              <span className={styles.save}>Save {discountPct}%</span>
            </>
          )}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={handleGetNow}
            disabled={!available}
            className={styles.getNowBtn}
          >
            <Zap size={16} />
            <span>{available ? 'Get Now' : 'Sold Out'}</span>
          </button>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!available}
            aria-label={isAdded ? 'Added to cart' : 'Add to cart'}
            aria-live="polite"
            className={`${styles.cartBtn} ${isAdded ? styles.cartAdded : ''}`}
          >
            {isAdded ? <Check size={18} /> : <ShoppingCart size={18} />}
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(ShopProductCard);