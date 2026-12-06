import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import ShopMobileFilter from '@/components/shop/ShopMobileFilter';
import ShopProductCard from '@/components/shop/ShopProductCard';
import {
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Scissors,
  Heart,
  Check,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import styles from './ShopPage.module.css';

export const revalidate = 60; // 60s ISR

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    mulank?: string;
    search?: string;
    sort?: string;
    page?: string;
    priceRange?: string;
  }>;
}

const DEFAULT_CATEGORIES: any[] = [];

export const metadata = {
  title: 'Shop Handmade Crochet Online | Ditvi Crochet',
  description:
    'Shop handmade crochet keychains, flowers, bookmarks, hair accessories, bows and hanging items, crocheted by hand with soft yarn and delivered across India.',
  alternates: { canonical: 'https://crochet.ditvi.org/shop' },
  openGraph: {
    title: 'Shop Handmade Crochet Keychains, Flowers & Gifts | Ditvi Crochet',
    description: 'Shop handmade crochet keychains, flowers, bookmarks, bows and hanging items, crocheted by hand with soft yarn in India.',
    url: 'https://crochet.ditvi.org/shop',
    siteName: 'Ditvi Crochet',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: 'https://crochet.ditvi.org/og-image.webp', width: 1200, height: 630, alt: 'Ditvi Crochet handmade keychains, flowers and gifts' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shop Handmade Crochet Keychains, Flowers & Gifts | Ditvi Crochet',
    description: 'Shop handmade crochet keychains, flowers, bookmarks, bows and hanging items, crocheted by hand with soft yarn in India.',
    images: ['https://crochet.ditvi.org/og-image.webp'],
  },
};

