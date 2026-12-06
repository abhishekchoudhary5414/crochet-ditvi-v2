import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import ProductDetailClient from './ProductDetailClient';
import {
  buildProductMetadata,
  generateProductJsonLd,
  generateBreadcrumbJsonLd,
  SITE_URL,
} from '@/lib/seo-helpers';

export const dynamic = 'force-dynamic';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  return buildProductMetadata(product as any);
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      media: { orderBy: { position: 'asc' } },
      reviews: true,
    },
  });

  if (!product) notFound();

  const stockQuantity = Number(product.stockQuantity ?? 0);
  const enrichedProduct: any = {
    ...product,
    stockQuantity,
    inStock: stockQuantity > 0 && product.status !== 'ARCHIVED',
    price: Number(product.price ?? 0),
    compareAtPrice: product.compareAtPrice == null ? null : Number(product.compareAtPrice),
    rating: Number(product.rating ?? 0),
    reviewCount: Number(product.reviewCount ?? 0),
    primaryImage: product.primaryImageUrl || product.media?.[0]?.url || null,
    productSummary:
      (product.structuredContent as any)?.productSummary ||
      product.description ||
      product.shortDescription ||
      '',
  };

  let freeShippingThreshold = 999;
  try {
    const shipping = await prisma.store_settings.findUnique({
      where: { setting_key: 'shipping_config' },
    });
    const value = shipping?.setting_value;
    if (typeof value === 'number') freeShippingThreshold = value;
    if (value && typeof value === 'object') {
      const threshold = Number((value as any).freeShippingThreshold);
      if (Number.isFinite(threshold) && threshold >= 0) freeShippingThreshold = threshold;
    }
  } catch (err) {
    console.warn('Shipping settings fetch note:', err);
  }

  // Fetch Related Products ("You May Also Like") in the same category
  let relatedProducts: any[] = [];
  try {
    relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        status: 'ACTIVE',
      },
      take: 4,
      orderBy: { isBestSeller: 'desc' },
      select: {
        id: true,
        slug: true,
        name: true,
        price: true,
        compareAtPrice: true,
        primaryImageUrl: true,
        media: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
        rating: true,
        reviewCount: true,
        material: true,
        isBestSeller: true,
      },
    });
  } catch (err) {
    console.warn('Related products fetch error:', err);
  }

  const productJsonLd = generateProductJsonLd(enrichedProduct as any);
  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: 'Home', url: SITE_URL },
    { name: product.category?.name || 'Crochet Creations', url: product.category?.slug ? `${SITE_URL}/shop?category=${product.category.slug}` : `${SITE_URL}/shop` },
    { name: product.name, url: `${SITE_URL}/product/${product.slug}` },
  ]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--background)',
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <AnnouncementBar />
      <Navbar />

      <ProductDetailClient
        product={JSON.parse(JSON.stringify(enrichedProduct))}
        freeShippingThreshold={freeShippingThreshold}
        relatedProducts={JSON.parse(JSON.stringify(relatedProducts))}
      />

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}