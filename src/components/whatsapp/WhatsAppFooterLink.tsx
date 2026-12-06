'use client';

import React from 'react';

interface WhatsAppFooterLinkProps {
  phone: string;
  className?: string;
  children: React.ReactNode;
}

export default function WhatsAppFooterLink({ phone, className, children }: WhatsAppFooterLinkProps) {
  function handleClick() {
    try {
      fetch('/api/whatsapp/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'footer_link',
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
          referrer: typeof document !== 'undefined' ? document.referrer : '',
        }),
      }).catch(() => {});
    } catch {}
  }

  const cleanPhone = phone.replace(/\D/g, '');
  const url = `https://wa.me/${cleanPhone}?text=Hi%20Ditvi%20Crochet!%20I%20would%20like%20help%20choosing%20a%20handmade%20crochet%20product.`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      style={{ color: '#4ADE80', fontWeight: 700 }}
      className={className}
    >
      {children}
    </a>
  );
}
