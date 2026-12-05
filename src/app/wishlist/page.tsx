'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Heart,
  ShoppingCart,
  ShoppingBag,
  Trash2,
  ArrowLeft,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { formatINR } from '@/lib/india-localization';
import {
  WishlistItem,
  addToCart,
  getWishlist,
  removeFromWishlist as removeWishlistItem,
  syncStoreFromServer,
} from '@/lib/store-sync';
import styles from './WishlistPage.module.css';

type SortKey = 'saved' | 'low' | 'high' | 'name';

const FALLBACK_IMAGE = '/images/ditvi-crochet-logo.png';
const FALLBACK_PRICE = 499;
const EXIT_MS = 300;

/* ---------- Decorative SVG background (pure decoration) ---------- */
function BackgroundArt() {
  return (
    <div className={styles.bgLayer} aria-hidden="true">
      {/* Tiled stitch pattern across the whole page */}
      <svg className={styles.bgPattern} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="wl-stitch" width="46" height="46" patternUnits="userSpaceOnUse">
            <path d="M8 8 l6 6 m0 -6 l-6 6" className={styles.stitchA} />
            <path d="M31 31 l6 6 m0 -6 l-6 6" className={styles.stitchB} />
            <circle cx="35" cy="11" r="1.6" className={styles.dotA} />
            <circle cx="11" cy="35" r="1.6" className={styles.dotB} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#wl-stitch)" />
      </svg>

      {/* Long stitched thread winding across the top */}
      <svg
        className={styles.threadTop}
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className={styles.threadPath}
          d="M0 110 C 160 20, 320 190, 480 110 S 800 30, 960 110 S 1280 190, 1440 100"
        />
      </svg>

      {/* Yarn ball – top left */}
      <svg className={styles.yarnTL} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <YarnBall />
      </svg>

      {/* Yarn ball – right */}
      <svg className={styles.yarnR} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <YarnBall />
      </svg>

      {/* Hearts + thread – bottom left */}
      <svg className={styles.heartsBL} viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">
        <path
          className={styles.heartShapeA}
          d="M60 70 C60 50 30 48 30 72 C30 92 60 110 60 120 C60 110 90 92 90 72 C90 48 60 50 60 70 Z"
        />
        <path
          className={styles.heartShapeB}
          d="M140 40 C140 28 120 27 120 42 C120 55 140 66 140 72 C140 66 160 55 160 42 C160 27 140 28 140 40 Z"
        />
        <path className={styles.heartThread} d="M60 120 C80 150, 120 130, 140 72" />
      </svg>

      {/* Crochet loops – bottom right */}
      <svg className={styles.loopsBR} viewBox="0 0 220 140" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.loopsGroup}>
          <ellipse cx="40" cy="70" rx="30" ry="18" />
          <ellipse cx="85" cy="70" rx="30" ry="18" />
          <ellipse cx="130" cy="70" rx="30" ry="18" />
          <ellipse cx="175" cy="70" rx="30" ry="18" />
        </g>
      </svg>
    </div>
  );
}

function YarnBall() {
  return (
    <g className={styles.yarnStroke}>
      <circle cx="58" cy="58" r="44" className={styles.yarnFill} />
      <path d="M18 46 Q58 76 98 44" />
      <path d="M16 62 Q58 92 100 60" />
      <path d="M26 28 Q64 52 92 30" />
      <path d="M34 90 Q54 62 80 92" />
      <path d="M92 86 C112 98, 108 116, 82 112" />
    </g>
  );
}

