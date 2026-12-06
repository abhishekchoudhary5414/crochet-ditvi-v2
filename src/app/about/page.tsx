import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import siteConfig from '@/data/site-config.json';
import {
  ArrowRight,
  BookMarked,
  Clock,
  Flower2,
  Gift,
  HandHeart,
  Heart,
  KeyRound,
  Layers,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ChainStitches, CrochetHook, StitchField, YarnBall } from './Decor';
import { ColourStudio, ProcessTabs } from './AboutClient';
import styles from './About.module.css';

export const metadata: Metadata = {
  title: 'About Ditvi Crochet | Handmade Crochet in Indore',
  description:
    'Meet Ditvi Crochet, an Indore-based handmade crochet brand creating keychains, bookmarks, bags, flowers, toys and custom gifts across India.',
  alternates: {
    canonical: 'https://crochet.ditvi.org/about',
  },
  openGraph: {
    title: 'About Ditvi Crochet | Handmade in Indore',
    description:
      'Discover handmade crochet gifts, custom colours and made-to-order products by Ditvi Crochet in Indore, Madhya Pradesh.',
    url: 'https://crochet.ditvi.org/about',
    siteName: 'Ditvi Crochet',
    type: 'website',
  },
};

export const revalidate = 60;

/* ---------- Static content (created once per module load) ---------- */

const CHIPS = ['Keychains', 'Bookmarks', 'Flowers', 'Bags', 'Toys', 'Custom gifts'] as const;

const FACTS = [
  { label: 'Every piece crocheted by hand', value: 'By hand', Icon: HandHeart },
  { label: 'Soft, durable yarn with material details listed', value: 'Soft yarn', Icon: Layers },
  { label: 'Colours and names on many products', value: 'Custom', Icon: Sparkles },
  { label: 'Delivered by courier across India', value: 'All India', Icon: Truck },
] as const;

const PILLARS = [
  {
    Icon: HandHeart,
    title: 'Made by a real maker',
    desc: 'Each piece is crocheted stitch by stitch, so every flower, toy, bag or accessory has a carefully finished handmade character.',
  },
  {
    Icon: Layers,
    title: 'Soft, carefully chosen yarn',
    desc: 'We choose comfortable, durable yarns that suit the finished product, with clear material details on every listing.',
  },
  {
    Icon: Sparkles,
    title: 'Colours made your way',
    desc: 'Many products can be personalised with your colours, initials or small gift details where customisation is available.',
  },
  {
    Icon: ShieldCheck,
    title: 'Checked before it ships',
    desc: 'Stitches, seams, finishing and packaging are checked before each order leaves our workspace.',
  },
] as const;

const FALLBACK_COLLECTIONS = [
  { name: 'Keychains', desc: 'Small crochet charms for bags, keys and return gifts.' },
  { name: 'Bookmarks', desc: 'Soft, slim bookmarks for readers and book lovers.' },
  { name: 'Flowers', desc: 'Crochet blooms that never wilt, singly or as bouquets.' },
  { name: 'Bags and toys', desc: 'Handmade bags and little amigurumi friends.' },
] as const;

const COLLECTION_ICONS = [KeyRound, BookMarked, Flower2, ShoppingBag, Heart, Gift] as const;

const FAQS = [
  {
    q: 'Can I choose my own colours?',
    a: 'Yes, on many products. Open the product page or message us on WhatsApp with the colours you want, and we will confirm what is possible.',
  },
  {
    q: 'How long does a made-to-order piece take?',
    a: 'It depends on the size and detail of the piece. We confirm the making time on WhatsApp before you pay.',
  },
  {
    q: 'Do you deliver across India?',
    a: 'Yes. Finished pieces are packed carefully and sent by courier to addresses across India.',
  },
  {
    q: 'How should I care for crochet items?',
    a: 'Spot clean or hand wash gently in cool water, then dry flat in the shade. Avoid wringing or hanging wet pieces.',
  },
] as const;

const faqJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});

/* ---------- Page ---------- */

