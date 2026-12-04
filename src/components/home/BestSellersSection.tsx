'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import LocalFloristRounded from '@mui/icons-material/LocalFloristRounded';
import CheckroomRounded from '@mui/icons-material/CheckroomRounded';
import ProductCard from '@/components/products/ProductCard';
import styles from './BestSellersSection.module.css';

/* ---------- Custom crochet SVGs (colored via currentColor) ---------- */

function YarnBallSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <circle cx="46" cy="50" r="34" fill="currentColor" fillOpacity="0.14" />
      <path d="M13 42 Q46 64 79 38" />
      <path d="M16 60 Q46 82 74 64" />
      <path d="M30 20 Q54 46 68 80" />
      <path d="M14 52 Q30 32 58 18" />
      <path d="M72 76 C88 84 78 94 94 92" />
    </svg>
  );
}

function CrochetHookSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 86 L76 26" strokeWidth="7" />
      <path d="M76 26 C82 18 94 20 91 29 C89 34 83 33 82 29" strokeWidth="5" />
      <path d="M40 62 L52 74" strokeWidth="9" opacity="0.5" />
    </svg>
  );
}

function GrannySquareSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <rect x="8" y="8" width="84" height="84" rx="8" strokeDasharray="2 6" />
      <rect x="22" y="22" width="56" height="56" rx="6" strokeDasharray="2 6" />
      <rect x="36" y="36" width="28" height="28" rx="4" fill="currentColor" fillOpacity="0.14" />
      <circle cx="50" cy="50" r="5" fill="currentColor" />
    </svg>
  );
}

function CrochetFlowerSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="3">
      <circle cx="72" cy="50" r="16" />
      <circle cx="56.8" cy="70.9" r="16" />
      <circle cx="32.2" cy="62.9" r="16" />
      <circle cx="32.2" cy="37.1" r="16" />
      <circle cx="56.8" cy="29.1" r="16" />
      <circle cx="50" cy="50" r="8" fillOpacity="0.5" />
    </svg>
  );
}

/* Row of chain stitches used as a divider */
function ChainStitch() {
  return (
    <svg className={styles.chain} viewBox="0 0 208 20" fill="none" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <ellipse key={i} cx={12 + i * 23} cy="10" rx="10" ry="5.5" strokeWidth="2.5" />
      ))}
    </svg>
  );
}

/* ---------- Decorative background layer (sits behind the panel) ---------- */

function CrochetBackground() {
  return (
    <div className={styles.decorLayer} aria-hidden="true">
      <span className={`${styles.decor} ${styles.yarnBall}`}><YarnBallSvg /></span>
      <span className={`${styles.decor} ${styles.hook}`}><CrochetHookSvg /></span>
      <span className={`${styles.decor} ${styles.granny}`}><GrannySquareSvg /></span>
      <span className={`${styles.decor} ${styles.flower}`}><CrochetFlowerSvg /></span>

      <span className={`${styles.decor} ${styles.heart} ${styles.hideOnMobile}`}><FavoriteBorderRounded /></span>
      <span className={`${styles.decor} ${styles.sparkle} ${styles.hideOnMobile}`}><AutoAwesomeRounded /></span>
      <span className={`${styles.decor} ${styles.bloom} ${styles.hideOnMobile}`}><LocalFloristRounded /></span>
      <span className={`${styles.decor} ${styles.sweater} ${styles.hideOnMobile}`}><CheckroomRounded /></span>
    </div>
  );
}

interface ProductItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  primaryImage: string;
  rating: number;
  reviewCount: number;
  primaryCrystal: string | null;
  rulingPlanet: string | null;
  inStock: boolean;
}

interface BestSellersSectionProps {
  newArrivals: ProductItem[];
  bestSellers: ProductItem[];
}

type TabKey = 'bestSellers' | 'newArrivals';

export default function BestSellersSection({
  newArrivals,
  bestSellers,
}: BestSellersSectionProps) {
  const tabs: { key: TabKey; label: string; items: ProductItem[] }[] = [
    { key: 'bestSellers', label: 'Best sellers', items: bestSellers },
    { key: 'newArrivals', label: 'New arrivals', items: newArrivals },
  ].filter((tab) => tab.items.length > 0) as {
    key: TabKey;
    label: string;
    items: ProductItem[];
  }[];

  const [activeKey, setActiveKey] = useState<TabKey>(tabs[0]?.key ?? 'bestSellers');
  const activeTab = tabs.find((tab) => tab.key === activeKey) ?? tabs[0];
  const displayProducts = (activeTab?.items ?? []).slice(0, 4);
  const showRank = activeTab?.key === 'bestSellers';

  return (
    <section className={styles.section} aria-labelledby="bestsellers-heading">
      <CrochetBackground />

      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 id="bestsellers-heading" className={styles.heading}>
            Our most loved pieces
          </h2>
          <ChainStitch />
          <p className={styles.description}>
            Crocheted stitch by stitch from soft, natural yarn. These are the ones our
            customers order again and again.
          </p>

          {tabs.length > 1 && (
            <div
              className={styles.tabList}
              role="tablist"
              aria-label="Product collections"
              data-active={activeTab?.key}
            >
              <span className={styles.thumb} aria-hidden="true" />
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  id={`tab-${tab.key}`}
                  aria-selected={activeTab?.key === tab.key}
                  aria-controls="bestsellers-panel"
                  className={`${styles.tab} ${
                    activeTab?.key === tab.key ? styles.tabActive : ''
                  }`}
                  onClick={() => setActiveKey(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {displayProducts.length > 0 ? (
          <div
            key={activeTab?.key}
            id="bestsellers-panel"
            role="tabpanel"
            aria-labelledby={`tab-${activeTab?.key}`}
            className={styles.productGrid}
          >
            {displayProducts.map((product, index) => (
              <div key={product.id} className={styles.item}>
                <span
                  className={`${styles.badge} ${
                    showRank
                      ? index === 0
                        ? styles.badgeTop
                        : ''
                      : styles.badgeNew
                  }`}
                >
                  {showRank ? (index === 0 ? 'Top pick' : `#${index + 1}`) : 'New'}
                </span>

                <ProductCard
                  id={product.id}
                  slug={product.slug}
                  name={product.name}
                  price={product.price}
                  compareAtPrice={product.compareAtPrice}
                  primaryImage={product.primaryImage}
                  rating={product.rating}
                  reviewCount={product.reviewCount}
                  primaryCrystal={product.primaryCrystal}
                  rulingPlanet={product.rulingPlanet}
                  inStock={product.inStock}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>New pieces are on the hook</p>
            <p className={styles.emptyText}>
              We are finishing our next batch. Check back soon.
            </p>
          </div>
        )}

        <div className={styles.ctaWrapper}>
          <Link href="/shop" className={styles.cta}>
            Shop all crochet
            <span className={styles.ctaArrow} aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}