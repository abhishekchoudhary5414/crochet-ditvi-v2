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
    'Explore Ditvi Crochet Instagram posts, reels, yarn creations, and behind-the-scenes updates.',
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