export default async function AboutPage() {
  let collections: Array<{ name: string; desc: string; tag: string; href: string }> = [];

  try {
    const rows = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: { select: { products: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: 6,
    });

    collections = rows.map((c: {
      name: string;
      slug: string;
      description: string | null;
      _count?: { products?: number };
    }) => {
      const n = c._count?.products ?? 0;
      return {
        name: c.name,
        tag: `${n} ${n === 1 ? 'product' : 'products'}`,
        desc: c.description || 'Handmade crochet pieces made with soft yarn.',
        href: `/shop?category=${c.slug}`,
      };
    });
  } catch {
    collections = [];
  }

  if (collections.length === 0) {
    collections = FALLBACK_COLLECTIONS.map((c) => ({ ...c, tag: 'Browse', href: '/shop' }));
  }

  const { contact } = siteConfig;
  const waBase = `https://wa.me/${contact.whatsappNumber}`;
  const waCustom = `${waBase}?text=${encodeURIComponent('Hi Ditvi Crochet! I would like to enquire about a custom crochet product.')}`;

  return (
    <div className={styles.aboutWrapper}>
      <StitchField />
      <AnnouncementBar />
      <Navbar />

      <main className={styles.mainContainer}>
        <BreadcrumbNav
          items={[
            { label: 'Home', href: '/' },
            { label: 'About Ditvi Crochet', href: '/about' },
          ]}
        />

        {/* Hero */}
        <section className={styles.hero} aria-labelledby="about-hero-title">
          <div className={styles.heroText}>
            <p className={styles.heroBadge}>
              <MapPin size={14} aria-hidden="true" />
              <span>Handmade in Indore, delivered across India</span>
            </p>
            <h1 id="about-hero-title" className={styles.heroTitle}>
              Crochet gifts, stitched by hand in Indore
            </h1>
            <p className={styles.heroSubtitle}>
              Ditvi Crochet makes keychains, bookmarks, flowers, bags, toys and custom gifts, one stitch at a time.
            </p>

            <div className={styles.heroButtons}>
              <Link href="/shop" className={styles.primaryBtn}>
                <ShoppingBag size={18} aria-hidden="true" />
                <span>Shop crochet</span>
              </Link>
              <Link href="/contact" className={styles.secondaryBtn}>
                <span>Ask for a custom piece</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <ul className={styles.chips} aria-label="What we make">
              {CHIPS.map((c) => (
                <li key={c} className={styles.chip}>
                  {c}
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.heroArt}>
            <YarnBall />
            <CrochetHook className={styles.heroHook} />
          </div>
          <ChainStitches count={18} className={styles.heroChain} />
        </section>

        {/* Story */}
        <section className={styles.story} aria-labelledby="about-story-title">
          <div className={styles.storyCopy}>
            <h2 id="about-story-title" className={styles.sectionHeading}>
              Why we crochet
            </h2>
            <p className={styles.bodyText}>
              Ditvi Crochet began with a simple idea: make useful, joyful and thoughtful gifts by hand. Every piece
              starts with soft yarn and a clear design, then grows one stitch at a time.
            </p>
            <p className={styles.bodyText}>
              We make ready-to-ship products and made-to-order pieces for birthdays, book lovers, return gifts and
              everyday use. Colour choices and personal details help each gift feel special.
            </p>
            <p className={styles.bodyText}>
              From a small keychain to a full gift set, every product is checked for neat stitching, finishing and
              careful packing before it is delivered.
            </p>

            <div className={styles.location}>
              <MapPin size={22} className={styles.locationIcon} aria-hidden="true" />
              <div>
                <h3 className={styles.locationTitle}>Made in Vijay Nagar, Indore</h3>
                <p className={styles.locationText}>
                  Our studio ships handmade crochet gifts with custom colour options to customers across India.
                </p>
              </div>
            </div>
          </div>

          <ul className={styles.facts}>
            {FACTS.map(({ Icon, label, value }) => (
              <li key={value} className={styles.fact}>
                <span className={styles.factIcon}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className={styles.factValue}>{value}</span>
                <span className={styles.factLabel}>{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Pillars */}
        <section aria-labelledby="about-pillars-title">
          <div className={styles.sectionHeader}>
            <h2 id="about-pillars-title" className={styles.sectionHeadingCenter}>
              What goes into every piece
            </h2>
            <p className={styles.sectionSub}>Thoughtful yarn, careful stitching and a handmade finish.</p>
          </div>

          <ul className={styles.pillarsGrid}>
            {PILLARS.map(({ Icon, title, desc }) => (
              <li key={title} className={styles.pillarCard}>
                <span className={styles.pillarIconWrap}>
                  <Icon size={26} aria-hidden="true" />
                </span>
                <h3 className={styles.pillarTitle}>{title}</h3>
                <p className={styles.pillarDesc}>{desc}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Colour studio (interactive) */}
        <section className={styles.studioSection} aria-labelledby="about-studio-title">
          <CrochetHook className={styles.studioHook} />
          <div className={styles.sectionHeader}>
            <h2 id="about-studio-title" className={styles.sectionHeadingCenter}>
              Try a colour on a crochet piece
            </h2>
            <p className={styles.sectionSub}>
              Pick a shape and a shade, then send us the combination you like.
            </p>
          </div>
          <ColourStudio whatsappNumber={contact.whatsappNumber} />
        </section>

        {/* Process (interactive) */}
        <section aria-labelledby="about-process-title">
          <div className={styles.sectionHeader}>
            <h2 id="about-process-title" className={styles.sectionHeadingCenter}>
              From yarn to finished piece
            </h2>
            <p className={styles.sectionSub}>The simple, careful process behind every order.</p>
          </div>
          <ProcessTabs />
        </section>

        {/* Collections */}
        <section aria-labelledby="about-collections-title">
          <div className={styles.sectionHeader}>
            <h2 id="about-collections-title" className={styles.sectionHeadingCenter}>
              Find the piece you love
            </h2>
            <p className={styles.sectionSub}>Browse our crochet collections.</p>
          </div>

          <div className={styles.collectionGrid}>
            {collections.map((c, i) => {
              const Icon = COLLECTION_ICONS[i % COLLECTION_ICONS.length];
              return (
                <Link key={c.href + c.name} href={c.href} className={styles.collectionCard}>
                  <span className={styles.collectionIcon}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className={styles.collectionTag}>{c.tag}</span>
                  <h3 className={styles.collectionName}>{c.name}</h3>
                  <p className={styles.collectionDesc}>{c.desc}</p>
                  <span className={styles.collectionLink}>
                    <span>View collection</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* FAQ (native details, no JS) */}
        <section className={styles.faqSection} aria-labelledby="about-faq-title">
          <div className={styles.sectionHeader}>
            <h2 id="about-faq-title" className={styles.sectionHeadingCenter}>
              Questions before you order
            </h2>
          </div>
          <div className={styles.faqList}>
            {FAQS.map((f) => (
              <details key={f.q} className={styles.faqItem}>
                <summary className={styles.faqQuestion}>
                  <span>{f.q}</span>
                  <ArrowRight size={18} className={styles.faqChevron} aria-hidden="true" />
                </summary>
                <p className={styles.faqAnswer}>{f.a}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd }} />
        </section>

        {/* Studio & contact */}
        <section className={styles.contactSection} aria-labelledby="about-contact-title">
          <div>
            <h2 id="about-contact-title" className={styles.sectionHeading}>
              Talk to the studio
            </h2>
            <p className={styles.bodyText}>
              Our studio is in Vijay Nagar, Indore, Madhya Pradesh. Contact us for product questions, custom colours,
              made-to-order pieces and delivery support.
            </p>

            <ul className={styles.contactList}>
              <li className={styles.contactRow}>
                <MapPin size={20} className={styles.contactIcon} aria-hidden="true" />
                <div>
                  <strong>Studio location</strong>
                  <span>{contact.address.fullAddress}</span>
                </div>
              </li>
              <li className={styles.contactRow}>
                <PhoneCall size={20} className={styles.contactIcon} aria-hidden="true" />
                <div>
                  <strong>WhatsApp</strong>
                  <a href={waBase} target="_blank" rel="noopener noreferrer" className={styles.contactLink}>
                    {contact.phone}
                  </a>
                </div>
              </li>
              <li className={styles.contactRow}>
                <Clock size={20} className={styles.contactIcon} aria-hidden="true" />
                <div>
                  <strong>Support hours</strong>
                  <span>{contact.hours}</span>
                </div>
              </li>
            </ul>
          </div>

          <aside className={styles.callout}>
            <ChainStitches count={9} className={styles.calloutChain} />
            <Heart size={30} className={styles.calloutIcon} aria-hidden="true" />
            <h3 className={styles.calloutTitle}>Custom crochet made for you</h3>
            <p className={styles.calloutText}>
              Need a specific colour, size or gift? Tell us what you have in mind and we will confirm the options and
              making time.
            </p>
            <a href={waCustom} target="_blank" rel="noopener noreferrer" className={styles.calloutBtn}>
              <MessageCircle size={18} aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </a>
          </aside>
        </section>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}