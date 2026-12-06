import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Heart, Leaf, Sparkles } from 'lucide-react';
import styles from './AboutBrand.module.css';
import Logo from '../../../public/logo/logo.png'
import AboutImage from '../../../public/images/about.png'

/* ---------------------------------------------------------------------------
   EDIT THE TEXT, LINKS AND PHOTOS HERE
   Photos go in /public/images/crochet/ (main: portrait 4:5, small: square).
   --------------------------------------------------------------------------- */
const CONTENT = {
  eyebrow: 'Our story',
  title: 'Every stitch is made by hand, one piece at a time',
  lead: 'We crochet amigurumi, bags, home decor and wearables in small batches, and we never rush a stitch.',
  body: 'Each piece starts with soft, skin-friendly yarn, chosen for how it feels as much as how it looks. We check every seam, stuff every toy by hand and pack each order with care, so it is ready to gift. Want different shades? Tell us your colours and we will make it yours.',
  mainImage: { src: AboutImage, alt: 'Hands crocheting a soft toy' },
  smallImage: { src: Logo, alt: 'Ditvi Crochet yarn and handmade brand' },
  badge: { title: 'Made to order', note: 'Your colours, your size' },
  cta: { label: 'Browse the shop', href: '/shop' },
};

const HIGHLIGHTS = [
  { icon: Leaf, title: 'Soft, gentle yarn', note: 'Skin-friendly for babies and adults alike.' },
  { icon: Heart, title: 'Small batches', note: 'Every piece is finished and checked by hand.' },
];

/* Crochet background: sparse, faded line-art icons in the corners
   (yarn ball, crochet hook, granny square, loop flower).
   Colours come from CSS variables only (set in global.css). */
function CrochetBackground() {
  const line = {
    fill: 'none',
    strokeWidth: 3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <div className={styles.bg} aria-hidden="true">
      {/* Yarn ball with a trailing thread */}
      <svg className={styles.yarn} viewBox="0 0 150 130" focusable="false">
        <g {...line} stroke="var(--primary)">
          <circle cx="60" cy="60" r="48" />
          <path d="M15 46 Q60 80 105 40" />
          <path d="M13 66 Q60 98 107 62" />
          <path d="M34 20 Q74 52 90 100" />
          <path d="M44 13 Q18 60 54 107" />
          <path d="M96 94 C112 108 122 98 134 110" stroke="var(--secondary)" />
        </g>
      </svg>

      {/* Crochet hook */}
      <svg className={styles.hook} viewBox="0 0 140 70" focusable="false">
        <g {...line} stroke="var(--secondary)" strokeWidth="9">
          <path d="M12 58 L104 16" />
        </g>
        <g {...line} stroke="var(--secondary)" strokeWidth="4">
          <path d="M104 16 C112 8 124 12 122 21 C120 27 112 26 110 22" />
        </g>
        <g {...line} stroke="var(--primary)" strokeWidth="2.5" opacity="0.8">
          <path d="M56 40 L64 36" />
        </g>
      </svg>

      {/* Granny square (dashed stitching) */}
      <svg className={styles.granny} viewBox="0 0 130 130" focusable="false">
        <g {...line} stroke="var(--primary)" strokeWidth="2.6">
          <rect x="6" y="6" width="118" height="118" rx="22" strokeDasharray="3 8" />
          <rect x="24" y="24" width="82" height="82" rx="14" stroke="var(--secondary)" strokeDasharray="2 7" />
          <rect x="42" y="42" width="46" height="46" rx="10" />
          <circle cx="65" cy="65" r="9" />
        </g>
      </svg>

      {/* Loop flower */}
      <svg className={styles.loops} viewBox="0 0 130 130" focusable="false">
        <g {...line} stroke="var(--secondary)" strokeWidth="3.2">
          <circle cx="46" cy="48" r="25" />
          <circle cx="80" cy="48" r="25" />
          <circle cx="63" cy="78" r="25" />
          <circle cx="63" cy="58" r="6" stroke="var(--primary)" />
        </g>
      </svg>
    </div>
  );
}

/* Little chain-stitch squiggle used under the title */
function ChainDivider() {
  return (
    <svg className={styles.chain} width="132" height="18" viewBox="0 0 132 18" aria-hidden="true" focusable="false">
      <g fill="none" stroke="var(--primary)" strokeWidth="2.4">
        {Array.from({ length: 8 }).map((_, i) => (
          <ellipse key={i} cx={11 + i * 15} cy="9" rx="9" ry="5.5" />
        ))}
      </g>
    </svg>
  );
}

export default function AboutBrand() {
  return (
    <section className={styles.section} aria-labelledby="about-title">
      <CrochetBackground />

      <div className={styles.container}>
        {/* ---------- Photos ---------- */}
        <div className={styles.visual}>
          <figure className={styles.mainFrame}>
            <span className={styles.tape} aria-hidden="true" />
            <div className={styles.photo}>
              <Image
                src={CONTENT.mainImage.src}
                alt={CONTENT.mainImage.alt}
                fill
                sizes="(max-width: 1024px) 80vw, 460px"
                className={styles.image}
              />
            </div>
          </figure>

          <figure className={styles.subFrame}>
            <div className={styles.photo}>
              <Image
                src={CONTENT.smallImage.src}
                alt={CONTENT.smallImage.alt}
                fill
                sizes="(max-width: 1024px) 40vw, 240px"
                className={styles.image}
              />
            </div>
          </figure>

          <div className={styles.badge}>
            <span className={styles.badgeIcon}>
              <Sparkles size={16} aria-hidden="true" />
            </span>
            <div>
              <strong>{CONTENT.badge.title}</strong>
              <span>{CONTENT.badge.note}</span>
            </div>
          </div>
        </div>

        {/* ---------- Text ---------- */}
        <div className={styles.text}>
          <span className={styles.eyebrow}>{CONTENT.eyebrow}</span>
          <h2 id="about-title" className={styles.title}>
            {CONTENT.title}
          </h2>
          <ChainDivider />
          <p className={styles.lead}>{CONTENT.lead}</p>
          <p className={styles.body}>{CONTENT.body}</p>

          <ul className={styles.highlights}>
            {HIGHLIGHTS.map(({ icon: Icon, title, note }) => (
              <li key={title} className={styles.highlight}>
                <span className={styles.highlightIcon}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <strong>{title}</strong>
                  <p>{note}</p>
                </div>
              </li>
            ))}
          </ul>

          <Link href={CONTENT.cta.href} className={styles.btn}>
            <span>{CONTENT.cta.label}</span>
            <ArrowRight size={18} className={styles.arrow} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}