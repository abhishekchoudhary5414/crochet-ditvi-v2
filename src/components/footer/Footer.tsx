'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  Clock,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  PhoneCall,
  Send,
  Camera,
  Play,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import siteConfig from '@/data/site-config.json';
import styles from './Footer.module.css';

/* ---------- Content ---------- */
type Social = {
  name: string;
  handle: string;
  href: string;
  Icon: LucideIcon;
};

type FooterLink = { label: string; href: string; external?: boolean }
type LinkGroup = { id: string; title: string; links: FooterLink[] }

const SOCIALS: Social[] = [
  { name: 'Instagram', handle: '@ditvicrochet', href: 'https://www.instagram.com/ditvicrochet', Icon: Camera },
  { name: 'Pinterest', handle: '@ditvicrochet', href: 'https://www.pinterest.com/ditvicrochet', Icon: Send },
  { name: 'YouTube', handle: '@ditvicrochet', href: 'https://www.youtube.com/@ditvicrochet', Icon: Play },
  { name: 'WhatsApp Channel', handle: 'Join channel', href: 'https://whatsapp.com/channel/0029Vb8yxiYLNSZz50O43w0w', Icon: MessageCircle },
];

const WHATSAPP_CHANNEL = 'https://whatsapp.com/channel/0029Vb8yxiYLNSZz50O43w0w';

const LINK_GROUPS: LinkGroup[] = [
  {
    id: 'shop',
    title: 'Shop',
    links: [
      { label: 'All crochet items', href: '/shop' },
      { label: 'Key Chains', href: '/shop?category=handmade-crochet-keychains-768&page=1' },
      { label: 'Floral', href: '/shop?category=handmade-crochet-floral-706&page=1' },
      { label: 'Hair Accessories', href: '/shop?category=handmade-hair-accessories-458&page=1' },
      { label: 'Book Marks', href: '/shop?category=handmade-crochet-bookmarks-112&page=1' },
      { label: 'Hanging Items', href: '/shop?category=handmade-crochet-hanging-accessories-524&page=1' },
      { label: 'Custom orders', href: '/contact' },
    ],
  },
  {
    id: 'learn',
    title: 'Learn & Explore',
    links: [
      { label: 'About Ditvi Crochet', href: '/about' },
      { label: 'Blog & tutorials', href: '/blog' },
      { label: 'Partners', href: '/partners' },
      { label: 'Track your order', href: '/track-order' },
      { label: 'My account', href: '/account' },
    ],
  },
  {
    id: 'help',
    title: 'Help & Policies',
    links: [
      { label: 'Privacy policy', href: '/privacy-policy' },
      { label: 'Terms & conditions', href: '/terms-and-conditions' },
      { label: 'Sitemap', href: '/sitemap.xml', external: true },
    ],
  },
];

