import { Metadata } from 'next';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://crochet.ditvi.org').replace(/\/$/, '');
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Ditvi Crochet';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.webp`;

export const SITE_DESCRIPTION =
  'Shop handmade crochet keychains, flowers, bookmarks, hair accessories, bows and hanging items, carefully handcrafted in India with soft yarn and delivered nationwide.';

export const DEFAULT_KEYWORDS = [
  'handmade crochet keychains',
  'crochet flowers India',
  'crochet bookmarks',
  'crochet hair accessories',
  'crochet bows',
  'crochet hanging items',
  'handmade crochet gifts',
  'buy crochet online India',
];

// Trim to a search-friendly length without cutting mid-word
export function clip(text: string | undefined, max: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

function toKeywords(raw: unknown): string[] | undefined {
  const list = Array.isArray(raw)
    ? raw.map((k) => String(k).trim())
    : typeof raw === 'string'
      ? raw.split(',').map((k) => k.trim())
      : [];
  const out = list.filter(Boolean);
  return out.length ? out : undefined;
}

/** Site-wide defaults: use in app/layout.tsx -> export const metadata = buildSiteMetadata(); */
export function buildSiteMetadata(): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${SITE_NAME} | Handmade Crochet Bags, Flowers, Toys & Gifts in India`,
      template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    keywords: DEFAULT_KEYWORDS,
    alternates: { canonical: SITE_URL },
    openGraph: {
      title: `${SITE_NAME} | Handmade Crochet in India`,
      description: SITE_DESCRIPTION,
      url: SITE_URL,
      siteName: SITE_NAME,
      locale: 'en_IN',
      type: 'website',
      images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${SITE_NAME} | Handmade Crochet in India`,
      description: SITE_DESCRIPTION,
      images: [DEFAULT_OG_IMAGE],
    },
    robots: { index: true, follow: true },
  };
}

export function buildProductMetadata(product: any): Metadata {
  if (!product) {
    return {
      title: `Product Not Found | ${SITE_NAME}`,
      description: 'The requested crochet product could not be found.',
      robots: { index: false, follow: false },
    };
  }

  const productUrl = product.canonicalUrl || `${SITE_URL}/product/${product.slug}`;
  const ogImg = product.ogImage || product.primaryImage || DEFAULT_OG_IMAGE;
  const twImg = product.twitterImage || product.primaryImage || DEFAULT_OG_IMAGE;
  const pageTitle = clip(product.seoTitle || `${product.name} | Handmade Crochet`, 60);
  const fallbackDescription = `Shop ${product.name}, a handmade crochet piece from Ditvi Crochet. Made with soft yarn in India and available for delivery across the country.`;
  const pageDescription = clip(
    product.seoDescription || product.shortDescription || product.description || fallbackDescription,
    160
  );
  const ogDescription = clip(
    product.ogDescription || `${product.name} by Ditvi Crochet — handcrafted with soft yarn in India, made to delight and ready to gift.`,
    125
  );

  return {
    title: { absolute: `${pageTitle}${pageTitle.includes(SITE_NAME) ? '' : ` | ${SITE_NAME}`}` },
    description: pageDescription,
    keywords: toKeywords(product.seoKeywords),
    alternates: { canonical: productUrl },
    openGraph: {
      title: product.ogTitle || pageTitle,
      description: ogDescription,
      url: productUrl,
      siteName: SITE_NAME,
      locale: 'en_IN',
      type: 'website',
      images: [{ url: ogImg, width: 1200, height: 630, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: product.twitterTitle || pageTitle,
      description: product.twitterDescription || ogDescription,
      images: [twImg],
    },
    robots: { index: product.indexable ?? true, follow: true },
  };
}

export function buildCategoryMetadata(category: { name: string; slug: string; description?: string }): Metadata {
  const url = `${SITE_URL}/category/${category.slug}`;
  const title = `Handmade Crochet ${category.name} | Buy Online in India`;
  const description = clip(
    category.description ||
      `Browse handmade crochet ${category.name.toLowerCase()} from ${SITE_NAME}. Made to order with soft yarn, delivered across India.`,
    160
  );
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, locale: 'en_IN', type: 'website', images: [DEFAULT_OG_IMAGE] },
  };
}

/** Render with: <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} /> */
export function jsonLdString(schema: unknown): string {
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}

export function generateProductJsonLd(product: any) {
  const images: string[] = (
    Array.isArray(product.images) && product.images.length
      ? product.images.map((img: any) => img.url)
      : [product.primaryImage]
  ).filter(Boolean);

  const inStock = product.inStock && (product.stockQuantity ?? 1) > 0;
  const validUntil = new Date();
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: images,
    description: clip(product.shortDescription || product.description, 5000),
    sku: product.sku,
    mpn: product.mpn || undefined,
    // Only include if it's a valid GTIN (8/12/13/14 digits)
    gtin: /^\d{8}$|^\d{12,14}$/.test(String(product.barcode || '')) ? String(product.barcode) : undefined,
    brand: { '@type': 'Brand', name: SITE_NAME },
    category: product.category?.name || 'Handmade Crochet',
    material: product.material || product.yarnType || undefined, // e.g. "Cotton yarn", "Milk cotton"
    color: product.color || undefined,
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/product/${product.slug}`,
      priceCurrency: 'INR',
      price: Number(product.price).toFixed(2),
      priceValidUntil: validUntil.toISOString().split('T')[0],
      itemCondition: 'https://schema.org/NewCondition',
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: SITE_NAME },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 5, unitCode: 'DAY' }, // handmade lead time: adjust
          transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 7, unitCode: 'DAY' },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7, // adjust to your real policy
        returnMethod: 'https://schema.org/ReturnByMail',
      },
    },
  };

  if (product.reviewCount > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(product.rating).toFixed(1),
      reviewCount: String(product.reviewCount),
      bestRating: '5',
      worstRating: '1',
    };
  }

  return schema;
}

export function generateBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function generateOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: SITE_DESCRIPTION,
    // Instagram usernames can't contain hyphens. Verify this URL actually exists.
    sameAs: ['https://www.instagram.com/ditvicrochet'],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-9263767441',
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: ['en', 'hi'],
    },
  };
}

export function generateWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function generateFaqJsonLd(faqs: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}