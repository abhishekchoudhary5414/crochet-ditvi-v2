import React from 'react';
import type { Metadata } from 'next';
import { Camera } from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { INSTAGRAM_URL } from '@/components/instagram/InstagramPosts';
import InstagramPostGrid from '@/components/instagram/InstagramPostGrid';
import styles from './InstagramPage.module.css';

export const metadata: Metadata = {
  title: 'Instagram Posts & Reels | Ditvi Crochet',
  description:
    'Explore handmade crochet keychains, flowers, bookmarks, hair accessories and bows through Ditvi Crochet Instagram posts, reels and studio updates.',
  alternates: { canonical: 'https://crochet.ditvi.org/instagram' },
  openGraph: {
    title: 'Instagram Crochet Posts & Reels | Ditvi Crochet',
    description:
      'Explore handmade crochet keychains, flowers and gifts through Ditvi Crochet Instagram posts and studio reels.',
    url: 'https://crochet.ditvi.org/instagram',
    siteName: 'Ditvi Crochet',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://crochet.ditvi.org/og-image.webp',
        width: 1200,
        height: 630,
        alt: 'Ditvi Crochet Instagram handmade creations',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Instagram Crochet Posts & Reels | Ditvi Crochet',
    description:
      'Explore handmade crochet keychains, flowers and gifts through Ditvi Crochet Instagram posts and studio reels.',
    images: ['https://crochet.ditvi.org/og-image.webp'],
  },
};

export default function InstagramPage() {
  return (
    <div className={styles.pageWrapper}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.breadcrumbWrap}>
            <BreadcrumbNav
              items={[{ label: 'Instagram Posts' }]}
              showBackButton={true}
              backLabel="Back"
            />
          </div>

          <header className={styles.header}>
            <span className={styles.badge}>
              <Camera size={16} aria-hidden="true" />
              Ditvi Crochet Instagram
            </span>
            <h1 className={styles.title}>Fresh from Instagram</h1>
            <p className={styles.subtitle}>
              Discover new crochet creations, yarn stories, and moments from our handmade studio.
            </p>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.followBtn}
            >
              <Camera size={18} aria-hidden="true" />
              Follow @ditvicrochet
            </a>
          </header>

          <InstagramPostGrid />
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
