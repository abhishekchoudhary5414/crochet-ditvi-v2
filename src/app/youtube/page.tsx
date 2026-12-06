import React from 'react';
import type { Metadata } from 'next';
import { Video } from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { YOUTUBE_CHANNEL_URL } from '@/components/youtube/YouTubePosts';
import YouTubeVideoGrid from '@/components/youtube/YouTubeVideoGrid';
import styles from './YouTubePage.module.css';

export const metadata: Metadata = {
  title: 'YouTube Videos & Tutorials | Ditvi Crochet',
  description:
    'Watch Ditvi Crochet tutorials, handmade crochet gifting ideas, yarn showcases and behind-the-scenes studio stories from our crochet-making process.',
};

export default function YouTubePage() {
  return (
    <div className={styles.pageWrapper}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.breadcrumbWrap}>
            <BreadcrumbNav
              items={[{ label: 'YouTube Videos' }]}
              showBackButton={true}
              backLabel="Back"
            />
          </div>

          <header className={styles.header}>
            <span className={styles.badge}>
              <Video size={16} aria-hidden="true" />
              Ditvi Crochet Studio
            </span>
            <h1 className={styles.title}>All YouTube Videos</h1>
            <p className={styles.subtitle}>
              Explore our complete collection of crochet tutorials, stitch guides, and handmade
              creations straight from our YouTube channel.
            </p>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.subscribeBtn}
            >
              <Video size={18} aria-hidden="true" />
              Subscribe on YouTube
            </a>
          </header>

          <YouTubeVideoGrid />
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

