import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  ArrowRight,
  Clock,
  CreditCard,
  FileText,
  Heart,
  IndianRupee,
  Landmark,
  Mail,
  MessageCircle,
  PackageCheck,
  Phone,
  RotateCcw,
  Scale,
  Scissors,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import siteConfig from '@/data/site-config.json';
import styles from './Terms.module.css';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Ditvi Crochet',
  description:
    'Review Ditvi Crochet terms for handmade crochet orders, custom requests, pricing, payments, shipping, returns, replacements, cancellations and governing law in India.',
  alternates: { canonical: 'https://crochet.ditvi.org/terms-and-conditions' },
  openGraph: {
    title: 'Terms & Conditions | Ditvi Crochet',
    description: 'Review Ditvi Crochet terms for handmade orders, custom requests, payments, shipping, cancellations and replacements across India.',
    url: 'https://crochet.ditvi.org/terms-and-conditions',
    siteName: 'Ditvi Crochet',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: 'https://crochet.ditvi.org/og-image.webp', width: 1200, height: 630, alt: 'Ditvi Crochet terms and conditions' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms & Conditions | Ditvi Crochet',
    description: 'Review Ditvi Crochet terms for handmade orders, custom requests, payments, shipping, cancellations and replacements across India.',
    images: ['https://crochet.ditvi.org/og-image.webp'],
  },
};

/* ---------- Static content (created once per module load) ---------- */

const SECTIONS = [
  { id: 'agreement', label: 'Agreement to terms' },
  { id: 'products', label: 'Handmade and custom pieces' },
  { id: 'pricing', label: 'Pricing and GST' },
  { id: 'payment', label: 'Payment' },
  { id: 'shipping', label: 'Shipping and delivery' },
  { id: 'returns', label: 'Replacements and damage claims' },
  { id: 'jurisdiction', label: 'Governing law' },
] as const;

const GLANCE = [
  { Icon: IndianRupee, title: 'GST included', text: 'Prices are MRP, inclusive of GST.' },
  { Icon: CreditCard, title: 'Pay online', text: 'Secure payment through Razorpay.' },
  { Icon: Truck, title: '2 to 5 days', text: 'Typical delivery after dispatch.' },
  { Icon: RotateCcw, title: '7-day replacement', text: 'For damaged or wrong items; no refund on custom pieces.' },
] as const;

/* ---------- Static SVG decor (server-rendered, no JS) ---------- */

function StitchField() {
  return (
    <svg className={styles.stitchField} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="terms-v-stitch" width="26" height="30" patternUnits="userSpaceOnUse">
          <path d="M4 4 L13 24 L22 4" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#terms-v-stitch)" />
    </svg>
  );
}

function YarnBall({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.ball} ${className}`} viewBox="0 0 300 260" aria-hidden="true" focusable="false">
      <circle className={styles.ballBody} cx="130" cy="120" r="96" />
      <g className={styles.ballLines}>
        <path d="M48 84 C92 56 168 58 212 94" />
        <path d="M36 118 C90 86 176 88 224 124" />
        <path d="M40 154 C94 122 180 126 220 158" />
        <path d="M58 188 C106 160 176 162 204 190" />
        <path d="M90 46 C58 100 66 176 108 214" />
        <path d="M138 26 C102 84 106 166 146 214" />
        <path d="M184 36 C156 92 160 166 186 208" />
      </g>
      <path
        className={styles.ballThread}
        d="M182 198 C230 232 232 252 266 244 C298 236 276 204 252 220 C232 234 246 256 214 258"
      />
    </svg>
  );
}

function Hook({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.hook} ${className}`} viewBox="0 0 220 40" aria-hidden="true" focusable="false">
      <path
        className={styles.hookShaft}
        d="M8 20 H150 M150 20 C168 20 176 12 184 10 C192 8 196 14 190 18"
      />
      <rect className={styles.hookHandle} x="150" y="12" width="62" height="16" rx="8" />
    </svg>
  );
}

function ThreadDivider() {
  return (
    <svg className={styles.divider} viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        d="M0 12 C40 0 80 24 120 12 C160 0 200 24 240 12 C280 0 320 24 360 12 C400 0 440 24 480 12 C520 0 560 24 600 12"
        className={styles.dividerPath}
      />
    </svg>
  );
}

