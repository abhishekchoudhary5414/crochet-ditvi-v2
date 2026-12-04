'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  Gift,
  Palette,
  Scissors,
  ShoppingBag,
} from 'lucide-react';
import styles from './HowWeWork.module.css';

/* ---------------------------------------------------------------------------
   EDIT THE TEXT AND STEPS HERE
   --------------------------------------------------------------------------- */
const CONTENT = {
  eyebrow: 'How we work',
  title: 'From your idea to your doorstep, stitch by stitch',
  subtitle: 'A simple, friendly process. Tap a step to see what happens at each stage.',
  cta: { text: 'Have a custom idea in mind?', label: 'Tell us about it', href: '/contact' },
};

const STEPS = [
  {
    icon: ShoppingBag,
    label: 'Choose',
    title: 'Choose your piece',
    time: 'Takes a few minutes',
    text: 'Browse amigurumi, bags, home decor and wearables, then pick the one that feels like you. Not sure? Message us and we will help you choose.',
    points: ['Ready-to-order designs', 'Gift ideas for every budget', 'Quick help over WhatsApp'],
  },
  {
    icon: Palette,
    label: 'Customise',
    title: 'Pick colours and size',
    time: 'Same day reply',
    text: 'Tell us your favourite shades, the size you need and anything personal, like a name or a theme. We confirm every detail before we start.',
    points: ['Your colours, your size', 'Names and small add-ons', 'Clear price before we begin'],
  },
  {
    icon: Scissors,
    label: 'Crochet',
    title: 'Crocheted by hand',
    time: '3 to 7 days',
    text: 'We choose soft, skin-friendly yarn and crochet your piece in a small batch, never rushing a stitch. Toys are stuffed by hand for a cuddly finish.',
    points: ['Soft, gentle yarn', 'One piece at a time', 'Safe for babies and adults'],
  },
  {
    icon: BadgeCheck,
    label: 'Check',
    title: 'Checked and finished',
    time: '1 day',
    text: 'Every seam, eye and edge is checked by hand. Loose threads are tucked in and the shape is gently set, so it arrives looking just right.',
    points: ['Seam and stitch check', 'Loose ends tucked in', 'Photo sent on request'],
  },
  {
    icon: Gift,
    label: 'Deliver',
    title: 'Packed and on its way',
    time: '2 to 5 days',
    text: 'Your order is wrapped with care in gift-ready packaging and shipped across India. You get tracking details as soon as it leaves us.',
    points: ['Gift-ready packing', 'Tracked delivery', 'Free delivery above the offer value'],
  },
];