const SORT_OPTIONS = [
  { value: 'popular', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Customer Rating' },
  { value: 'newest', label: 'Newest' },
];

const PRICE_OPTIONS = [
  { value: 'under-1000', label: 'Under ₹1,000' },
  { value: '1000-1500', label: '₹1,000 - ₹1,500' },
  { value: '1500-2000', label: '₹1,500 - ₹2,000' },
  { value: 'above-2000', label: 'Over ₹2,000' },
];

/* Page numbers with gaps, so long catalogues don't render dozens of buttons */
function getPageList(current: number, total: number): (number | 'gap')[] {
  const set = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) {
    set.add(2);
    set.add(3);
  }
  if (current >= total - 2) {
    set.add(total - 1);
    set.add(total - 2);
  }
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const category = params.category;
  const mulank = params.mulank;
  const search = params.search;
  const sort = params.sort || 'popular';
  const priceRange = params.priceRange;

  // Exactly 10 products per page
  const PAGE_SIZE = 10;
  const currentPage = Math.max(1, parseInt(params.page || '1', 10) || 1);

  let allProducts: any[] = [];
  let categories: any[] = DEFAULT_CATEGORIES;
  let totalCount = 0;

  try {
    const where: any = { status: 'ACTIVE', stock_quantity: { gt: 0 } };

    if (category) {
      const cat = await prisma.categories.findFirst({
        where: {
          OR: [
            { slug: category },
            { name: { contains: category.replace(/-/g, ' '), mode: 'insensitive' } },
          ],
        },
      });
      if (cat) {
        where.category_id = cat.id;
      } else {
        const keyword = category.replace(/-/g, ' ');
        where.OR = [
          { name: { contains: keyword, mode: 'insensitive' } },
          { material: { contains: keyword, mode: 'insensitive' } },
          { description: { contains: keyword, mode: 'insensitive' } },
          { short_description: { contains: keyword, mode: 'insensitive' } },
        ];
      }
    }
    if (mulank) {
      // Mulank is a legacy astrology filter and has no 2.sql column.
      // Preserve the UI filter by searching visible crochet text fields.
      where.OR = [
        ...(where.OR || []),
        { name: { contains: mulank, mode: 'insensitive' } },
        { description: { contains: mulank, mode: 'insensitive' } },
      ];
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { material: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (priceRange) {
      if (priceRange === 'under-1000') where.price = { lte: 1000 };
      else if (priceRange === '1000-1500') where.price = { gte: 1000, lte: 1500 };
      else if (priceRange === '1500-2000') where.price = { gte: 1500, lte: 2000 };
      else if (priceRange === 'above-2000') where.price = { gte: 2000 };
    }

    let orderBy: any = { is_best_seller: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    else if (sort === 'price_desc') orderBy = { price: 'desc' };
    else if (sort === 'rating') orderBy = { rating: 'desc' };
    else if (sort === 'newest') orderBy = { created_at: 'desc' };

    const [dbProducts, dbCount, dbCategories] = await Promise.all([
      prisma.products.findMany({
        where,
        orderBy,
        skip: (currentPage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          categories: true,
          product_media: { orderBy: { position: 'asc' } },
        },
      }),
      prisma.products.count({ where }),
      prisma.categories.findMany(),
    ]);

    if (dbProducts.length > 0) {
      allProducts = dbProducts.map((p: any) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        price: Number(p.price ?? 0),
        compareAtPrice: p.compare_at_price == null ? null : Number(p.compare_at_price),
        primaryImage:
          p.primary_image_url ||
          p.product_media?.[0]?.url ||
          '/images/ditvi-crochet-logo.png',
        rating: Number(p.rating ?? 0),
        reviewCount: Number(p.review_count ?? 0),
        rulingPlanet: null,
        isBestSeller: Boolean(p.is_best_seller),
        stockQuantity: Number(p.stock_quantity ?? 0),
        categorySlug: p.categories?.slug,
        description:
          ((p.structured_content as any)?.productSummary as string | undefined) ||
          p.short_description ||
          p.description ||
          '',
      }));
      totalCount = dbCount;
      if (dbCategories.length > 0) {
        categories = dbCategories.map((category: any) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
        }));
      }
    } else {
      allProducts = [];
      totalCount = dbCount || 0;
      if (dbCategories.length > 0) {
        categories = dbCategories.map((category: any) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
        }));
      }
    }
  } catch (err) {
    console.error('Error fetching products from DB:', err);
    allProducts = [];
    totalCount = 0;
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1;
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalCount);

  const hasFilters = Boolean(category || mulank || search || priceRange);
  const activeCategoryName =
    categories.find((c) => c.slug === category)?.name || category?.replace(/-/g, ' ');
  const activePriceLabel = PRICE_OPTIONS.find((p) => p.value === priceRange)?.label || priceRange;

  // Helper to build URL with preserved query parameters
  function buildShopUrl(overrides: Record<string, string | null>) {
    const q = new URLSearchParams();
    if (category) q.set('category', category);
    if (mulank) q.set('mulank', mulank);
    if (search) q.set('search', search);
    if (sort && sort !== 'popular') q.set('sort', sort);
    if (priceRange) q.set('priceRange', priceRange);
    if (currentPage > 1) q.set('page', currentPage.toString());

    Object.entries(overrides).forEach(([key, val]) => {
      if (val === null) {
        q.delete(key);
      } else {
        q.set(key, val);
      }
    });

    const queryString = q.toString();
    return queryString ? `/shop?${queryString}` : '/shop';
  }

  return (
    <div className={styles.pageWrapper}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.mainContainer}>
        <div className={styles.breadcrumbWrap}>
          <BreadcrumbNav
            items={[
              ...(category
                ? [{ label: 'Crochet', href: '/shop' }, { label: activeCategoryName || category }]
                : [{ label: 'All Handmade Crochet' }]),
            ]}
            showBackButton={true}
            backLabel="Back"
          />
        </div>

        {/* ---------- Banner: a little crochet workshop ---------- */}
        <div className={styles.shopBanner}>
          <div className={styles.bannerKnit} aria-hidden="true" />
          <svg className={styles.bannerThread} viewBox="0 0 600 120" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path
              className={styles.bannerThreadPath}
              vectorEffect="non-scaling-stroke"
              d="M-10 90 C 100 20, 200 120, 320 60 S 520 10, 610 70"
            />
          </svg>
          <span className={`${styles.bannerBall} ${styles.bannerBallA}`} aria-hidden="true" />
          <span className={`${styles.bannerBall} ${styles.bannerBallB}`} aria-hidden="true" />

          <div className={styles.bannerContent}>
            <h1>
              <span>Handmade Crochet Shop</span>
              <span className={styles.bannerCount}>{totalCount} pieces</span>
            </h1>
            <p>
              Amigurumi, bags, home decor and wearables, crocheted by hand in soft yarn and made to
              order. Pick a piece you love, or message us for a custom colour or size.
            </p>
          </div>

          <div className={styles.bannerBadges}>
            <div className={styles.bannerTrustPill}>
              <Scissors size={14} color="var(--secondary)" />
              <span>Handmade to order</span>
            </div>
            <div className={styles.bannerTrustPill}>
              <ShieldCheck size={14} color="var(--secondary)" />
              <span>Soft, skin-friendly yarn</span>
            </div>
          </div>
        </div>

        <div className={styles.shopLayout}>
          {/* ---------- Sidebar: filters ---------- */}
          <aside className={styles.filterSidebar}>
            <div className={styles.filterHeader}>
              <span className={styles.filterTitle}>
                <SlidersHorizontal size={16} /> Filters
              </span>
              {hasFilters && (
                <Link href="/shop" className={styles.clearFiltersLink}>
                  Clear all
                </Link>
              )}
            </div>

            <div className={styles.filterBlock}>
              <h3 className={styles.filterBlockTitle}>
                <span>Category</span>
              </h3>
              <ul className={styles.filterList}>
                <li>
                  <Link
                    href={buildShopUrl({ category: null, page: '1' })}
                    className={`${styles.filterItemLink} ${!category ? styles.filterItemActive : ''}`}
                  >
                    <span>All crochet</span>
                    <span className={styles.filterCount}>{totalCount}</span>
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={buildShopUrl({ category: c.slug, page: '1' })}
                      className={`${styles.filterItemLink} ${category === c.slug ? styles.filterItemActive : ''}`}
                    >
                      <span>{c.name}</span>
                      {category === c.slug && <Check size={14} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.filterBlock}>
              <h3 className={styles.filterBlockTitle}>
                <span>Price (₹)</span>
              </h3>
              <ul className={styles.filterList}>
                <li>
                  <Link
                    href={buildShopUrl({ priceRange: null, page: '1' })}
                    className={`${styles.filterItemLink} ${!priceRange ? styles.filterItemActive : ''}`}
                  >
                    <span>Any price</span>
                  </Link>
                </li>
                {PRICE_OPTIONS.map((p) => (
                  <li key={p.value}>
                    <Link
                      href={buildShopUrl({ priceRange: p.value, page: '1' })}
                      className={`${styles.filterItemLink} ${priceRange === p.value ? styles.filterItemActive : ''}`}
                    >
                      <span>{p.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.customNote}>
              <div className={styles.customNoteTitle}>
                <Heart size={14} color="var(--primary)" />
                <span>Want it your way?</span>
              </div>
              <p className={styles.customNoteText}>
                Need a different colour or size? Send us a message and we will crochet it for you.
              </p>
            </div>
          </aside>

          {/* ---------- Catalogue ---------- */}
          <div className={styles.catalogContent}>
            <div className={styles.shopToolbar}>
              <div className={styles.resultCount}>
                Showing <strong>{startItem}-{endItem}</strong> of <strong>{totalCount}</strong> handmade pieces
              </div>

              <div className={styles.sortSelectWrap}>
                <span className={styles.sortLabel}>Sort by</span>
                <div className={styles.sortButtonsScroll}>
                  {SORT_OPTIONS.map((o) => (
                    <Link
                      key={o.value}
                      href={buildShopUrl({ sort: o.value, page: '1' })}
                      className={`${styles.sortPill} ${sort === o.value ? styles.sortPillActive : ''}`}
                    >
                      {o.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {hasFilters && (
              <div className={styles.activeFiltersBar}>
                <span className={styles.activeFiltersLabel}>Active filters:</span>
                {category && (
                  <Link href={buildShopUrl({ category: null, page: '1' })} className={styles.activeFilterBadge}>
                    <span>Category: {activeCategoryName}</span>
                    <span aria-hidden="true">×</span>
                  </Link>
                )}
                {mulank && (
                  <Link href={buildShopUrl({ mulank: null, page: '1' })} className={styles.activeFilterBadge}>
                    <span>Option: {mulank}</span>
                    <span aria-hidden="true">×</span>
                  </Link>
                )}
                {priceRange && (
                  <Link href={buildShopUrl({ priceRange: null, page: '1' })} className={styles.activeFilterBadge}>
                    <span>Price: {activePriceLabel}</span>
                    <span aria-hidden="true">×</span>
                  </Link>
                )}
                {search && (
                  <Link href={buildShopUrl({ search: null, page: '1' })} className={styles.activeFilterBadge}>
                    <span>Search: &quot;{search}&quot;</span>
                    <span aria-hidden="true">×</span>
                  </Link>
                )}
                <Link href="/shop" className={styles.resetAllLink}>
                  Reset all
                </Link>
              </div>
            )}

            {allProducts.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyBall} aria-hidden="true" />
                <h3 className={styles.emptyStateTitle}>No crochet pieces found</h3>
                <p className={styles.emptyStateSub}>
                  Nothing matches your filters yet. Try another category or price range, or look at
                  everything we have made.
                </p>
                <Link href="/shop" className={`${styles.cardActionBtn} ${styles.emptyBtn}`}>
                  <RotateCcw size={15} />
                  <span>Reset all filters</span>
                </Link>
              </div>
            ) : (
              <div className={styles.productGrid}>
                {allProducts.map((p) => (
                  <ShopProductCard
                    key={p.id}
                    id={p.id}
                    slug={p.slug}
                    name={p.name}
                    price={p.price}
                    compareAtPrice={p.compareAtPrice}
                    primaryImage={p.primaryImage}
                    rating={p.rating}
                    reviewCount={p.reviewCount}
                    category={p.categorySlug || null}
                    isBestSeller={p.is_best_seller}
                    stockQuantity={p.stockQuantity}
                    description={p.description}
                  />
                ))}
              </div>
            )}

            {/* ---------- Pagination: 10 per page ---------- */}
            {totalPages > 1 && (
              <nav className={styles.paginationContainer} aria-label="Pagination">
                <div className={styles.paginationSummary}>
                  Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
                </div>

                <div className={styles.paginationButtons}>
                  {currentPage > 1 ? (
                    <Link href={buildShopUrl({ page: (currentPage - 1).toString() })} className={styles.pageNavBtn}>
                      <ChevronLeft size={16} />
                      <span>Previous</span>
                    </Link>
                  ) : (
                    <span className={styles.pageNavBtnDisabled}>
                      <ChevronLeft size={16} />
                      <span>Previous</span>
                    </span>
                  )}

                  {getPageList(currentPage, totalPages).map((item, i) =>
                    item === 'gap' ? (
                      <span key={`gap-${i}`} className={styles.pageGap} aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <Link
                        key={item}
                        href={buildShopUrl({ page: item.toString() })}
                        className={`${styles.pageBtn} ${item === currentPage ? styles.pageBtnActive : ''}`}
                        aria-current={item === currentPage ? 'page' : undefined}
                      >
                        {item}
                      </Link>
                    )
                  )}

                  {currentPage < totalPages ? (
                    <Link
                      href={buildShopUrl({ page: (currentPage + 1).toString() })}
                      className={`${styles.pageNavBtn} ${styles.pageNavBtnPrimary}`}
                    >
                      <span>Next</span>
                      <ChevronRight size={16} />
                    </Link>
                  ) : (
                    <span className={styles.pageNavBtnDisabled}>
                      <span>Next</span>
                      <ChevronRight size={16} />
                    </span>
                  )}
                </div>
              </nav>
            )}
          </div>
        </div>
      </main>

      <ShopMobileFilter
        categories={categories}
        totalCount={totalCount}
        currentCategory={category}
        currentPriceRange={priceRange}
        currentSort={sort}
        currentSearch={search}
      />

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}