import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  Cookie,
  CreditCard,
  EyeOff,
  Heart,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Phone,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
} from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import siteConfig from '@/data/site-config.json';
import styles from './Privacy.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy | Ditvi Crochet',
  description:
    'Learn how Ditvi Crochet collects, uses and protects personal information for handmade crochet orders, customer accounts, payments and delivery under applicable Indian privacy laws.',
  alternates: { canonical: 'https://crochet.ditvi.org/privacy-policy' },
  openGraph: {
    title: 'Privacy Policy | Ditvi Crochet',
    description: 'Learn how Ditvi Crochet protects personal information for crochet orders, accounts, payments and delivery across India.',
    url: 'https://crochet.ditvi.org/privacy-policy',
    siteName: 'Ditvi Crochet',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: 'https://crochet.ditvi.org/og-image.webp', width: 1200, height: 630, alt: 'Ditvi Crochet privacy policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | Ditvi Crochet',
    description: 'Learn how Ditvi Crochet protects personal information for crochet orders, accounts, payments and delivery across India.',
    images: ['https://crochet.ditvi.org/og-image.webp'],
  },
};

/* ---------- Static content (created once per module load) ---------- */

const SECTIONS = [
  { id: 'info-collected', label: 'Information we collect' },
  { id: 'info-use', label: 'How we use it' },
  { id: 'sharing', label: 'Who we share it with' },
  { id: 'payment-security', label: 'Payment security' },
  { id: 'cookies-storage', label: 'Cookies and local storage' },
  { id: 'your-rights', label: 'Your choices and rights' },
  { id: 'grievance', label: 'Grievance and contact' },
] as const;

const GLANCE = [
  { Icon: EyeOff, title: 'No data selling', text: 'We never sell your personal data.' },
  { Icon: CreditCard, title: 'Razorpay payments', text: 'We never see your card or UPI PIN.' },
  { Icon: ClipboardList, title: 'Only what we need', text: 'Just enough to make and ship orders.' },
  { Icon: Trash2, title: 'Ask us to erase', text: 'Request correction or deletion anytime.' },
] as const;

/* ---------- Static SVG decor (server-rendered, no JS) ---------- */

