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
  Sparkles,
  ShieldCheck,
  Award,
  HeartHandshake,
  Compass,
  ArrowRight,
  MapPin,
  PhoneCall,
  Clock,
  Layers,
} from 'lucide-react';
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

export default async function AboutPage() {
  const pillars = [
    {
      icon: <Sparkles className={styles.pillarIcon} size={28} />,
      title: 'Handmade by a Real Maker',
      desc: 'Each piece is crocheted stitch by stitch, giving every flower, toy, bag or accessory a carefully finished handmade character.',
    },
    {
      icon: <ShieldCheck className={styles.pillarIcon} size={28} />,
      title: 'Soft, Carefully Selected Yarn',
      desc: 'We choose comfortable and durable yarns suited to the finished product, with clear material details on every listing.',
    },
    {
      icon: <Layers className={styles.pillarIcon} size={28} />,
      title: 'Colours Made Your Way',
      desc: 'Many products can be personalised with your preferred colours, initials or small gift details where customisation is available.',
    },
    {
      icon: <Award className={styles.pillarIcon} size={28} />,
      title: 'Thoughtful Quality Checks',
      desc: 'Stitches, seams, finishing and packaging are checked before each order leaves our workspace for delivery across India.',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Choose the Piece',
      desc: 'Choose a ready-made crochet keychain, bookmark, flower, toy, bag or personalised gift from the Ditvi Crochet catalogue.',
    },
    {
      step: '02',
      title: 'Select Colours and Details',
      desc: 'For made-to-order pieces, confirm the colour, size or personalised name so the making process begins with the right details.',
    },
    {
      step: '03',
      title: 'Crochet and Finish by Hand',
      desc: 'Our team crochets, stuffs or assembles the item, then checks the stitches and completes the finishing.',
    },
    {
      step: '04',
      title: 'Pack and Ship with Care',
      desc: 'The finished crochet piece is inspected, carefully packed and handed to the courier for delivery across India.',
    },
  ];

  let dbCategories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    _count: { products: number };
  }> = [];

  try {
    dbCategories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { createdAt: 'asc' },
      take: 8,
    });
  } catch {
    dbCategories = [];
  }

  const categories = dbCategories.map((c) => ({
    name: c.name,
    tag: `${c._count?.products ?? 0} ${c._count?.products === 1 ? 'Product' : 'Products'}`,
    desc:
      c.description ||
      'Handmade crochet keychains, bookmarks, flowers, bags, toys and custom gifts made with soft yarn.',
    href: `/shop?category=${c.slug}`,
  }));

  return (
    <div className={styles.aboutWrapper}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.mainContainer}>
        {/* Breadcrumb Navigation */}
        <div className={styles.breadcrumbWrapper}>
          <BreadcrumbNav
            items={[
              { label: 'Home', href: '/' },
              { label: 'About Ditvi Crochet', href: '/about' },
            ]}
          />
        </div>

        {/* Hero Section */}
        <section className={styles.heroSection}>
          <div className={styles.heroContent}>
            <div className={styles.sacredBadge}>
              <Sparkles size={14} color="var(--secondary)" />
              <span>Handmade in Indore · Delivered Across India</span>
            </div>
            <h1 className={styles.heroTitle}>
              Handmade Crochet, Made <br className={styles.desktopBr} />
              With Care and Colour
            </h1>
            <p className={styles.heroSubtitle}>
              Welcome to <strong>Ditvi Crochet</strong>. We are an Indore-based handmade crochet brand creating keychains, bookmarks, flowers, bags, toys and thoughtful custom gifts.
            </p>
            <div className={styles.heroButtons}>
              <Link href="/shop" className={styles.primaryBtn}>
                <span>Explore Crochet Products</span>
                <ArrowRight size={16} />
              </Link>
              <Link href="/contact" className={styles.secondaryBtn}>
                <span>Ask for a Custom Piece</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Our Crochet Story */}
        <section className={styles.storySection}>
          <div className={styles.storyGrid}>
            <div className={styles.storyCard}>
              <span className={styles.storyTag}>Our Crochet Story</span>
              <h2 className={styles.sectionHeading}>The Purpose Behind Ditvi Crochet</h2>
              <p className={styles.storyText}>
                Ditvi Crochet began with a simple idea: to make useful, joyful and thoughtful gifts by hand. Every piece starts with soft yarn and a clear design, then grows one stitch at a time.
              </p>
              <p className={styles.storyText}>
                We create ready-made products and made-to-order pieces for birthdays, book lovers, return gifts and everyday use. Colour choices and personal details help each gift feel special.
              </p>
              <p className={styles.storyText}>
                From a small keychain to a crochet gift set, every product is checked for neat stitching, finishing and careful packing before it is delivered.
              </p>

              <div className={styles.heritageHighlight}>
                <Compass size={22} className={styles.highlightIcon} />
                <div>
                  <h4 className={styles.highlightTitle}>Handmade in Indore</h4>
                  <p className={styles.highlightText}>
                    Based in Vijay Nagar, Indore, Ditvi Crochet serves customers across India with handmade crochet gifts and custom colour options.
                  </p>
                </div>
              </div>
            </div>

            <div className={styles.storyVisual}>
              <div className={styles.statBoxGrid}>
                <div className={styles.statBox}>
                  <span className={styles.statNum}>100%</span>
                  <span className={styles.statLabel}>Hand-Crocheted by Hand</span>
                </div>
                <div className={styles.statBox}>
                  <span className={styles.statNum}>Soft</span>
                  <span className={styles.statLabel}>Comfortable Quality Yarn</span>
                </div>
                <div className={styles.statBox}>
                  <span className={styles.statNum}>Custom</span>
                  <span className={styles.statLabel}>Colours and Personal Details</span>
                </div>
                <div className={styles.statBox}>
                  <span className={styles.statNum}>India</span>
                  <span className={styles.statLabel}>Pan-India Delivery</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars */}
        <section className={styles.pillarsSection}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>Our Craft</span>
            <h2 className={styles.sectionHeadingCenter}>The Four Pillars of Ditvi Crochet</h2>
            <p className={styles.sectionSubCenter}>
              Thoughtful yarn, careful stitching and a handmade finish for every product.
            </p>
          </div>

          <div className={styles.pillarsGrid}>
            {pillars.map((p, idx) => (
              <div key={idx} className={styles.pillarCard}>
                <div className={styles.pillarIconWrap}>{p.icon}</div>
                <h3 className={styles.pillarTitle}>{p.title}</h3>
                <p className={styles.pillarDesc}>{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Consecration Ritual Flow */}
        <section className={styles.processSection}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>How It Is Made</span>
            <h2 className={styles.sectionHeadingCenter}>From Yarn to Finished Piece</h2>
            <p className={styles.sectionSubCenter}>
              The simple, careful process behind every handmade Ditvi Crochet product.
            </p>
          </div>

          <div className={styles.stepsGrid}>
            {steps.map((st, i) => (
              <div key={i} className={styles.stepCard}>
                <span className={styles.stepNumber}>{st.step}</span>
                <h3 className={styles.stepTitle}>{st.title}</h3>
                <p className={styles.stepDesc}>{st.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sacred Categories Overview */}
        <section className={styles.categoriesSection}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>Crochet Collections</span>
            <h2 className={styles.sectionHeadingCenter}>Find the Piece You Love</h2>
            <p className={styles.sectionSubCenter}>
              Explore handmade keychains, bookmarks, flowers, bags, toys and custom gifts.
            </p>
          </div>

          <div className={styles.categoryGrid}>
            {categories.map((c, idx) => (
              <Link key={idx} href={c.href} className={styles.catCard}>
                <span className={styles.catTag}>{c.tag}</span>
                <h3 className={styles.catName}>{c.name}</h3>
                <p className={styles.catDesc}>{c.desc}</p>
                <div className={styles.catLink}>
                  <span>Explore Collection</span>
                  <ArrowRight size={14} />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Studio Info */}
        <section className={styles.contactSanctumSection}>
          <div className={styles.sanctumGrid}>
            <div>
              <span className={styles.storyTag}>Ditvi Crochet Studio</span>
              <h2 className={styles.sectionHeading}>Visit or Inquire With Our Studio</h2>
              <p className={styles.storyText}>
                Our studio is in Vijay Nagar, Indore, Madhya Pradesh. Contact our team for product questions, custom colours, made-to-order pieces and delivery support.
              </p>

              <div className={styles.contactDetails}>
                <div className={styles.contactDetailRow}>
                  <MapPin size={20} className={styles.contactDetailIcon} />
                  <div>
                    <strong>Studio Location:</strong>
                    <span>{siteConfig.contact.address.fullAddress}</span>
                  </div>
                </div>

                <div className={styles.contactDetailRow}>
                  <PhoneCall size={20} className={styles.contactDetailIcon} />
                  <div>
                    <strong>WhatsApp Helpline:</strong>
                    <a href={`https://wa.me/${siteConfig.contact.whatsappNumber}`} target="_blank" rel="noreferrer" className={styles.helplineLink}>
                      {siteConfig.contact.phone}
                    </a>
                  </div>
                </div>

                <div className={styles.contactDetailRow}>
                  <Clock size={20} className={styles.contactDetailIcon} />
                  <div>
                    <strong>Customer Support:</strong>
                    <span>{siteConfig.contact.hours}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.calloutBox}>
              <HeartHandshake size={32} className={styles.calloutIcon} />
              <h3 className={styles.calloutTitle}>Custom Crochet Made for You</h3>
              <p className={styles.calloutText}>
                Looking for a specific colour, size or handmade gift? Tell Ditvi Crochet what you need and our team will help confirm the options and making time.
              </p>
              <Link
                href={`https://wa.me/${siteConfig.contact.whatsappNumber}?text=${encodeURIComponent('Hi Ditvi Crochet! I would like to enquire about a custom crochet product.')}`}
                target="_blank"
                className={styles.calloutBtn}
              >
                <span>Consult Crochet Options on WhatsApp</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
