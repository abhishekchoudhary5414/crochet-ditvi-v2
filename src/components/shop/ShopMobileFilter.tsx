'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  SlidersHorizontal,
  X,
  Check,
  RotateCcw,
  ArrowRight,
  Tag,
  IndianRupee,
  Heart,
} from 'lucide-react';
import styles from './ShopMobileFilter.module.css';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

interface ShopMobileFilterProps {
  categories: CategoryItem[];
  totalCount: number;
  currentCategory?: string;
  currentPriceRange?: string;
  currentSort?: string;
  currentSearch?: string;
}

interface UrlParams {
  category?: string;
  priceRange?: string;
  sort?: string;
  search?: string;
}

// Defined once, outside the component (no re-creation on every render)
const PRICE_OPTIONS: ReadonlyArray<{ label: string; value: string | null }> = [
  { label: 'Any Price', value: null },
  { label: 'Under ₹1,000', value: 'under-1000' },
  { label: '₹1,000 - ₹1,500', value: '1000-1500' },
  { label: '₹1,500 - ₹2,000', value: '1500-2000' },
  { label: 'Over ₹2,000', value: 'above-2000' },
];

function buildUrl(params: UrlParams, overrides: Record<string, string | null>) {
  const q = new URLSearchParams();
  if (params.category) q.set('category', params.category);
  if (params.search) q.set('search', params.search);
  if (params.sort && params.sort !== 'popular') q.set('sort', params.sort);
  if (params.priceRange) q.set('priceRange', params.priceRange);

  for (const key in overrides) {
    const val = overrides[key];
    if (val === null) q.delete(key);
    else q.set(key, val);
  }

  const qs = q.toString();
  return qs ? `/shop?${qs}` : '/shop';
}

export default function ShopMobileFilter({
  categories,
  totalCount,
  currentCategory,
  currentPriceRange,
  currentSort,
  currentSearch,
}: ShopMobileFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  // Scroll lock, Escape to close, focus the drawer, return focus on close
  useEffect(() => {
    if (!isOpen) return;
    const trigger = triggerRef.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      trigger?.focus();
    };
  }, [isOpen]);

  const params: UrlParams = {
    category: currentCategory,
    priceRange: currentPriceRange,
    sort: currentSort,
    search: currentSearch,
  };

  // Applied filter chips (each one removes itself when tapped)
  const activeFilters = useMemo(() => {
    const list: { key: string; label: string; href: string }[] = [];
    const p: UrlParams = {
      category: currentCategory,
      priceRange: currentPriceRange,
      sort: currentSort,
      search: currentSearch,
    };
    if (currentCategory) {
      const cat = categories.find((c) => c.slug === currentCategory);
      list.push({
        key: 'category',
        label: cat ? cat.name : currentCategory,
        href: buildUrl(p, { category: null, page: '1' }),
      });
    }
    if (currentPriceRange) {
      const price = PRICE_OPTIONS.find((o) => o.value === currentPriceRange);
      list.push({
        key: 'price',
        label: price ? price.label : currentPriceRange,
        href: buildUrl(p, { priceRange: null, page: '1' }),
      });
    }
    return list;
  }, [categories, currentCategory, currentPriceRange, currentSort, currentSearch]);

  const activeCount = activeFilters.length;

  return (
    <>
      {/* Floating bar (mobile + tablet) */}
      <div className={styles.bottomBar}>
        <button
          ref={triggerRef}
          type="button"
          onClick={open}
          className={styles.triggerBtn}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          <SlidersHorizontal size={17} />
          <span>Filters</span>
          {activeCount > 0 && <span className={styles.countBadge}>{activeCount}</span>}
        </button>

        {activeCount > 0 && (
          <Link href="/shop" className={styles.quickReset}>
            <RotateCcw size={14} />
            <span>Reset</span>
          </Link>
        )}
      </div>

      {/* Backdrop */}
      <div
        className={`${styles.backdrop} ${isOpen ? styles.backdropOpen : ''}`}
        onClick={close}
        aria-hidden="true"
      />

      {/* Drawer from the right */}
      <aside
        className={`${styles.drawer} ${isOpen ? styles.drawerOpen : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Filter crochet products"
        aria-hidden={!isOpen}
      >
        <header className={styles.header}>
          <div className={styles.headerTitle}>
            <SlidersHorizontal size={18} className={styles.headerIcon} />
            <h2 className={styles.title}>Filter Products</h2>
            <span className={styles.itemCount}>({totalCount})</span>
          </div>

          <div className={styles.headerActions}>
            {activeCount > 0 && (
              <Link href="/shop" onClick={close} className={styles.clearLink}>
                Clear all
              </Link>
            )}
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className={styles.closeBtn}
              aria-label="Close filters"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <div className={styles.body}>
          {/* Applied filters */}
          {activeCount > 0 && (
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Applied</h3>
              <div className={styles.chipRow}>
                {activeFilters.map((f) => (
                  <Link
                    key={f.key}
                    href={f.href}
                    onClick={close}
                    className={styles.appliedChip}
                    aria-label={`Remove filter ${f.label}`}
                  >
                    <span>{f.label}</span>
                    <X size={13} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Categories */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              <Tag size={15} />
              <span>Category</span>
            </h3>
            <div className={styles.chipRow}>
              <Link
                href={buildUrl(params, { category: null, page: '1' })}
                onClick={close}
                className={`${styles.chip} ${!currentCategory ? styles.chipActive : ''}`}
              >
                <span>All Products</span>
                {!currentCategory && <Check size={14} />}
              </Link>
              {categories.map((c) => {
                const active = currentCategory === c.slug;
                return (
                  <Link
                    key={c.id}
                    href={buildUrl(params, { category: c.slug, page: '1' })}
                    onClick={close}
                    className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                  >
                    <span>{c.name}</span>
                    {active && <Check size={14} />}
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Price */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              <IndianRupee size={15} />
              <span>Price</span>
            </h3>
            <div className={styles.priceGrid}>
              {PRICE_OPTIONS.map((p) => {
                const active = p.value === (currentPriceRange ?? null);
                return (
                  <Link
                    key={p.label}
                    href={buildUrl(params, { priceRange: p.value, page: '1' })}
                    onClick={close}
                    className={`${styles.priceOption} ${active ? styles.chipActive : ''}`}
                  >
                    <span>{p.label}</span>
                    {active && <Check size={14} />}
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Brand note */}
          <div className={styles.note}>
            <div className={styles.noteHeader}>
              <Heart size={14} />
              <span>Handmade by Ditvi Crochet</span>
            </div>
            <p className={styles.noteText}>
              Every piece is hand-crocheted with soft, quality yarn and made with love, just for you.
            </p>
          </div>
        </div>

        <footer className={styles.footer}>
          <button type="button" onClick={close} className={styles.applyBtn}>
            <span>
              Show {totalCount} {totalCount === 1 ? 'product' : 'products'}
            </span>
            <ArrowRight size={16} />
          </button>
        </footer>
      </aside>
    </>
  );
}