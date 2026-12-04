import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import ProductCard from '@/components/products/ProductCard';
import styles from './NewArrivalsSection.module.css';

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

interface NewArrivalsSectionProps {
  products: ProductItem[];
}

/* ---------- Crochet SVGs (colored via CSS) ---------- */

function ChainStitch() {
  return (
    <svg className={styles.chain} viewBox="0 0 208 20" fill="none" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <ellipse key={i} cx={12 + i * 23} cy="10" rx="10" ry="5.5" strokeWidth="2.5" />
      ))}
    </svg>
  );
}

function YarnBallSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
      <circle cx="46" cy="50" r="34" fill="currentColor" fillOpacity="0.14" />
      <path d="M13 42 Q46 64 79 38" />
      <path d="M16 60 Q46 82 74 64" />
      <path d="M30 20 Q54 46 68 80" />
      <path d="M14 52 Q30 32 58 18" />
      <path d="M72 76 C88 84 78 94 94 92" />
    </svg>
  );
}

function HookSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 86 L76 26" strokeWidth="7" />
      <path d="M76 26 C82 18 94 20 91 29 C89 34 83 33 82 29" strokeWidth="5" />
      <path d="M40 62 L52 74" strokeWidth="9" opacity="0.5" />
    </svg>
  );
}

function GrannySquareSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
      <rect x="8" y="8" width="84" height="84" rx="8" strokeDasharray="2 6" />
      <rect x="22" y="22" width="56" height="56" rx="6" strokeDasharray="2 6" />
      <rect x="36" y="36" width="28" height="28" rx="4" fill="currentColor" fillOpacity="0.14" />
      <circle cx="50" cy="50" r="5" fill="currentColor" />
    </svg>
  );
}

function FlowerSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <circle cx="72" cy="50" r="16" />
      <circle cx="56.8" cy="70.9" r="16" />
      <circle cx="32.2" cy="62.9" r="16" />
      <circle cx="32.2" cy="37.1" r="16" />
      <circle cx="56.8" cy="29.1" r="16" />
      <circle cx="50" cy="50" r="8" fillOpacity="0.5" />
    </svg>
  );
}

export default function NewArrivalsSection({ products }: NewArrivalsSectionProps) {
  const displayProducts = (products || []).slice(0, 4);

  return (
    <section
      className={styles.section}
      id="new-arrivals"
      aria-labelledby="new-arrivals-heading"
    >
      {/* Background crochet decoration */}
      <div className={styles.decorLayer} aria-hidden="true">
        <span className={`${styles.decor} ${styles.ball}`}><YarnBallSvg /></span>
        <span className={`${styles.decor} ${styles.hook}`}><HookSvg /></span>
        <span className={`${styles.decor} ${styles.granny}`}><GrannySquareSvg /></span>
        <span className={`${styles.decor} ${styles.flower}`}><FlowerSvg /></span>
      </div>

      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.patch}>Just landed</span>
          <h2 id="new-arrivals-heading" className={styles.heading}>
            New crochet arrivals
          </h2>
          <ChainStitch />
          <p className={styles.subheading}>
            Soft, cozy and crocheted entirely by hand. Find the one that feels like yours.
          </p>
        </header>

        {displayProducts.length > 0 ? (
          <div className={styles.productGrid}>
            {displayProducts.map((prod) => (
              <div key={prod.id} className={styles.frame}>
                <ProductCard
                  id={prod.id}
                  slug={prod.slug}
                  name={prod.name}
                  price={prod.price}
                  compareAtPrice={prod.compareAtPrice}
                  primaryImage={prod.primaryImage}
                  rating={prod.rating}
                  reviewCount={prod.reviewCount}
                  primaryCrystal={prod.primaryCrystal}
                  rulingPlanet={prod.rulingPlanet}
                  inStock={prod.inStock}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.emptyCard}>
            <p className={styles.emptyTitle}>The next batch is on the hook</p>
            <p className={styles.emptyText}>New pieces will be here soon. Check back shortly.</p>
          </div>
        )}

        <div className={styles.footer}>
          <Link href="/shop" className={styles.cta}>
            See all new pieces
            <ArrowRight size={18} className={styles.ctaArrow} aria-hidden="true" />
          </Link>
          <p className={styles.note}>Small batches. Every piece made by hand.</p>
        </div>
      </div>
    </section>
  );
}