function StitchField() {
  return (
    <svg className={styles.stitchField} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="privacy-v-stitch" width="26" height="30" patternUnits="userSpaceOnUse">
          <path d="M4 4 L13 24 L22 4" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#privacy-v-stitch)" />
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

function SectionHead({ n, id, Icon, title }: { n: number; id: string; Icon: typeof Lock; title: string }) {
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

export default function PrivacyPolicyPage() {
  const { contact } = siteConfig;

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
            { label: 'Privacy Policy', href: '/privacy-policy' },
          ]}
        />

        {/* Hero */}
        <section className={styles.hero} aria-labelledby="privacy-title">
          <div className={styles.heroText}>
            <p className={styles.heroBadge}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Your data, handled with care</span>
            </p>
            <h1 id="privacy-title" className={styles.heroTitle}>
              Privacy policy
            </h1>
            <p className={styles.heroSubtitle}>
              What we collect, why we collect it and how we keep it safe. Last updated November 2026, in line with the
              Information Technology Act, 2000 and the Digital Personal Data Protection (DPDP) Act of India.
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
              <Link href="/terms-and-conditions" className={styles.relatedLink}>
                <span>Terms and conditions</span>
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
            <section id="info-collected" className={styles.block} aria-labelledby="info-collected-title">
              <SectionHead n={1} id="info-collected" Icon={UserCheck} title="Information we collect" />
              <p className={styles.paragraph}>
                We collect only what we need to take your order, make your crochet piece and deliver it across India.
              </p>
              <ul className={styles.list}>
                <li>
                  <strong>Contact details:</strong> your name, mobile number and email address.
                </li>
                <li>
                  <strong>Delivery address:</strong> house or flat number, street or area, landmark, city, state and
                  6-digit PIN code.
                </li>
                <li>
                  <strong>Custom order details:</strong> the colours, size, name or initials and any notes you share
                  for a made-to-order piece.
                </li>
                <li>
                  <strong>Order and payment records:</strong> Razorpay transaction IDs, payment status and the GST
                  invoice for your order.
                </li>
                <li>
                  <strong>Messages:</strong> what you send us through our contact form, email or WhatsApp.
                </li>
                <li>
                  <strong>Account activity:</strong> your cart, wishlist and order history if you create an account.
                </li>
              </ul>
              <p className={styles.paragraph}>
                <strong>No-refund policy:</strong> this policy applies to every ready-made and custom product sold by Ditvi Crochet. Refunds are not available for change of mind or confirmed custom specifications. Replacement may be offered for damage, defects or incorrect items received within the published replacement period.
              </p>
            </section>

            <section id="info-use" className={styles.block} aria-labelledby="info-use-title">
              <SectionHead n={2} id="info-use" Icon={ClipboardList} title="How we use it" />
              <ul className={styles.list}>
                <li>To confirm, make, pack and deliver your order, and to keep you updated on its progress.</li>
                <li>To confirm custom colours and details with you before we start crocheting.</li>
                <li>To answer your questions and handle replacements or damage claims.</li>
                <li>To issue invoices and meet our tax and legal duties.</li>
                <li>To keep our website secure and working properly.</li>
              </ul>
            </section>

            <ThreadDivider />

            <section id="sharing" className={styles.block} aria-labelledby="sharing-title">
              <SectionHead n={3} id="sharing" Icon={Share2} title="Who we share it with" />
              <p className={styles.paragraph}>
                We do not sell, rent or trade your personal information to advertisers or data brokers. We share it only
                with the services that help us complete your order:
              </p>
              <ul className={styles.list}>
                <li>
                  <strong>Courier partners</strong> receive your name, phone number and delivery address so they can
                  deliver your parcel.
                </li>
                <li>
                  <strong>Razorpay</strong> processes your payment securely.
                </li>
                <li>
                  <strong>Authorities</strong> may receive information only when the law requires it.
                </li>
              </ul>
            </section>

            <section id="payment-security" className={styles.block} aria-labelledby="payment-security-title">
              <SectionHead n={4} id="payment-security" Icon={CreditCard} title="Payment security" />
              <p className={styles.paragraph}>
                We never store, process or see your card numbers, CVV codes, card PINs or UPI PINs. Online payments are
                handled directly by <strong>Razorpay</strong> over an encrypted connection, under Indian banking
                regulations and card-industry security standards.
              </p>
              <div className={styles.note}>
                <Lock size={20} className={styles.noteIcon} aria-hidden="true" />
                <p>Always check that you are on crochet.ditvi.org before you pay. We will never ask for your PIN or OTP.</p>
              </div>
            </section>

            <section id="cookies-storage" className={styles.block} aria-labelledby="cookies-storage-title">
              <SectionHead n={5} id="cookies-storage" Icon={Cookie} title="Cookies and local storage" />
              <p className={styles.paragraph}>
                We use secure session cookies and your browser&rsquo;s local storage only to keep your cart, wishlist and
                login working, and to remember your delivery PIN code between visits. You can clear them at any time in
                your browser settings, though your cart may then reset.
              </p>
            </section>

            <section id="your-rights" className={styles.block} aria-labelledby="your-rights-title">
              <SectionHead n={6} id="your-rights" Icon={UserCog} title="Your choices and rights" />
              <ul className={styles.list}>
                <li>You can ask to see the personal information we hold about you.</li>
                <li>You can ask us to correct anything that is wrong or out of date.</li>
                <li>You can ask us to erase your information, except what we must keep for invoices and legal reasons.</li>
                <li>You can stop WhatsApp updates at any time by muting or leaving our channel.</li>
              </ul>
              <p className={styles.paragraph}>
                We keep your information only as long as we need it for your orders, invoices and legal duties.
              </p>
            </section>

            <section id="grievance" className={styles.block} aria-labelledby="grievance-title">
              <SectionHead n={7} id="grievance" Icon={HelpCircle} title="Grievance and contact" />
              <p className={styles.paragraph}>
                For privacy questions, correction or erasure requests, or any complaint, please contact our Grievance
                Officer at the Ditvi Crochet Compliance Desk. We reply within 24 hours.
              </p>

              <ul className={styles.contactCard}>
                <li className={styles.contactRow}>
                  <MapPin size={20} className={styles.contactIcon} aria-hidden="true" />
                  <div>
                    <strong>Studio address</strong>
                    <span>{contact.address.fullAddress}</span>
                  </div>
                </li>
                <li className={styles.contactRow}>
                  <Mail size={20} className={styles.contactIcon} aria-hidden="true" />
                  <div>
                    <strong>Email</strong>
                    <a href={`mailto:${contact.email}`} className={styles.contactLink}>
                      {contact.email}
                    </a>
                  </div>
                </li>
                <li className={styles.contactRow}>
                  <Phone size={20} className={styles.contactIcon} aria-hidden="true" />
                  <div>
                    <strong>Call or WhatsApp</strong>
                    <a href={`tel:${contact.rawPhone}`} className={styles.contactLink}>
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
            </section>

            <p className={styles.footerNote}>
              <Heart size={16} aria-hidden="true" />
              <span>Thank you for trusting Ditvi Crochet with your details.</span>
            </p>
          </article>
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}