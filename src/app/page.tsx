import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import HeaderStickyGroup from '@/components/layout/HeaderStickyGroup';
import HeroSection from '@/components/hero/HeroSection';
import Categories from '@/components/categories/Categories';
import BestSellersSection from '@/components/home/BestSellersSection';
import AboutBrand from '@/components/about/AboutBrand';
import NewArrivalsSection from '@/components/home/NewArrivalsSection';
import WhyUs from '@/components/why-us/WhyUs';
import Testimonials from '@/components/testimonials/Testimonials';
import YouTubeGallery from '@/components/youtube/YouTubeGallery';
import InstagramGallery from '@/components/instagram/InstagramGallery';
import PinterestGallery from '@/components/pinterest/PinterestGallery';
import BlogSection from '@/components/blog/BlogSection';
import Newsletter from '@/components/newsletter/Newsletter';
import ContactSection from '@/components/contact/ContactSection';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import { generateOrganizationJsonLd, SITE_NAME, SITE_URL } from '@/lib/seo-helpers';
import HowWeWork from '@/components/home/HowWeWork';

export const metadata: Metadata = {
  title: 'REHAS | Vedic Astrology & Crystal Energy Bracelets',
  description:
    'Consecrated natural crystal bracelets tuned to your Kundli & Mulank. Certified gemstones with pan-India delivery.',
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: 'REHAS | Vedic Astrology & Crystal Energy Bracelets',
    description:
      'Consecrated natural crystal bracelets tuned to your Kundli & Mulank. Certified gemstones with pan-India delivery.',
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        secureUrl: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'REHAS | Vedic Astrology & Crystal Energy Bracelets',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'REHAS | Vedic Astrology & Crystal Energy Bracelets',
    description:
      'Consecrated natural crystal bracelets tuned to your Kundli & Mulank. Certified gemstones with pan-India delivery.',
    images: [`${SITE_URL}/og-image.png`],
  },
};

export const revalidate = 30; // Refresh homepage data frequently for newly added/updated products

export default async function HomePage() {
  let categories: any[] = [];
  let bestSellers: any[] = [];
  let newArrivals: any[] = [];
  let blogs: any[] = [];
  let heroProducts: any[] = [];

  const productSelect = {
    id: true,
    slug: true,
    name: true,
    price: true,
    compareAtPrice: true,
    primaryImage: true,
    rating: true,
    reviewCount: true,
    primaryCrystal: true,
    rulingPlanet: true,
    inStock: true,
  };

  try {
    const [cats, bests, news, blogPosts] = await Promise.all([
      prisma.category.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          imageUrl: true,
          driveFileId: true,
          description: true,
          products: {
            where: { inStock: true },
            select: {
              id: true,
              name: true,
              slug: true,
              shortDescription: true,
              price: true,
              rootPrice: true,
              primaryImage: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        take: 8,
      }).catch(() => []),
      prisma.product.findMany({
        where: { inStock: true, isBestSeller: true },
        select: productSelect,
        take: 4,
      }).catch(() => []),
      prisma.product.findMany({
        where: { inStock: true },
        select: productSelect,
        orderBy: { createdAt: 'desc' },
        take: 4,
      }).catch(() => []),
      prisma.blog.findMany({
        where: { published: true },
        select: { id: true, title: true, slug: true, summary: true, imageUrl: true, createdAt: true },
        take: 2,
      }).catch(() => []),
    ]);
    categories = cats;
    heroProducts = cats
      .filter((cat: any) => Array.isArray(cat.products) && cat.products.length > 0)
      .map((cat: any) => ({ category: cat, product: cat.products[0] }))
      .slice(0, 6);
    bestSellers = bests;
    newArrivals = news;
    blogs = blogPosts;
  } catch (err) {
    console.error('Database fetch error on HomePage:', err);
  }

  const orgJsonLd = generateOrganizationJsonLd();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      {/* Fixed Sticky Header Unit (Announcement Marquee + Navbar) */}
      <HeaderStickyGroup />

      {/* Main Content Area Padded Down to Account for Fixed Header */}
      <div style={{ paddingTop: '112px' }}>
        {/* C. Clean, Simple Hero Section */}
        <HeroSection heroProducts={heroProducts} />

        {/* D. Shop by Category (Horizontal on Mobile) */}
        <Categories categories={categories} />


        {/* F. Best Sellers Section */}
        <BestSellersSection
          newArrivals={newArrivals}
          bestSellers={bestSellers}
        />

        {/* G. About Our Brand */}
        <AboutBrand />

        {/* H. New Arrivals */}
        <NewArrivalsSection products={newArrivals} />

        {/* I. Why Choose Us */}
        <WhyUs />

        <HowWeWork />

        {/* K. Customer Testimonials */}
        <Testimonials />

        {/* K2. YouTube Gallery */}
        <YouTubeGallery />

        {/* L. Instagram Gallery */}
        <InstagramGallery />

        {/* L2. Pinterest Gallery */}
        <PinterestGallery />



        {/* M. Blog Section */}
        <BlogSection blogs={blogs} />

        {/* N. Newsletter */}
        <Newsletter />

        {/* O. Contact Section */}
        <ContactSection />

        {/* P. Footer */}
        <Footer />
      </div>

      {/* Q. WhatsApp Floating Button */}
      <WhatsAppFloat />
    </div>
  );
}
