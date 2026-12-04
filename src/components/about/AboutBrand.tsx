import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Heart, Leaf, Sparkles } from 'lucide-react';
import styles from './AboutBrand.module.css';

/* ---------------------------------------------------------------------------
   EDIT THE TEXT, LINKS AND PHOTOS HERE
   Photos go in /public/images/crochet/ (main: portrait 4:5, small: square).
   --------------------------------------------------------------------------- */
const CONTENT = {
  title: 'Every stitch is made by hand, one piece at a time',
  lead: 'We crochet amigurumi, bags, home decor and wearables in small batches, and we never rush a stitch.',
  body: 'Each piece starts with soft, skin-friendly yarn, chosen for how it feels as much as how it looks. We check every seam, stuff every toy by hand and pack each order with care, so it is ready to gift. Want different shades? Tell us your colours and we will make it yours.',
  mainImage: { src: '/images/crochet/about-workshop.jpg', alt: 'Hands crocheting a soft toy' },
  smallImage: { src: '/images/crochet/about-yarn.jpg', alt: 'Skeins of soft yarn in natural shades' },
  badge: { title: 'Made to order', note: 'Your colours, your size' },
  cta: { label: 'Browse the shop', href: '/shop' },
};

const HIGHLIGHTS = [
  { icon: Leaf, title: 'Soft, gentle yarn', note: 'Skin-friendly for babies and adults alike.' },
  { icon: Heart, title: 'Small batches', note: 'Every piece is finished and checked by hand.' },
];

export default function AboutBrand() {
  return (
    <section className={styles.section} aria-labelledby="about-title">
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
          <h2 id="about-title" className={styles.title}>
            {CONTENT.title}
          </h2>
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