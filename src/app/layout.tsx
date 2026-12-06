import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import Script from 'next/script';
import StoreSync from '@/components/common/StoreSync';
import AnalyticsTracker from '@/components/common/AnalyticsTracker';
import {
  SITE_NAME,
  SITE_URL,
  DEFAULT_OG_IMAGE,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
  jsonLdString,
} from '@/lib/seo-helpers';
import './globals.css';

const SITE_TITLE = 'Handmade Crochet Keychains, Flowers & Gifts | Ditvi Crochet';

const SITE_DESCRIPTION = 'Shop handmade crochet keychains, flowers, bookmarks, hair accessories, bows and hanging items, handcrafted in India and delivered nationwide.';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff', // change to your brand colour
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'handmade crochet keychains',
    'crochet flowers India',
    'crochet bookmarks',
    'crochet hair accessories',
    'crochet bows',
    'crochet hanging items',
    'crochet floral gifts',
    'buy crochet online India',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'Handmade crochet products by Ditvi Crochet',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(generateOrganizationJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(generateWebSiteJsonLd()) }}
        />
      </head>
      <body>
        <StoreSync />
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        {children}
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}