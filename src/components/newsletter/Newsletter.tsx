'use client';

import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Bell, Check, Copy, Gift, Heart, MessageCircle, Sparkles } from 'lucide-react';
import { trackConversion } from '@/lib/analytics-tracker';
import styles from './Newsletter.module.css';

/* ---------------------------------------------------------------------------
   EDIT THE TEXT AND LINK HERE
   --------------------------------------------------------------------------- */
const CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb8yxiYLNSZz50O43w0w';

const CONTENT = {
  eyebrow: 'Join our WhatsApp channel',
  title: 'Get new crochet drops and offers first',
  desc: 'Follow the Ditvi Crochet channel for fresh arrivals, festive offers and little peeks behind the stitches. One tap and the updates come to your WhatsApp.',
  cta: 'Follow on WhatsApp',
  note: 'Free to follow. Your phone number stays private, and you can mute or leave anytime.',
};

const PERKS = [
  { icon: Sparkles, title: 'New arrivals first', note: 'See fresh pieces before anyone else.' },
  { icon: Gift, title: 'Offers and delivery deals', note: 'Festive offers straight to your phone.' },
  { icon: Heart, title: 'Behind the stitches', note: 'How each piece is made by hand.' },
];

/* Sample posts, just to show what the channel feels like */
const PREVIEW = [
  { text: 'New crochet arrivals are live. Soft, cosy and made by hand.', time: '10:30 am' },
  { text: 'Behind the stitches: a peek at how our amigurumi take shape.', time: '12:05 pm' },
  { text: 'Offer alert: free delivery across India on eligible orders.', time: '6:40 pm' },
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
        <g {...line} stroke="var(--secondary-light)">
          <circle cx="60" cy="60" r="48" />
          <path d="M15 46 Q60 80 105 40" />
          <path d="M13 66 Q60 98 107 62" />
          <path d="M34 20 Q74 52 90 100" />
          <path d="M44 13 Q18 60 54 107" />
          <path d="M96 94 C112 108 122 98 134 110" stroke="var(--secondary)" />
        </g>
      </svg>

      <svg className={styles.decorGranny} viewBox="0 0 130 130" focusable="false">
        <g {...line} stroke="var(--secondary-light)" strokeWidth="2.6">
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
          <circle cx="63" cy="58" r="6" stroke="var(--secondary-light)" />
        </g>
      </svg>
    </div>
  );
}

export default function Newsletter() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(CHANNEL_URL);
      void trackConversion('whatsapp_channel_link_copied', { channelUrl: CHANNEL_URL });
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard can be blocked, the follow button still works */
    }
  }

  return (
    <section className={styles.section} aria-labelledby="channel-title">
      <div className={styles.container}>
        <div className={styles.card}>
          <Decor />

          {/* ---------- Text side ---------- */}
          <div className={styles.text}>
            <span className={styles.eyebrow}>
              <Bell size={14} aria-hidden="true" />
              {CONTENT.eyebrow}
            </span>

            <h2 id="channel-title" className={styles.title}>
              {CONTENT.title}
            </h2>

            <p className={styles.desc}>{CONTENT.desc}</p>

            <ul className={styles.perks}>
              {PERKS.map(({ icon: Icon, title, note }) => (
                <li key={title} className={styles.perk}>
                  <span className={styles.perkIcon}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <span>{note}</span>
                  </div>
                </li>
              ))}
            </ul>

            <div className={styles.actions}>
              <a
                href={CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.follow}
              >
                <span className={styles.followIcon}>
                  <MessageCircle size={18} aria-hidden="true" />
                </span>
                <span>{CONTENT.cta}</span>
              </a>

              <button type="button" className={styles.copy} onClick={copyLink}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                <span>{copied ? 'Link copied' : 'Copy link'}</span>
              </button>
              <span className={styles.srOnly} role="status" aria-live="polite">
                {copied ? 'Channel link copied to clipboard' : ''}
              </span>
            </div>

            <p className={styles.note}>{CONTENT.note}</p>
          </div>

          {/* ---------- Channel preview ---------- */}
          <div className={styles.preview} aria-hidden="true">
            <div className={styles.phone}>
              <div className={styles.phoneHead}>
                <span className={styles.avatar}>
                  <Heart size={20} />
                </span>
                <div className={styles.channelName}>
                  <strong>
                    Ditvi Crochet
                    <BadgeCheck size={16} />
                  </strong>
                  <span>Channel</span>
                </div>
              </div>

              <div className={styles.messages}>
                {PREVIEW.map((message) => (
                  <div key={message.text} className={styles.bubble}>
                    <p>{message.text}</p>
                    <span>{message.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}