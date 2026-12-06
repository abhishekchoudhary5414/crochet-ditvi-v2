import React from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Headphones,
  Mail,
  PackageCheck,
  Palette,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import siteConfig from '@/data/site-config.json';
import styles from './NoRefundPolicy.module.css';

/*
 * Server component with no state: the open and close behavior comes from the
 * browser's own <details> element, so this section ships zero client JavaScript.
 */

const SUPPORT_EMAIL = siteConfig.contact.email;

const FEATURES: Array<{ icon: LucideIcon; title: string; desc: string }> = [
  { icon: Scissors, title: 'Handmade With Care', desc: 'Every piece is crocheted stitch by stitch' },
  { icon: ShieldCheck, title: 'Quality Yarn', desc: 'Soft, durable yarn chosen for each project' },
  { icon: Headphones, title: 'Friendly Support', desc: 'Help with care, sizing and custom orders' },
  { icon: Truck, title: 'Fast Delivery', desc: 'Quick shipping across the country' },
];

const DAMAGE_STEPS = [
  { icon: PackageCheck, title: 'Keep the parcel', desc: 'Save the box and packaging until your claim is reviewed.' },
  { icon: Camera, title: 'Take clear photos', desc: 'Show the damage and the outside of the parcel.' },
  { icon: Mail, title: 'Email us quickly', desc: 'Send the photos with your order number as soon as you notice.' },
];

const CUSTOM_POINTS = [
  { title: 'Made just for you', text: 'Your colors, size or stitched name make the piece one of a kind, so it cannot be sold to anyone else.' },
  { title: 'Cannot be undone', text: 'Once the yarn is cut and stitched into your design, the work cannot be reversed or reused.' },
  { title: 'Time and materials committed', text: 'We start your piece as soon as the order is confirmed, using yarn set aside for you.' },
  { title: 'No refunds on every product', text: 'This no-refund policy applies to ready-made products and finished custom pieces. Only damage, defects or incorrect items are eligible for replacement.' },
];

export default function NoRefundPolicy() {
  return (
    <section className={styles.policyContainer} aria-label="Why shop with us and our refund policy">
      {/* 1. Why shop with Ditvi Crochet */}
      <div className={styles.whyChooseBox}>
        <h3 className={styles.whyChooseHeading}>
          <Sparkles size={20} className={styles.accentIcon} aria-hidden="true" />
          <span>Why Shop With Ditvi Crochet?</span>
        </h3>
        <ul className={styles.featuresGrid}>
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <li key={title} className={styles.featureCard}>
              <span className={styles.featureIconWrap}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <div>
                <h4 className={styles.featureTitle}>{title}</h4>
                <p className={styles.featureDesc}>{desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* 2. No refund policy */}
      <div className={styles.refundCard}>
        <div className={styles.policyHeader}>
          <span className={styles.policyHeaderIcon}>
            <ShieldAlert size={24} aria-hidden="true" />
          </span>
          <div>
            <span className={styles.policyEyebrow}>Ditvi Crochet terms</span>
            <h3 className={styles.policyMainTitle}>No Refund Policy</h3>
          </div>
        </div>

        <div className={styles.policyBody}>
          <details className={styles.accordion} open>
            <summary className={styles.summary}>
              <span className={styles.summaryTitle}>No refunds</span>
              <ChevronDown size={20} className={styles.chevron} aria-hidden="true" />
            </summary>
            <div className={styles.accordionBody}>
              <p className={styles.blockText}>Ditvi Crochet follows a no-refund policy for every product. All sales are final for ready-made and custom crochet purchases. We provide replacement only for confirmed damage, defect or incorrect items during delivery.</p>
            </div>
          </details>

          <details className={styles.accordion}>
            <summary className={styles.summary}>
              <span className={styles.summaryTitle}>Damaged in shipping</span>
              <ChevronDown size={20} className={styles.chevron} aria-hidden="true" />
            </summary>
            <div className={styles.accordionBody}>
              <p className={styles.blockText}>In the rare case your order arrives damaged, please contact support right away with photos so we can review it. Here is what helps us most:</p>
              <ol className={styles.steps}>
                {DAMAGE_STEPS.map(({ icon: Icon, title, desc }, i) => (
                  <li key={title} className={styles.step}>
                    <span className={styles.stepNumber}>{i + 1}</span>
                    <div>
                      <h5 className={styles.stepTitle}>
                        <Icon size={15} className={styles.stepIcon} aria-hidden="true" />
                        {title}
                      </h5>
                      <p className={styles.stepDesc}>{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </details>

          <div className={styles.supportBox}>
            <Mail size={18} className={styles.supportIcon} aria-hidden="true" />
            <span>
              <strong>Need help?</strong> Our support team is happy to answer any question at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className={styles.supportLink}>
                {SUPPORT_EMAIL}
              </a>
              .
            </span>
          </div>

          {/* Custom order callout */}
          <div className={styles.customCallout}>
            <div className={styles.calloutTitleRow}>
              <span className={styles.calloutIcon}>
                <Palette size={20} aria-hidden="true" />
              </span>
              <h4 className={styles.calloutHeading}>Why No Refund for Made-to-Order Pieces?</h4>
            </div>

            <p className={styles.calloutIntro}>
              When you choose a custom option, such as your own colors, a special size, or a name or initials stitched in, we crochet that piece just for you. Once we begin:
            </p>

            <ul className={styles.pointsList}>
              {CUSTOM_POINTS.map((point) => (
                <li key={point.title}>
                  <CheckCircle2 size={16} className={styles.checkIcon} aria-hidden="true" />
                  <span>
                    <strong>{point.title}:</strong> {point.text}
                  </span>
                </li>
              ))}
            </ul>

            <p className={styles.calloutClosing}>
              Please double-check your colors, size and spelling before you confirm. If you would rather not customize, you can choose a ready-made piece, which still follows our standard no-refund policy.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}