'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Send, CheckCircle, AlertCircle, Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react';
import siteConfig from '@/data/site-config.json';
import styles from './ContactSection.module.css';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { trackConversion } from '@/lib/analytics-tracker';

const DEFAULT_SUBJECT = 'Custom Crochet Order';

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

export default function ContactSection() {
  const pathname = usePathname();
  const showBreadcrumb = pathname === '/contact';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: DEFAULT_SUBJECT,
    message: '',
  });

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        void trackConversion('contact_form_submitted', { subject: formData.subject });
        setStatus('success');
        setFormData({ name: '', email: '', phone: '', subject: DEFAULT_SUBJECT, message: '' });
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }

  return (
    <section id="contact" className={styles.section} aria-labelledby="contact-heading">
      {/* Background crochet decoration */}
      <div className={styles.decorLayer} aria-hidden="true">
        <span className={`${styles.decor} ${styles.ball}`}><YarnBallSvg /></span>
        <span className={`${styles.decor} ${styles.hook}`}><CrochetHookSvg /></span>
        <span className={`${styles.decor} ${styles.granny}`}><GrannySquareSvg /></span>
        <span className={`${styles.decor} ${styles.flower}`}><FlowerSvg /></span>
      </div>

      <div className={styles.container}>
        {showBreadcrumb && (
          <BreadcrumbNav
            items={[
              { label: 'Home', href: '/' },
              { label: 'Contact Us', href: '/contact' },
            ]}
          />
        )}

        {/* Header */}
        <div className={styles.header}>
          <h2 id="contact-heading" className={styles.title}>
            Let&apos;s make something just for you
          </h2>
          <ChainStitch />
          <p className={styles.desc}>
            Have a question about a piece, a custom colour or your order? Send us a message
            and we will get back to you.
          </p>
        </div>

        <div className={styles.layout}>
          {/* Info tiles: two per row on every screen size */}
          <div className={styles.infoCol}>
            <div className={styles.tiles}>
              <a href={`mailto:${siteConfig.contact.email}`} className={styles.tile}>
                <span className={styles.iconWrap}>
                  <Mail size={20} aria-hidden="true" />
                </span>
                <strong>Email us</strong>
                <p>{siteConfig.contact.email}</p>
              </a>

              <a href={`tel:${siteConfig.contact.rawPhone}`} className={styles.tile}>
                <span className={styles.iconWrap}>
                  <Phone size={20} aria-hidden="true" />
                </span>
                <strong>Call or WhatsApp</strong>
                <p>{siteConfig.contact.phone}</p>
              </a>

              <div className={styles.tile}>
                <span className={styles.iconWrap}>
                  <Clock size={20} aria-hidden="true" />
                </span>
                <strong>Opening hours</strong>
                <p>{siteConfig.contact.hours}</p>
              </div>

              <div className={styles.tile}>
                <span className={styles.iconWrap}>
                  <MapPin size={20} aria-hidden="true" />
                </span>
                <strong>Our studio</strong>
                <p>{siteConfig.contact.address.fullAddress}</p>
              </div>
            </div>

            <a
              href={siteConfig.socials.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsappCta}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          {/* Form */}
          <div className={styles.formCol}>
            <div className={styles.formHeader}>
              <h3 className={styles.formHeading}>Send us a message</h3>
              <p className={styles.formSubheading}>We reply within 24 hours.</p>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {status === 'success' && (
                <div className={styles.alertSuccess} role="status">
                  <CheckCircle size={18} aria-hidden="true" />
                  <span>Thank you! Your message has been received. We will reply within 24 hours.</span>
                </div>
              )}
              {status === 'error' && (
                <div className={styles.alertError} role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>Failed to send message. Please reach us directly on WhatsApp.</span>
                </div>
              )}

              <div className={styles.formRow}>
                <div className={styles.field}>
                  <label htmlFor="contact-name">Full name *</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    placeholder="e.g. Ananya Roy"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-email">Email address *</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    placeholder="ananya@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.field}>
                  <label htmlFor="contact-phone">WhatsApp / Mobile (+91)</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-subject">Subject</label>
                  <select
                    id="contact-subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  >
                    <option value="Custom Crochet Order">Custom Crochet Order</option>
                    <option value="Product Question">Product Question</option>
                    <option value="Order Tracking & Shipping">Order Tracking &amp; Shipping</option>
                    <option value="Wholesale & Bulk Inquiries">Wholesale &amp; Bulk Inquiries</option>
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="contact-message">Your message *</label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  placeholder="Tell us what you have in mind: colour, size, occasion..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                />
              </div>

              <button type="submit" disabled={status === 'loading'} className={styles.submitBtn}>
                <span>{status === 'loading' ? 'Sending...' : 'Send message'}</span>
                <Send size={16} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}