export default function Footer(): React.JSX.Element {
  const fullAddress = siteConfig.contact.address.fullAddress;
  const phoneNumber = siteConfig.contact.phone;
  const rawPhone = siteConfig.contact.rawPhone;
  const hours = siteConfig.contact.hours;

  const [openId, setOpenId] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        {/* WhatsApp channel call-to-action */}
        <section className={styles.channelCard} aria-labelledby="channel-title">
          <div className={styles.channelIcon}>
            <MessageCircle size={22} aria-hidden="true" />
          </div>
          <div className={styles.channelText}>
            <h3 id="channel-title" className={styles.channelTitle}>
              New patterns and fresh stitches, first on WhatsApp
            </h3>
            <p className={styles.channelDesc}>
              Join our channel for new product drops, offers and crochet tips. No group chatter, just updates.
            </p>
          </div>
          <a
            href={WHATSAPP_CHANNEL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.channelBtn}
          >
            Join the channel
          </a>
        </section>

        <div className={styles.grid}>
          {/* Brand column */}
          <div className={styles.brandCol}>
            <Link href="/" className={styles.logo} aria-label={`${siteConfig.brand.name} home`}>
              <span className={styles.logoImageWrap}>
                <Image
                  src={siteConfig.brand.logo}
                  alt=""
                  width={44}
                  height={44}
                  className={styles.logoImg}
                />
              </span>
              <span className={styles.logoTextCol}>
                <span className={styles.logoMain}>{siteConfig.brand.name}</span>
                {siteConfig.brand.subName && (
                  <span className={styles.logoSub}>{siteConfig.brand.subName}</span>
                )}
              </span>
            </Link>

            <p className={styles.brandDesc}>{siteConfig.brand.description}</p>

            {/* Social tiles */}
            <ul className={styles.socialGrid} aria-label="Follow Ditvi Crochet">
              {SOCIALS.map(({ name, handle, href, Icon }) => (
                <li key={name}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialTile}
                    aria-label={`${name}: ${handle}`}
                  >
                    <span className={styles.socialIcon}>
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className={styles.socialMeta}>
                      <span className={styles.socialName}>{name}</span>
                      <span className={styles.socialHandle}>{handle}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Link columns (accordion on mobile) */}
          {LINK_GROUPS.map((group) => {
            const open = openId === group.id;
            return (
              <nav key={group.id} className={styles.linkGroup} aria-label={group.title}>
                <button
                  type="button"
                  className={styles.groupToggle}
                  aria-expanded={open}
                  aria-controls={`footer-${group.id}`}
                  onClick={() => setOpenId(open ? null : group.id)}
                >
                  <span className={styles.heading}>{group.title}</span>
                  <ChevronDown size={18} className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} />
                </button>
                <div
                  id={`footer-${group.id}`}
                  className={`${styles.groupBody} ${open ? styles.groupBodyOpen : ''}`}
                >
                  <ul className={styles.linkList}>
                    {group.links.map((l) => (
                      <li key={l.href}>
                        {l.external ? (
                          <a href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>
                        ) : (
                          <Link href={l.href}>{l.label}</Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>
            );
          })}
        </div>

        {/* Contact strip */}
        <div className={styles.contactStrip}>
          <div className={styles.contactItem}>
            <MapPin size={18} className={styles.contactIcon} />
            <div>
              <span className={styles.contactLabel}>Studio</span>
              <span className={styles.contactVal}>{fullAddress}</span>
            </div>
          </div>
          <div className={styles.contactItem}>
            <PhoneCall size={18} className={styles.contactIcon} />
            <div>
              <span className={styles.contactLabel}>Call or WhatsApp</span>
              <a href={`tel:${phoneNumber.replace(/\s/g, '')}`} className={styles.contactLink}>
                {phoneNumber}
              </a>
              <a
                href={`https://wa.me/${rawPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.chatLink}
              >
                Chat now
              </a>
            </div>
          </div>
          <div className={styles.contactItem}>
            <Clock size={18} className={styles.contactIcon} />
            <div>
              <span className={styles.contactLabel}>Support</span>
              <span className={styles.hoursPill}>
                <span className={styles.dot} aria-hidden="true" />
                {hours}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className={styles.bottomBar}>
          <p>
            © {new Date().getFullYear()} {siteConfig.brand.name}. Handmade with <Heart size={12} className={styles.heart} aria-label="love" /> in Indore, Madhya Pradesh.
          </p>
          <div className={styles.badges}>
            <span className={styles.badgeItem}>
              <Lock size={12} /> Secure payments by Razorpay
            </span>
            <span className={styles.badgeItem}>
              Powered by{' '}
              <a href="https://crochet.ditvi.org" target="_blank" rel="noopener noreferrer" className={styles.contactLink}>
                crochet.ditvi.org
              </a>
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={scrollTop}
        className={`${styles.topBtn} ${showTop ? styles.topBtnShow : ''}`}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
      >
        <ArrowUp size={20} />
      </button>
    </footer>
  );
}