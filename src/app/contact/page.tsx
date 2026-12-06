import React from 'react';
import { Metadata } from 'next';
import { Sparkles, MessageCircle, PhoneCall, Mail } from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import ContactSection from '@/components/contact/ContactSection';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import siteConfig from '@/data/site-config.json';
import styles from './ContactPage.module.css';

export const metadata: Metadata = {
  title: 'Contact Us | Ditvi Crochet',
  description:
    'Get in touch with Ditvi Crochet for all things handmade. Inquire about custom crochet orders, explore our range of products including keychains, flowers, bookmarks, and hair accessories. We are here to answer your questions and assist with delivery support.',
};

export default function ContactPage() {
  return (
    <div className={styles.pageWrap}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>   
    
        <ContactSection />
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
