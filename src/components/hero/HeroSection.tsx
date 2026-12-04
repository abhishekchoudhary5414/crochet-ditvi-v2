import Link from 'next/link';
import { ArrowRight, Leaf, Package, Palette, ShoppingBag } from 'lucide-react';
import Hero from './Hero'; // the photo-card showcase (right side)
import styles from './HeroSection.module.css';

/* ---------------------------------------------------------------------------
   EDIT THE TEXT AND LINKS HERE
   --------------------------------------------------------------------------- */
const CONTENT = {
  title: 'Handmade crochet that feels as warm as it looks',
  text: 'Amigurumi, bags, home decor and wearables, made in small batches with soft, skin-friendly yarn. Pick a ready piece or ask for your own colours.',
  primary: { label: 'Shop crochet', href: '/shop' },
  secondary: { label: 'Order a custom piece', href: '/custom-order' },
};

const CATEGORIES = [
  { label: 'Amigurumi', href: '/shop?category=amigurumi&page=1' },
  { label: 'Bags', href: '/shop?category=bags&page=1' },
  { label: 'Home decor', href: '/shop?category=home-decor&page=1' },
  { label: 'Wearables', href: '/shop?category=wearables&page=1' },
];

const PROMISES = [
  { icon: Leaf, title: 'Soft, skin-friendly yarn', note: 'Gentle on babies and adults' },
  { icon: Palette, title: 'Your colours', note: 'Custom shades on request' },
  { icon: Package, title: 'Packed with care', note: 'Ready to gift' },
];

export default function HeroSection() {
  return (
    <section className={styles.root} aria-labelledby="hero-title">
      <div className={styles.inner}>
        {/* ---------- Left: message ---------- */}
        <div className={styles.content}>
          <h1 id="hero-title" className={styles.title}>
            {CONTENT.title}
          </h1>

          {/* Hand-stitched line that draws itself once on load */}
          <svg className={styles.stitch} viewBox="0 0 220 16" fill="none" aria-hidden="true">
            <path
              pathLength={1}
              d="M2 8 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0"
            />
          </svg>

          <p className={styles.text}>{CONTENT.text}</p>

          <div className={styles.actions}>
            <Link href={CONTENT.primary.href} className={styles.primary}>
              <ShoppingBag size={18} aria-hidden="true" />
              <span>{CONTENT.primary.label}</span>
              <ArrowRight size={18} className={styles.arrowIcon} aria-hidden="true" />
            </Link>
            <Link href={CONTENT.secondary.href} className={styles.secondary}>
              {CONTENT.secondary.label}
            </Link>
          </div>

          <nav className={styles.cats} aria-label="Shop by category">
            <span className={styles.catsLabel}>Shop by category</span>
            <ul className={styles.catList}>
              {CATEGORIES.map((c) => (
                <li key={c.label}>
                  <Link href={c.href} className={styles.pill}>
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ul className={styles.promises}>
            {PROMISES.map(({ icon: Icon, title, note }) => (
              <li key={title} className={styles.promise}>
                <span className={styles.promiseIcon}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className={styles.promiseText}>
                  <strong>{title}</strong>
                  <span>{note}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* ---------- Right: showcase ---------- */}
        <div className={styles.showcase}>
          <Hero />
        </div>
      </div>
    </section>
  );
}