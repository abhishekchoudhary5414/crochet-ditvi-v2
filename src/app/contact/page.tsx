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
    'Connect with our Vedic guidance team for personalized crystal bracelet consultations, Gotra energization requests, order tracking, and wholesale inquiries.',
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