function SectionHead({ n, id, Icon, title }: { n: number; id: string; Icon: typeof FileText; title: string }) {
  return (
    <div className={styles.sectionHeader}>
      <span className={styles.sectionIcon}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        <span className={styles.sectionNum}>{n}.</span> {title}
      </h2>
    </div>
  );
}

/* ---------- Page ---------- */

export default function TermsAndConditionsPage() {
  const { brand, contact } = siteConfig;

  return (
    <div className={styles.wrapper}>
      <StitchField />
      <div className={styles.progress} aria-hidden="true" />
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <BreadcrumbNav
          items={[
            { label: 'Home', href: '/' },
            { label: 'Terms & Conditions', href: '/terms-and-conditions' },
          ]}
        />

        {/* Hero */}
        <section className={styles.hero} aria-labelledby="terms-title">
          <div className={styles.heroText}>
            <p className={styles.heroBadge}>
              <Scale size={14} aria-hidden="true" />
              <span>Terms of service</span>
            </p>
            <h1 id="terms-title" className={styles.heroTitle}>
              Terms and conditions
            </h1>
            <p className={styles.heroSubtitle}>
              The simple rules for ordering handmade crochet from Ditvi Crochet. Effective November 2026, governed by
              the laws of India.
            </p>
          </div>
          <div className={styles.heroArt} aria-hidden="true">
            <YarnBall />
            <Hook className={styles.heroHook} />
          </div>
        </section>

        {/* At a glance */}
        <ul className={styles.glance} aria-label="Key points">
          {GLANCE.map(({ Icon, title, text }) => (
            <li key={title} className={styles.glanceCard}>
              <span className={styles.glanceIcon}>
                <Icon size={22} aria-hidden="true" />
              </span>
              <div>
                <p className={styles.glanceTitle}>{title}</p>
                <p className={styles.glanceText}>{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className={styles.layout}>
          {/* Sidebar */}
          <aside className={styles.sidebar}>
            <nav className={styles.tocCard} aria-labelledby="toc-heading">
              <h2 id="toc-heading" className={styles.sidebarHeading}>
                On this page
              </h2>
              <ol className={styles.tocList}>
                {SECTIONS.map((s, i) => (
                  <li key={s.id} className={styles.tocItem}>
                    <a href={`#${s.id}`} className={styles.tocLink}>
                      <span className={styles.tocNum}>{i + 1}</span>
                      <span>{s.label}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className={styles.relatedCard}>
              <h2 className={styles.sidebarHeading}>Related</h2>
              <Link href="/privacy-policy" className={styles.relatedLink}>
                <span>Privacy policy</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/contact" className={styles.relatedLink}>
                <span>Contact us</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </aside>

          {/* Policy */}
          <article className={styles.policy}>
            <section id="agreement" className={styles.block} aria-labelledby="agreement-title">
              <SectionHead n={1} id="agreement" Icon={FileText} title="Agreement to terms" />
              <p className={styles.paragraph}>
                By visiting, browsing or buying handmade crochet from <strong>Ditvi Crochet</strong> (&ldquo;we&rdquo;,
                &ldquo;us&rdquo; or &ldquo;our&rdquo;), you agree to these Terms and Conditions, our{' '}
                <Link href="/privacy-policy">Privacy Policy</Link> and our 7-day replacement policy below.
              </p>
            </section>

            <section id="products" className={styles.block} aria-labelledby="products-title">
              <SectionHead n={2} id="products" Icon={Scissors} title="Handmade and custom pieces" />
              <ul className={styles.list}>
                <li>
                  <strong>Handmade variation:</strong> every piece is crocheted by hand, so size, stitch pattern and
                  yarn shade can differ slightly from the photos. This is part of handmade work and is not a defect.
                </li>
                <li>
                  <strong>Custom orders:</strong> for made-to-order pieces, we confirm the colours, size, name or other
                  details with you before we start making. Please check them carefully, because we make the piece to
                  those details.
                </li>
                <li>
                  <strong>Making time:</strong> it depends on the size and detail of the piece, and we confirm it with
                  you on WhatsApp before you pay.
                </li>
                <li>
                  <strong>Materials:</strong> yarn details are listed on each product page. Colours may look slightly
                  different on different screens.
                </li>
                <li>
                  <strong>No refunds:</strong> completed custom or personalized pieces are made especially for you and
                  cannot be cancelled or refunded after making begins. Ready-made items are not eligible for a refund
                  unless they arrive damaged, defective or incorrect.
                </li>
              </ul>
            </section>

            <ThreadDivider />

            <section id="pricing" className={styles.block} aria-labelledby="pricing-title">
              <SectionHead n={3} id="pricing" Icon={IndianRupee} title="Pricing and GST" />
              <p className={styles.paragraph}>
                All prices are in Indian Rupees (INR, ₹). Prices shown are MRP, inclusive of applicable Goods and
                Services Tax (GST), under GSTIN <strong>{brand.gstin}</strong>. Free delivery applies to eligible
                orders across serviceable PIN codes in India.
              </p>
            </section>

            <section id="payment" className={styles.block} aria-labelledby="payment-title">
              <SectionHead n={4} id="payment" Icon={CreditCard} title="Payment" />
              <p className={styles.paragraph}>
                Orders are paid online at checkout through Razorpay, using UPI, cards or NetBanking. We start making or
                dispatching your order once payment is confirmed. We never see or store your card details.
              </p>
            </section>

            <section id="shipping" className={styles.block} aria-labelledby="shipping-title">
              <SectionHead n={5} id="shipping" Icon={Truck} title="Shipping and delivery" />
              <p className={styles.paragraph}>
                Ready-made orders are checked, packed and dispatched within 24 to 48 business hours from our studio in{' '}
                {contact.address.city}, {contact.address.state}. Made-to-order pieces are dispatched once they are
                finished. Parcels travel with trusted Indian courier partners and usually arrive within 2 to 5
                business days, depending on your PIN code.
              </p>
              <div className={styles.note}>
                <PackageCheck size={20} className={styles.noteIcon} aria-hidden="true" />
                <p>
                  Please record a short video while opening your parcel. It makes any damage claim quick to resolve.
                </p>
              </div>
            </section>

            <section id="returns" className={styles.block} aria-labelledby="returns-title">
              <SectionHead n={6} id="returns" Icon={RotateCcw} title="Replacements and damage claims" />
              <p className={styles.paragraph}>
                If your piece arrives damaged, defective or different from what you ordered, we will replace it rather
                than issue a refund. The replacement window is 7 days from delivery, and the item should be unused and
                in its original packaging. General refunds are not available for change of mind, colour preference or
                custom specifications already confirmed.
              </p>

              <div className={styles.callout}>
                <ShieldCheck size={24} className={styles.calloutIcon} aria-hidden="true" />
                <div>
                  <h3 className={styles.calloutTitle}>Need to report a problem?</h3>
                  <p className={styles.calloutText}>
                    Send photos or an unboxing video within 48 hours of delivery.
                  </p>
                  <div className={styles.calloutActions}>
                    <a href={`tel:${contact.rawPhone}`} className={styles.calloutBtn}>
                      <Phone size={16} aria-hidden="true" />
                      <span>{contact.phone}</span>
                    </a>
                    <a href={`https://wa.me/${contact.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className={styles.calloutBtn}>
                      <MessageCircle size={16} aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                    <a href={`mailto:${contact.email}`} className={styles.calloutBtn}>
                      <Mail size={16} aria-hidden="true" />
                      <span>Email us</span>
                    </a>
                  </div>
                </div>
              </div>
            </section>

            <section id="jurisdiction" className={styles.block} aria-labelledby="jurisdiction-title">
              <SectionHead n={7} id="jurisdiction" Icon={Landmark} title="Governing law" />
              <p className={styles.paragraph}>
                These Terms are governed by the laws of India. For any dispute, the courts in{' '}
                <strong>
                  {contact.address.city}, {contact.address.state}, {contact.address.country}
                </strong>{' '}
                have sole jurisdiction.
              </p>
            </section>

            <p className={styles.footerNote}>
              <Clock size={16} aria-hidden="true" />
              <span>Questions about these terms? Our team replies within 24 hours.</span>
              <Heart size={16} aria-hidden="true" />
            </p>
          </article>
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}