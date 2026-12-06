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
  title: 'Handmade Crochet Keychains, Flowers & Gifts | Ditvi Crochet',
  description:
    'Shop handmade crochet keychains, flowers, florals, bookmarks, hair accessories, bows and hanging items crafted in India with soft yarn. Browse ready-made pieces and personalised gifts.',
  keywords: [
    'handmade crochet keychains',
    'crochet flowers India',
    'crochet bookmarks',
    'crochet hair accessories',
    'crochet bows',
    'crochet hanging items',
    'handmade crochet gifts',
    'Ditvi Crochet',
  ],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: 'Handmade Crochet Keychains, Flowers & Gifts | Ditvi Crochet',
    description:
      'Explore handmade crochet keychains, flowers, florals, bookmarks, hair accessories, bows and hanging items crafted in small batches in India.',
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
        alt: 'Ditvi Crochet handmade gifts with a Shop Now call to action',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Handmade Crochet Keychains, Flowers & Gifts | Ditvi Crochet',
    description:
      'Discover handmade crochet keychains, flowers, bookmarks, hair accessories, bows and hanging items made in India and ready to ship.',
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
  let youtubePosts: any[] = [];
  let pinterestPosts: any[] = [];

  const productSelect = {
    id: true,
    slug: true,
    name: true,
    price: true,
    compare_at_price: true,
    primary_image_url: true,
    product_media: { orderBy: { position: 'asc' as const }, take: 1, select: { url: true } },
    rating: true,
    review_count: true,
    material: true,
    status: true,
    stock_quantity: true,
    piece_count: true,
  };

  try {
    const [cats, bests, news, blogPosts, pinterestRows] = await Promise.all([
      prisma.categories.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          image_url: true,
          image_file_id: true,
          description: true,
          products: {
            where: { status: 'ACTIVE', stock_quantity: { gt: 0 } },
            select: {
              id: true,
              name: true,
              slug: true,
              short_description: true,
              price: true,
              primary_image_url: true,
              product_media: { orderBy: { position: 'asc' as const }, take: 1, select: { url: true } },
              created_at: true,
            },
            orderBy: { created_at: 'desc' },
            take: 1,
          },
        },
        take: 8,
      }).catch(() => []),
      prisma.products.findMany({
        where: {
          status: 'ACTIVE',
          stock_quantity: { gt: 0 },
          OR: [{ is_best_seller: true }, { is_featured: true }],
        },
        select: productSelect,
        orderBy: [{ is_best_seller: 'desc' }, { created_at: 'desc' }],
        take: 4,
      }).catch(() => []),
      prisma.products.findMany({
        where: { status: 'ACTIVE', stock_quantity: { gt: 0 } },
        select: productSelect,
        orderBy: { created_at: 'desc' },
        take: 4,
      }).catch(() => []),
      prisma.blogs.findMany({
        where: { status: 'ACTIVE', OR: [{ published_at: { not: null } }] },
        select: { id: true, title: true, slug: true, excerpt: true, featured_image_url: true, created_at: true },
        take: 2,
      }).catch(() => []),
      prisma.pinterest_posts.findMany({
        where: { is_published: true },
        orderBy: { position: 'asc' },
        take: 4,
      }).catch(() => []),
    ]);
    categories = cats.map((cat: any) => ({
      id: String(cat.id),
      name: String(cat.name),
      slug: String(cat.slug),
      imageUrl: cat.image_url ?? null,
      driveFileId: cat.image_file_id ?? null,
      description: cat.description ?? null,
    }));
    const normalizeProduct = (product: any) => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: Number(product.price ?? 0),
      compareAtPrice: product.compare_at_price == null ? null : Number(product.compare_at_price),
      primaryImage:
        product.primary_image_url ||
        product.product_media?.[0]?.url ||
        product.media?.[0]?.url ||
        '/images/ditvi-crochet-logo.png',
      primaryImageUrl: product.primary_image_url ?? null,
      media: (product.product_media || product.media || []).map((item: any) => ({ url: item.url ?? null })),
      rating: Number(product.rating ?? 0),
      reviewCount: Number(product.review_count ?? 0),
      primaryCrystal: product.material || null,
      pieceCount: Number(product.piece_count ?? 1),
      rulingPlanet: null,
      inStock: Number(product.stock_quantity ?? 0) > 0,
      stockQuantity: Number(product.stock_quantity ?? 0),
      isBestSeller: Boolean(product.is_best_seller),
    });

    heroProducts = cats.slice(0, 6).map((cat: any) => {
      const rawProduct = Array.isArray(cat.products) && cat.products.length > 0
        ? cat.products[0]
        : null;

      const product = rawProduct
        ? {
            id: String(rawProduct.id),
            name: String(rawProduct.name),
            slug: String(rawProduct.slug),
            shortDescription: String(rawProduct.short_description ?? ''),
            price: Number(rawProduct.price ?? 0),
            primaryImage:
              rawProduct.primary_image_url ||
              rawProduct.product_media?.[0]?.url ||
              null,
            primaryImageUrl:
              rawProduct.primary_image_url ||
              rawProduct.product_media?.[0]?.url ||
              null,
            media: Array.isArray(rawProduct.product_media)
              ? rawProduct.product_media.map((item: any) => ({ url: String(item.url ?? '') }))
              : [],
          }
        : null;

      return {
        category: {
          id: String(cat.id),
          name: String(cat.name),
          slug: String(cat.slug),
          description: cat.description == null ? null : String(cat.description),
          imageUrl: cat.image_url ?? null,
          driveFileId: cat.image_file_id ?? null,
        },
        product,
      };
    });

    bestSellers = (bests.length > 0 ? bests : news).map(normalizeProduct);
    newArrivals = news.map(normalizeProduct);
    blogs = blogPosts;
    pinterestPosts = pinterestRows.map((pin: any) => {
      const match = String(pin.post_url || '').match(/\/pin\/([0-9]+)/);
      const pinId = match?.[1] || '';
      return {
        id: String(pin.id),
        title: String(pin.title),
        pinUrl: String(pin.post_url),
        pinId,
        imageUrl: pinId ? `https://i.pinimg.com/474x/${pinId}.jpg` : '',
      };
    });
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
        <PinterestGallery initialPins={pinterestPosts} />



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