/* ---------- Page ---------- */
export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('saved');
  const [leavingIds, setLeavingIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function initWishlist() {
      setItems(getWishlist());
      await syncStoreFromServer();
      if (!cancelled) {
        setItems(getWishlist());
        setLoaded(true);
      }
    }

    void initWishlist();

    const handleUpdate = () => {
      setItems(getWishlist());
    };
    window.addEventListener('ditvi-crochet_wishlist_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    const pending = timers.current;
    return () => {
      cancelled = true;
      window.removeEventListener('ditvi-crochet_wishlist_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      pending.forEach(clearTimeout);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  /* Plays the exit animation, then actually removes the item */
  function animateRemove(id: string, after?: () => void) {
    setLeavingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    const t = setTimeout(() => {
      setItems(removeWishlistItem(id));
      setLeavingIds((prev) => prev.filter((x) => x !== id));
      after?.();
    }, EXIT_MS);
    timers.current.push(t);
  }

  function removeFromWishlist(item: WishlistItem) {
    animateRemove(item.id, () => showToast('Removed from your wishlist'));
  }

  function moveToCart(item: WishlistItem) {
    addToCart({
      productId: item.id,
      name: item.name,
      slug: item.slug,
      image: item.image,
      unitPrice: item.price || FALLBACK_PRICE,
      quantity: 1,
    });
    animateRemove(item.id, () => showToast(`"${item.name}" moved to cart`));
  }

  function moveAllToCart() {
    if (items.length === 0) return;
    const count = items.length;
    let next: WishlistItem[] = items;
    items.forEach((item) => {
      addToCart({
        productId: item.id,
        name: item.name,
        slug: item.slug,
        image: item.image,
        unitPrice: item.price || FALLBACK_PRICE,
        quantity: 1,
      });
      next = removeWishlistItem(item.id);
    });
    setItems(next);
    showToast(`${count} ${count === 1 ? 'item' : 'items'} moved to cart`);
  }

  const totalValue = useMemo(
    () => items.reduce((sum, item) => sum + (item.price || FALLBACK_PRICE), 0),
    [items]
  );

  const sortedItems = useMemo(() => {
    const list = [...items];
    switch (sortBy) {
      case 'low':
        return list.sort((a, b) => (a.price || FALLBACK_PRICE) - (b.price || FALLBACK_PRICE));
      case 'high':
        return list.sort((a, b) => (b.price || FALLBACK_PRICE) - (a.price || FALLBACK_PRICE));
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  }, [items, sortBy]);

  return (
    <div className={styles.pageWrap}>
      <BackgroundArt />

      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <BreadcrumbNav
          items={[{ label: 'My Wishlist' }]}
          showBackButton={true}
          backLabel="Back"
        />

        {/* Hero header */}
        <section className={styles.hero}>
          <svg
            className={styles.heroArt}
            viewBox="0 0 300 200"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="220" cy="90" r="70" className={styles.heroRingA} />
            <circle cx="220" cy="90" r="48" className={styles.heroRingB} />
            <circle cx="220" cy="90" r="26" className={styles.heroRingC} />
            <path
              className={styles.heroThread}
              d="M0 170 C 60 120, 110 190, 170 140 S 260 100, 300 150"
            />
          </svg>

          <div className={styles.heroText}>
            <span className={styles.eyebrow}>
              <Heart size={14} fill="currentColor" /> Saved with love
            </span>
            <h1 className={styles.heading}>My Wishlist</h1>
            <p className={styles.subHeading}>
              Handmade pieces you&apos;ve fallen for, waiting for the right moment.
            </p>

            <div className={styles.stats}>
              <div className={styles.statChip}>
                <strong>{items.length}</strong>
                <span>saved {items.length === 1 ? 'item' : 'items'}</span>
              </div>
              {items.length > 0 && (
                <div className={styles.statChip}>
                  <strong>{formatINR(totalValue)}</strong>
                  <span>total value</span>
                </div>
              )}
            </div>
          </div>

          <div className={styles.heroActions}>
            {items.length > 0 && (
              <button type="button" onClick={moveAllToCart} className={styles.primaryBtn}>
                <ShoppingBag size={16} />
                <span>Move all to cart</span>
              </button>
            )}
            <Link href="/shop" className={styles.ghostBtn}>
              <ArrowLeft size={16} />
              <span>Browse Storefront</span>
            </Link>
          </div>
        </section>

        {/* Content */}
        {!loaded ? (
          <div className={styles.grid} aria-busy="true" aria-label="Loading your wishlist">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard}>
                <div className={styles.skeletonImg} />
                <div className={styles.skeletonLine} />
                <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className={styles.emptyBox}>
            <svg
              className={styles.emptyArt}
              viewBox="0 0 160 160"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="80" cy="84" r="52" className={styles.emptyBall} />
              <path className={styles.emptyLine} d="M34 70 Q80 104 126 68" />
              <path className={styles.emptyLine} d="M30 90 Q80 124 130 88" />
              <path className={styles.emptyLine} d="M44 50 Q86 76 118 52" />
              <path className={styles.emptyLine} d="M122 118 C146 130, 140 152, 108 146" />
              <path
                className={styles.emptyHeart}
                d="M80 60 C80 44 56 42 56 60 C56 74 80 88 80 96 C80 88 104 74 104 60 C104 42 80 44 80 60 Z"
              />
            </svg>
            <h2 className={styles.emptyTitle}>Your Wishlist is Empty</h2>
            <p className={styles.emptyText}>
              Tap the heart icon on any sacred bracelet or crochet item to save it here for later.
            </p>
            <Link href="/shop" className={styles.shopBtn}>
              Discover Crochet Items
            </Link>
          </div>
        ) : (
          <>
            <div className={styles.toolbar}>
              <p className={styles.resultText}>
                Showing <strong>{items.length}</strong> {items.length === 1 ? 'item' : 'items'}
              </p>
              <label className={styles.sortWrap}>
                <ArrowUpDown size={15} />
                <span className={styles.srOnly}>Sort wishlist</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className={styles.sortSelect}
                >
                  <option value="saved">Saved order</option>
                  <option value="low">Price: Low to High</option>
                  <option value="high">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </label>
            </div>

            <div className={styles.grid}>
              {sortedItems.map((item, index) => {
                const leaving = leavingIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className={`${styles.card} ${leaving ? styles.cardLeaving : ''}`}
                    style={{ '--i': index } as React.CSSProperties}
                  >
                    <Link href={`/product/${item.slug}`} className={styles.imgWrap}>
                      <img
                        src={item.image || FALLBACK_IMAGE}
                        alt={item.name}
                        className={styles.img}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.endsWith(FALLBACK_IMAGE)) target.src = FALLBACK_IMAGE;
                        }}
                      />
                      <span className={styles.heartBadge} aria-hidden="true">
                        <Heart size={16} fill="currentColor" />
                      </span>
                      <span className={styles.imgShade} aria-hidden="true" />
                    </Link>

                    <div className={styles.cardBody}>
                      <Link href={`/product/${item.slug}`} className={styles.title}>
                        {item.name}
                      </Link>
                      <span className={styles.price}>
                        {formatINR(item.price || FALLBACK_PRICE)}
                      </span>

                      <div className={styles.actions}>
                        <button
                          type="button"
                          onClick={() => moveToCart(item)}
                          className={styles.moveBtn}
                          disabled={leaving}
                        >
                          <ShoppingCart size={15} />
                          <span>Move to Cart</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(item)}
                          className={styles.removeBtn}
                          aria-label={`Remove ${item.name} from wishlist`}
                          disabled={leaving}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>

      <Footer />
      <WhatsAppFloat />

      {/* Toast */}
      <div className={styles.toastRegion} role="status" aria-live="polite">
        {toast && (
          <div className={styles.toast}>
            <span className={styles.toastIcon}>
              <Check size={14} />
            </span>
            <span>{toast}</span>
          </div>
        )}
      </div>
    </div>
  );
}