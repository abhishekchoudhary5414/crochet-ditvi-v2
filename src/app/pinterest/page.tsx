import React from 'react';
import type { Metadata } from 'next';
import { Bookmark } from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { PINTEREST_POSTS, PINTEREST_URL, PINTEREST_HANDLE } from '@/components/pinterest/PinterestPosts';
import { PinterestPinCard } from '@/components/pinterest/PinterestGallery';
import styles from './PinterestPage.module.css';

export const metadata: Metadata = {
  title: 'Pinterest Boards & Crochet Inspiration | Ditvi Crochet',
  description:
    'Explore all Ditvi Crochet Pinterest pins, handmade crochet patterns, yarn colour palettes, and gift inspiration.',
};

export default function PinterestPage() {
  return (
    <div className={styles.pageWrapper}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.breadcrumbWrap}>
            <BreadcrumbNav
              items={[{ label: 'Pinterest' }]}
              showBackButton={true}
              backLabel="Back"
            />
          </div>

          <header className={styles.header}>
            <span className={styles.badge}>
              <Bookmark size={16} aria-hidden="true" />
              {PINTEREST_HANDLE}
            </span>
            <h1 className={styles.title}>All Pinterest Pins</h1>
            <p className={styles.subtitle}>
              Browse our curated crochet patterns, colour palettes, and handmade gift ideas
              straight from our Pinterest boards.
            </p>
            <a
              href={PINTEREST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.followBtn}
            >
              <Bookmark size={18} aria-hidden="true" />
              Follow {PINTEREST_HANDLE} on Pinterest
            </a>
          </header>

          {PINTEREST_POSTS.length > 0 ? (
            <div className={styles.grid}>
              {PINTEREST_POSTS.map((pin, i) => (
                <PinterestPinCard
                  key={`${pin.url}-${i}`}
                  embedUrl={pin.embedUrl}
                  url={pin.url}
                  title={pin.title}
                  index={i}
                />
              ))}
            </div>
          ) : (
            <p className={styles.empty}>
              No Pinterest pins added yet. Paste your pin URLs in{' '}
              <code>src/components/pinterest/PinterestPosts.ts</code>.
            </p>
          )}
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
