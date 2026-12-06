'use client';

import React from 'react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import siteConfig from '@/data/site-config.json';
import styles from './WhatsAppFloat.module.css';
import { trackConversion } from '@/lib/analytics-tracker';

interface WhatsAppFloatProps {
  phoneNumber?: string;
  prefilledMessage?: string;
}

export default function WhatsAppFloat({
  phoneNumber = siteConfig.contact.whatsappNumber,
  prefilledMessage = 'Hi Ditvi Crochet! I would like help choosing a handmade crochet product.',
}: WhatsAppFloatProps) {
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(prefilledMessage)}`;

  function handleClick() {
    try {
      const payload = {
        source: 'floating_button',
        pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        referrer: typeof document !== 'undefined' ? document.referrer : '',
      };

      trackConversion('whatsapp_floating_button_click', payload);

      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        navigator.sendBeacon('/api/whatsapp/track', blob);
      } else {
        fetch('/api/whatsapp/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Non-blocking
    }
  }

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.floatBtn}
      onClick={handleClick}
      aria-label={`Chat with ${siteConfig.brand.name} Ditvi Crochet on WhatsApp`}
    >
      <div className={styles.iconCircle}>
        <WhatsAppIcon sx={{ fontSize: 30 }} />
      </div>
    </a>
  );
}
