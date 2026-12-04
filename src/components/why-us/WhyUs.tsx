import React from 'react';
import { Leaf, Heart, Palette, Truck, CheckCircle2, Headphones } from 'lucide-react';
import styles from './WhyUs.module.css';

const pillars = [
  {
    icon: Leaf,
    title: 'Soft, Skin-Friendly Yarn',
    desc: 'Quality yarns that feel cozy, wash well and stay gentle on your skin.',
  },
  {
    icon: Heart,
    title: 'Handmade With Love',
    desc: 'Every piece is crocheted stitch by stitch by hand, never made by machine.',
  },
  {
    icon: Palette,
    title: 'Your Colours, Your Size',
    desc: 'Pick your favourite shades and sizes, or ask us for a custom design.',
  },
  {
    icon: Truck,
    title: 'Shipping Across India',
    desc: 'Fast doorstep delivery in protective, gift-ready packaging.',
  },
  {
    icon: CheckCircle2,
    title: 'Razorpay & COD',
    desc: 'Pay securely with UPI, cards or NetBanking via Razorpay, or choose cash on delivery.',
  },
  {
    icon: Headphones,
    title: 'Friendly Support',
    desc: 'Our team helps you pick the right piece and answers every question.',
  },
];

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
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <circle cx="46" cy="50" r="34" fill="currentColor" fillOpacity="0.14" />
      <path d="M13 42 Q46 64 79 38" />
      <path d="M16 60 Q46 82 74 64" />
      <path d="M30 20 Q54 46 68 80" />
      <path d="M14 52 Q30 32 58 18" />
      <path d="M72 76 C88 84 78 94 94 92" />
    </svg>
  );
}

function CrochetHookSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 86 L76 26" strokeWidth="7" />
      <path d="M76 26 C82 18 94 20 91 29 C89 34 83 33 82 29" strokeWidth="5" />
      <path d="M40 62 L52 74" strokeWidth="9" opacity="0.5" />
    </svg>
  );
}

function GrannySquareSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <rect x="8" y="8" width="84" height="84" rx="8" strokeDasharray="2 6" />
      <rect x="22" y="22" width="56" height="56" rx="6" strokeDasharray="2 6" />
      <rect x="36" y="36" width="28" height="28" rx="4" fill="currentColor" fillOpacity="0.14" />
      <circle cx="50" cy="50" r="5" fill="currentColor" />
    </svg>
  );
}

function FlowerSvg() {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="3">
      <circle cx="72" cy="50" r="16" />
      <circle cx="56.8" cy="70.9" r="16" />
      <circle cx="32.2" cy="62.9" r="16" />
      <circle cx="32.2" cy="37.1" r="16" />
      <circle cx="56.8" cy="29.1" r="16" />
      <circle cx="50" cy="50" r="8" fillOpacity="0.5" />
    </svg>
  );
}

export default function WhyUs() {
  return (
    <section id="why-us" className={styles.section} aria-labelledby="why-us-heading">
      {/* Background crochet decoration */}
      <div className={styles.decorLayer} aria-hidden="true">
        <span className={`${styles.decor} ${styles.ball}`}><YarnBallSvg /></span>
        <span className={`${styles.decor} ${styles.hook}`}><CrochetHookSvg /></span>
        <span className={`${styles.decor} ${styles.granny}`}><GrannySquareSvg /></span>
        <span className={`${styles.decor} ${styles.flower}`}><FlowerSvg /></span>
      </div>

      <div className={styles.container}>
        <div className={styles.header}>
          <h2 id="why-us-heading" className={styles.title}>
            Why customers choose Ditvi Crochet
          </h2>
          <ChainStitch />
          <p className={styles.subtitle}>
            Made by hand, packed with care and backed by people who always reply.
          </p>
        </div>

        <ul className={styles.grid}>
          {pillars.map(({ icon: Icon, title, desc }) => (
            <li key={title} className={styles.card}>
              <span className={styles.iconWrap}>
                <Icon size={24} aria-hidden="true" />
              </span>
              <h3 className={styles.cardTitle}>{title}</h3>
              <p className={styles.cardDesc}>{desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}