'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './Categories.module.css';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  driveFileId?: string | null;
  description: string | null;
}

interface CategoriesProps {
  categories: CategoryItem[];
}

/* Yarn shades, mapped to global.css colours in the CSS module */
const TONES = ['terra', 'gold', 'sage', 'blue', 'blush', 'cocoa'] as const;

const driveThumb = (id: string) => `https://drive.google.com/thumbnail?id=${id}&sz=w800`;

function CategoryCard({ cat, index }: { cat: CategoryItem; index: number }) {
  const tone = TONES[index % TONES.length];
  const [src, setSrc] = useState<string | null>(
    cat.imageUrl || (cat.driveFileId ? driveThumb(cat.driveFileId) : null)
  );
  const [triedDrive, setTriedDrive] = useState(!cat.imageUrl && !!cat.driveFileId);

  const handleError = () => {
    // First fallback: Google Drive thumbnail. After that, show the yarn-ball placeholder.
    if (cat.driveFileId && !triedDrive) {
      setTriedDrive(true);
      setSrc(driveThumb(cat.driveFileId));
    } else {
      setSrc(null);
    }
  };

  return (
    <Link
      href={`/shop?category=${cat.slug}`}
      className={`${styles.card} ${styles.toned}`}
      data-tone={tone}
      aria-label={`Shop ${cat.name}`}
    >
      <span className={styles.frame}>
        <span className={styles.ring} aria-hidden="true" />
        <span className={styles.imageWrapper}>
          {src ? (
            <img
              src={src}
              alt=""
              className={styles.image}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={handleError}
            />
          ) : (
            <span className={`${styles.placeholder} ${styles.stitched}`} aria-hidden="true" />
          )}
        </span>
        <span className={`${styles.pom} ${styles.stitched}`} aria-hidden="true" />
      </span>

      <h3 className={styles.categoryName}>{cat.name}</h3>
      <span className={styles.exploreLink}>
        <span>See pieces</span>
        <ArrowRight size={14} />
      </span>
    </Link>
  );
}

export default function Categories({ categories }: CategoriesProps) {
  return (
    <section id="categories" className={styles.section} aria-labelledby="categories-title">
      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.divider} aria-hidden="true">
            <span className={styles.dividerBall} />
          </span>
          <h2 id="categories-title" className={styles.title}>
            Shop crochet by what you love
          </h2>
          <p className={styles.desc}>
            Something to cuddle, carry, wear or display. Every piece is crocheted by hand
            and made to order, so pick a category and find your favourite.
          </p>
        </div>

        <div className={styles.grid}>
          {categories.map((cat, i) => (
            <CategoryCard key={cat.id} cat={cat} index={i} />
          ))}
        </div>

        <div className={styles.footer}>
          <Link href="/shop" className={styles.allLink}>
            <span>Browse all crochet</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}