/* Crochet line-art background (colours from CSS variables only) */
function Decor() {
  const line = {
    fill: 'none',
    strokeWidth: 3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <div className={styles.decor} aria-hidden="true">
      <svg className={styles.decorYarn} viewBox="0 0 150 130" focusable="false">
        <g {...line} stroke="var(--primary)">
          <circle cx="60" cy="60" r="48" />
          <path d="M15 46 Q60 80 105 40" />
          <path d="M13 66 Q60 98 107 62" />
          <path d="M34 20 Q74 52 90 100" />
          <path d="M44 13 Q18 60 54 107" />
          <path d="M96 94 C112 108 122 98 134 110" stroke="var(--secondary)" />
        </g>
      </svg>

      <svg className={styles.decorGranny} viewBox="0 0 130 130" focusable="false">
        <g {...line} stroke="var(--primary)" strokeWidth="2.6">
          <rect x="6" y="6" width="118" height="118" rx="22" strokeDasharray="3 8" />
          <rect x="24" y="24" width="82" height="82" rx="14" stroke="var(--secondary)" strokeDasharray="2 7" />
          <rect x="42" y="42" width="46" height="46" rx="10" />
          <circle cx="65" cy="65" r="9" />
        </g>
      </svg>

      <svg className={styles.decorLoops} viewBox="0 0 130 130" focusable="false">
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

/* Little chain-stitch squiggle under the title */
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

export default function HowWeWork() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const last = STEPS.length - 1;
  const step = STEPS[active];
  const Icon = step.icon;
  const progress = (active / last) * 100;
  const number = String(active + 1).padStart(2, '0');

  const goTo = (index: number, focus = false) => {
    const next = Math.min(Math.max(index, 0), last);
    setActive(next);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        goTo(active === last ? 0 : active + 1, true);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        goTo(active === 0 ? last : active - 1, true);
        break;
      case 'Home':
        event.preventDefault();
        goTo(0, true);
        break;
      case 'End':
        event.preventDefault();
        goTo(last, true);
        break;
      default:
    }
  };

  return (
    <section className={styles.section} aria-labelledby="how-title">
      <Decor />

      <div className={styles.container}>
        {/* ---------- Heading ---------- */}
        <header className={styles.header}>
          <span className={styles.eyebrow}>{CONTENT.eyebrow}</span>
          <h2 id="how-title" className={styles.title}>
            {CONTENT.title}
          </h2>
          <ChainDivider />
          <p className={styles.subtitle}>{CONTENT.subtitle}</p>
        </header>

        {/* ---------- Stepper ---------- */}
        <div
          className={styles.stepper}
          style={{ '--progress': `${progress}%` } as CSSProperties}
          role="tablist"
          aria-label="How we work, step by step"
          onKeyDown={onKeyDown}
        >
          <div className={styles.track} aria-hidden="true">
            <span className={styles.trackFill} />
          </div>

          {STEPS.map((item, index) => {
            const StepIcon = item.icon;
            const state = index < active ? 'done' : index === active ? 'current' : 'upcoming';
            return (
              <div key={item.title} className={styles.stepItem}>
                <button
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`how-tab-${index}`}
                  aria-selected={index === active}
                  aria-controls="how-panel"
                  tabIndex={index === active ? 0 : -1}
                  data-state={state}
                  className={styles.node}
                  onClick={() => goTo(index)}
                >
                  <StepIcon size={22} aria-hidden="true" />
                  <span className={styles.nodeNumber} aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className={styles.srOnly}>Step {index + 1}: </span>
                  <span className={styles.nodeLabel} data-state={state}>
                    {item.label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* ---------- Detail panel ---------- */}
        <div className={styles.panel} role="tabpanel" id="how-panel" aria-labelledby={`how-tab-${active}`}>
          <div key={active} className={styles.panelInner}>
            <div className={styles.visual}>
              <span className={styles.bigNumber} aria-hidden="true">
                {number}
              </span>
              <span className={styles.bigIcon}>
                <Icon size={44} aria-hidden="true" />
              </span>
              <span className={styles.visualNote}>
                Step {active + 1} of {STEPS.length}
              </span>
            </div>

            <div className={styles.content}>
              <span className={styles.time}>
                <Clock size={14} aria-hidden="true" />
                {step.time}
              </span>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepText}>{step.text}</p>

              <ul className={styles.points}>
                {step.points.map((point) => (
                  <li key={point} className={styles.point}>
                    <span className={styles.check}>
                      <Check size={14} aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.dots} aria-hidden="true">
              {STEPS.map((item, index) => (
                <span key={item.title} className={styles.dot} data-active={index === active} />
              ))}
            </div>

            <div className={styles.buttons}>
              <button
                type="button"
                className={styles.prev}
                onClick={() => goTo(active - 1)}
                disabled={active === 0}
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                className={styles.next}
                onClick={() => goTo(active + 1)}
                disabled={active === last}
              >
                <span>Next step</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* ---------- Custom order strip ---------- */}
        <div className={styles.strip}>
          <p className={styles.stripText}>{CONTENT.cta.text}</p>
          <Link href={CONTENT.cta.href} className={styles.stripLink}>
            <span>{CONTENT.cta.label}</span>
            <ArrowRight size={18} className={styles.stripArrow} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}