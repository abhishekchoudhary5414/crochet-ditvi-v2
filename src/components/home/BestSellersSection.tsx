'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import ProductCard from '@/components/products/ProductCard';
import styles from './BestSellersSection.module.css';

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
      <span className={`${styles.decor} ${styles.heart} ${styles.hideOnMobile}`}><span aria-hidden="true">♥</span></span>
      <span className={`${styles.decor} ${styles.sparkle} ${styles.hideOnMobile}`}><span aria-hidden="true">✦</span></span>
      <span className={`${styles.decor} ${styles.bloom} ${styles.hideOnMobile}`}><span aria-hidden="true">✿</span></span>
      <span className={`${styles.decor} ${styles.sweater} ${styles.hideOnMobile}`}><span aria-hidden="true">◆</span></span>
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
  primaryImageUrl?: string | null;
  media?: Array<{ url?: string }>;
  rating: number;
  reviewCount: number;
  primaryCrystal: string | null;
  rulingPlanet: string | null;
  inStock: boolean;
  stockQuantity?: number;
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
                  primaryImage={product.primaryImage || product.primaryImageUrl || product.media?.[0]?.url || '/images/ditvi-crochet-logo.png'}
                  rating={product.rating}
                  reviewCount={product.reviewCount}
                  primaryCrystal={product.primaryCrystal}
                  rulingPlanet={product.rulingPlanet}
                  inStock={product.inStock}
                  stockQuantity={product.stockQuantity}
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