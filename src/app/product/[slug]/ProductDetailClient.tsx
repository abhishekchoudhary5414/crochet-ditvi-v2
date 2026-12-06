'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Star,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ShoppingBag,
  ShoppingCart,
  Heart,
  Truck,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/india-localization';
import { addToCart, isInWishlist, toggleWishlistItem } from '@/lib/store-sync';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import NoRefundPolicy from '@/components/products/NoRefundPolicy';
import ProductReviewsSection from '@/components/products/ProductReviewsSection';
import ShopProductCard from '@/components/shop/ShopProductCard';
import { YarnBall, GrannySquare, CrochetFlower, ChainDivider, ScallopEdge } from './CrochetArt';
import styles from './ProductDetail.module.css';

interface MediaItem {
  id?: string;
  url: string;
  type?: 'image' | 'video';
  name?: string;
  fileId?: string;
}

function resolveVideoUrl(item?: MediaItem): string {
  if (!item) return '';
  if (item.url?.startsWith('/api/media/')) return item.url;
  const match = item.url?.match(/googleusercontent\.com\/d\/([^=/?]+)/);
  const id = item.fileId || match?.[1];
  if (id && !id.startsWith('mock_')) {
    return `/api/media/${id}`;
  }
  return item.url;
}

interface ProductDetailClientProps {
  product: any;
  freeShippingThreshold?: number;
  relatedProducts?: any[];
}

export default function ProductDetailClient({
  product,
  freeShippingThreshold = 999,
  relatedProducts = [],
}: ProductDetailClientProps) {
  const router = useRouter();
  const sc = (product.structuredContent as any) || {};

  // Build media list strictly from DB
  const structuredMedia: MediaItem[] = Array.isArray(sc.media) ? sc.media : [];
  const databaseMedia: MediaItem[] = Array.isArray(product.media)
    ? product.media.map((item: any) => {
        const url = item.url || item.imageUrl || (item.googleDriveFileId
          ? `https://drive.google.com/thumbnail?id=${item.googleDriveFileId}&sz=w1200`
          : '');
        return {
          id: item.id,
          url,
          type: item.type === 'video' || item.mediaType === 'VIDEO' ? 'video' : 'image',
          name: item.name,
          fileId: item.googleDriveFileId,
        };
      }).filter((item: MediaItem) => Boolean(item.url))
    : [];
  const combinedMedia = [...databaseMedia, ...structuredMedia];
  const mediaItems: MediaItem[] = [];
  for (const item of combinedMedia) {
    if (!item.url) continue;
    if (!mediaItems.some((existing) => existing.url === item.url)) mediaItems.push(item);
  }
  if (mediaItems.length === 0 && product.primaryImage) {
    mediaItems.push({ id: 'primary', url: product.primaryImage, type: 'image', name: product.name });
  }

  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);

  const dbColors: string[] = Array.from(new Set([
    ...(Array.isArray(product.colors) ? product.colors : []),
    ...(Array.isArray(sc.colors) ? sc.colors : []),
    ...(Array.isArray(sc.colorOptions) ? sc.colorOptions : []),
  ]))
    .map((color: unknown) => String(color).trim())
    .filter((color: string) => /^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?$/.test(color));
  const usedColors = dbColors.length > 0 ? dbColors : ['#B5835A'];
  const productSize =
    (typeof sc.specifications?.size === 'string' && sc.specifications.size.trim()) ||
    (typeof product.beadSize === 'string' && product.beadSize.trim()) ||
    (typeof sc.size === 'string' && sc.size.trim()) ||
    '';

  // 3-Tier Edition Pricing strictly from DB with original and discounted values
  const tierOriginalPrices = sc.tierOriginalPrices || {};
  const tiers = [
    product.rootPrice ? {
      key: 'root',
      label: 'Root',
      price: Number(product.rootPrice),
      comparePrice: Number(tierOriginalPrices.root || product.compareAtPrice || 0)
    } : null,
    product.auraPrice ? {
      key: 'aura',
      label: 'Aura',
      price: Number(product.auraPrice),
      comparePrice: Number(tierOriginalPrices.aura || (product.auraPrice * 1.4) || 0)
    } : null,
    product.divinePrice ? {
      key: 'divine',
      label: 'Divine',
      price: Number(product.divinePrice),
      comparePrice: Number(tierOriginalPrices.divine || (product.divinePrice * 1.45) || 0)
    } : null,
  ].filter(Boolean) as { key: string; label: string; price: number; comparePrice: number }[];

  const [selectedTier, setSelectedTier] = useState<string>(tiers[0]?.key || 'standard');
  const activeTierObj = tiers.find((t) => t.key === selectedTier);
  const activeTierPrice = activeTierObj?.price ?? Number(product.price || 0);
  const activeTierComparePrice = activeTierObj?.comparePrice ?? Number(product.compareAtPrice || 0);

  // Optional gift wrap, loaded strictly from the product database
  const giftWrapPrice = Number(product.giftWrapPrice ?? 0);
  const giftWrapDescription = String(product.giftWrapDescription ?? product.giftWrapDesc ?? '').trim();
  const hasGiftWrap = giftWrapPrice > 0;
  const [includeGiftWrap, setIncludeGiftWrap] = useState(false);
  const finalUnitPrice = activeTierPrice + (includeGiftWrap ? giftWrapPrice : 0);

  const [quantity, setQuantity] = useState(1);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [wishlisted, setWishlisted] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Stock availability calculation
  const stockQuantity = Number(product.stockQuantity ?? 0);
  const available = stockQuantity > 0 && product.status !== 'ARCHIVED';
  const maxQuantity = available ? Math.max(1, stockQuantity) : 1;

  useEffect(() => {
    const syncWishlist = () => {
      setWishlisted(isInWishlist(product.id) || isInWishlist(product.slug));
    };
    syncWishlist();
    window.addEventListener('ditvi-crochet_wishlist_updated', syncWishlist);
    window.addEventListener('storage', syncWishlist);
    return () => {
      window.removeEventListener('ditvi-crochet_wishlist_updated', syncWishlist);
      window.removeEventListener('storage', syncWishlist);
    };
  }, [product.id, product.slug]);

  function handleAddToCart() {
    addToCart({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: activeMedia?.url || product.primaryImage,
      tier: selectedTier,
      wristSize: '',
      color: usedColors.join(', '),
      unitPrice: finalUnitPrice,
      quantity,
      giftWrap: includeGiftWrap,
    });
    setActionFeedback(`Added ${quantity} × ${product.name} to your Cart!`);
    setTimeout(() => setActionFeedback(null), 3500);
  }

  function handleToggleWishlist() {
    const { wishlisted: nextState } = toggleWishlistItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: activeTierPrice,
      image: activeMedia?.url || product.primaryImage,
    });
    setWishlisted(nextState);
    setActionFeedback(nextState ? 'Saved to your Wishlist!' : 'Removed from Wishlist.');
    setTimeout(() => setActionFeedback(null), 3500);
  }

  const activeMedia = mediaItems[selectedMediaIdx] || mediaItems[0];

  function handleSlide(dir: -1 | 1) {
    if (mediaItems.length <= 1) return;
    setSelectedMediaIdx((prev) => (prev + dir + mediaItems.length) % mediaItems.length);
  }

  function handleBuyNow() {
    try {
      const checkoutItem = {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        image: activeMedia?.url || product.primaryImage,
        tier: selectedTier,
        wristSize: '',
        color: usedColors.join(', '),
        unitPrice: finalUnitPrice,
        quantity,
        giftWrap: includeGiftWrap,
      };
      localStorage.setItem(
        'ditvi-crochet_checkout_session',
        JSON.stringify({ source: 'buy_now', items: [checkoutItem] })
      );
    } catch {
      // Ignore storage errors
    }
    router.push('/checkout');
  }

  const trustBadges: string[] = Array.isArray(sc.trustBadges) ? sc.trustBadges : [];
  const keyFeatures: string[] = Array.isArray(sc.keyFeatures) ? sc.keyFeatures : [];
  const benefits: string[] = Array.isArray(sc.benefits) ? sc.benefits : [];
  const spiritualSignificance: string[] = Array.isArray(sc.spiritualSignificance)
    ? sc.spiritualSignificance
    : [];
  const howToUse: string[] = Array.isArray(sc.howToUse) ? sc.howToUse : [];
  const careInstructions: string[] = Array.isArray(sc.careInstructions) ? sc.careInstructions : [];
  const faqs: { question: string; answer: string }[] = Array.isArray(sc.faqs) ? sc.faqs : [];

  const summaryText =
    sc.productSummary ||
    sc.summary ||
    product.description ||
    product.shortDescription ||
    '';
  const hookText = sc.emotionalHook || sc.hook || product.shortDescription || '';

  const specRows = [
    product.sku ? { label: 'SKU', value: product.sku, mono: true } : null,
    sc.specifications?.material || product.primaryCrystal
      ? { label: 'Material', value: sc.specifications?.material || product.primaryCrystal }
      : null,
    sc.specifications?.beadType ? { label: 'Craft Type', value: sc.specifications.beadType } : null,
    sc.specifications?.size ? { label: 'Size', value: sc.specifications.size } : null,
    sc.specifications?.weight ? { label: 'Weight', value: sc.specifications.weight } : null,
    sc.specifications?.origin ? { label: 'Origin', value: sc.specifications.origin } : null,
  ].filter(Boolean) as { label: string; value: string; mono?: boolean }[];

  return (
    <main className={styles.pageMain}>
      {/* Common Reusable Breadcrumb & Back Navigation */}
      <BreadcrumbNav
        items={[
          { label: 'Shop', href: '/shop' },
          ...(product.category?.name
            ? [{ label: product.category.name, href: `/shop?category=${product.category.slug}` }]
            : []),
          { label: product.name },
        ]}
        showBackButton={true}
        backLabel="Back"
      />

      {/* Top 2-Column Showcase */}
      <div className={styles.heroGrid}>
        {/* Left: Amazon / Flipkart Style Vertical Thumbnail Rail + Main Slider */}
        <div className={styles.galleryCol}>
          <GrannySquare size={64} className={styles.cornerSquare} />
          {mediaItems.length > 0 && (
            <div
              className={styles.galleryShowcase}
              style={mediaItems.length <= 1 ? { gridTemplateColumns: '1fr' } : undefined}
            >
              {mediaItems.length > 1 && (
                <div className={styles.thumbStrip}>
                  {mediaItems.map((m, idx) => (
                    <button
                      key={m.id || idx}
                      type="button"
                      onMouseEnter={() => setSelectedMediaIdx(idx)}
                      onClick={() => setSelectedMediaIdx(idx)}
                      className={`${styles.thumbBtn} ${idx === selectedMediaIdx ? styles.thumbBtnActive : ''}`}
                    >
                      {m.type === 'video' ? (
                        <video
                          src={resolveVideoUrl(m)}
                          className={styles.thumbImg}
                          muted
                          playsInline
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={m.url}
                          alt={`${product.name} view ${idx + 1}`}
                          className={styles.thumbImg}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (m.fileId && !target.src.includes('drive.google.com/thumbnail')) {
                              target.src = `https://drive.google.com/thumbnail?id=${m.fileId}&sz=w400`;
                            }
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <div className={styles.mainMediaWrap}>
                {activeMedia?.type !== 'video' && (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className={styles.zoomBtn}
                    title="Inspect Close-up"
                  >
                    <ZoomIn size={14} />
                    <span>Zoom</span>
                  </button>
                )}
                {mediaItems.length > 1 && (
                  <>
                    <span className={styles.slideCounter}>
                      {selectedMediaIdx + 1} / {mediaItems.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSlide(-1)}
                      className={`${styles.sliderArrow} ${styles.sliderPrev}`}
                      aria-label="Previous slide"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSlide(1)}
                      className={`${styles.sliderArrow} ${styles.sliderNext}`}
                      aria-label="Next slide"
                    >
                      <ChevronRight size={20} />
                    </button>
                    <div className={styles.sliderDots}>
                      {mediaItems.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedMediaIdx(idx)}
                          className={`${styles.sliderDot} ${idx === selectedMediaIdx ? styles.sliderDotActive : ''}`}
                          aria-label={`Slide ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {activeMedia?.type === 'video' ? (
                  <video
                    key={resolveVideoUrl(activeMedia)}
                    src={resolveVideoUrl(activeMedia)}
                    className={styles.mainMedia}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={activeMedia?.url}
                    alt={product.name}
                    className={styles.mainMedia}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (activeMedia?.fileId && !target.src.includes('drive.google.com/thumbnail')) {
                        target.src = `https://drive.google.com/thumbnail?id=${activeMedia.fileId}&sz=w1200`;
                      }
                    }}
                  />
                )}
              </div>
            </div>
          )}

          {/* Trust Badges (only if present in DB) */}
          {trustBadges.length > 0 && (
            <div className={styles.trustGrid}>
              {trustBadges.map((badge, i) => (
                <div key={i} className={styles.trustChip}>
                  <ShieldCheck size={16} />
                  <span>{badge}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details & Purchase Configuration */}
        <div className={styles.detailsCol}>
          <ScallopEdge />
          <div className={styles.titleBlock}>
            <div className={styles.yarnCorner}>
              <YarnBall size={56} />
            </div>
            {product.category?.name && (
              <span className={styles.categoryEyebrow}>{product.category.name}</span>
            )}
            <h1 className={styles.productTitle}>{product.name}</h1>

            {product.reviewCount > 0 ? (
              <a href="#customer-reviews" className={styles.ratingRow} style={{ textDecoration: 'none' }}>
                <div style={{ display: 'flex' }}>
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} fill={i < Math.round(product.rating) ? 'var(--warning)' : 'none'} color="var(--warning)" />
                  ))}
                </div>
                <span>
                  <strong>{product.rating}</strong> ({product.reviewCount} verified reviews)
                </span>
              </a>
            ) : (
              <a href="#customer-reviews" className={styles.ratingRow} style={{ textDecoration: 'none' }}>
                <div style={{ display: 'flex' }}>
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} color="var(--border)" />
                  ))}
                </div>
                <span style={{ color: 'var(--text-secondary)' }}>
                  0.0 (0 reviews) · <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Be the first to review</span>
                </span>
              </a>
            )}
          </div>

          {hookText && <p className={styles.emotionalHook}>{hookText}</p>}

          {/* Live Price with Discount Savings */}
          <div className={styles.priceBox}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
              <span className={styles.livePrice}>{formatINR(finalUnitPrice * quantity)}</span>
              {activeTierComparePrice > activeTierPrice && (
                <>
                  <span className={styles.comparePrice}>
                    {formatINR((activeTierComparePrice + (includeGiftWrap ? giftWrapPrice : 0)) * quantity)}
                  </span>
                  <span className={styles.saveBadge}>
                    SAVE {Math.round(((activeTierComparePrice - activeTierPrice) / activeTierComparePrice) * 100)}%
                  </span>
                </>
              )}
            </div>
          </div>

          <ChainDivider />

          {/* 3-Tier Edition Selector (only if present in DB) */}
          {tiers.length > 0 && (
            <div>
              <span className={styles.sectionLabel}>Choose Your Edition</span>
              <div className={styles.tierGrid}>
                {tiers.map((tier) => (
                  <button
                    key={tier.key}
                    type="button"
                    onClick={() => setSelectedTier(tier.key)}
                    className={`${styles.tierCard} ${selectedTier === tier.key ? styles.tierCardActive : ''}`}
                  >
                    <span className={styles.tierName}>{tier.label}</span>
                    <span className={styles.tierPrice}>{formatINR(tier.price)}</span>
                    {tier.comparePrice > tier.price && (
                      <span className={styles.tierCompare}>
                        {formatINR(tier.comparePrice)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional add-on (only if configured in DB) */}
          {hasGiftWrap && (
            <label className={`${styles.giftWrapCard} ${includeGiftWrap ? styles.giftWrapCardActive : ''}`}>
              <input
                type="checkbox"
                checked={includeGiftWrap}
                onChange={(e) => setIncludeGiftWrap(e.target.checked)}
                className={styles.giftWrapCheckbox}
              />
              <div style={{ flex: 1 }}>
                <div className={styles.giftWrapHeader}>
                  <span className={styles.giftWrapTitle}>
                    <CrochetFlower size={18} />
                    Gift Wrap
                  </span>
                  <span className={styles.giftWrapPrice}>+ {formatINR(giftWrapPrice)}</span>
                </div>
                {giftWrapDescription && <p className={styles.giftWrapDesc}>{giftWrapDescription}</p>}
              </div>
            </label>
          )}

          {/* Colours, Piece Count & Size Used by this Product (read-only DB attributes) */}
          {(usedColors.length > 0 || productSize || Number(product.pieceCount) > 0) && (
            <div className={styles.productOptionsInfo}>
              {usedColors.length > 0 && (
                <div>
                  <span className={styles.sectionLabel}>Colours Used</span>
                  <div className={styles.colorRow} aria-label="Colours used in this product">
                    {usedColors.map((color) => (
                      <span
                        key={color}
                        className={styles.colorUsedDot}
                        title={color}
                        aria-label={`Colour ${color}`}
                        style={{ '--option-color': color } as React.CSSProperties}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div>
                <span className={styles.sectionLabel}>Piece Count</span>
                <span className={styles.productSizeValue}>
                  {Math.max(1, Number(product.pieceCount) || 1)} Piece{Math.max(1, Number(product.pieceCount) || 1) === 1 ? '' : 's'}
                </span>
              </div>
              {productSize && (
                <div>
                  <span className={styles.sectionLabel}>Product Size</span>
                  <span className={styles.productSizeValue}>{productSize}</span>
                </div>
              )}
            </div>
          )}

          {/* Quantity & Buy Now */}
          <div className={styles.buyRow}>
            <div className={styles.qtyStepper}>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className={styles.qtyBtn}
              >
                -
              </button>
              <span className={styles.qtyValue}>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                aria-label="Increase quantity"
                className={styles.qtyBtn}
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!available}
              className={styles.buyBtn}
            >
              <ShoppingBag size={18} />
              <span>
                {product.inStock && product.stockQuantity > 0
                  ? `Buy Now · ${formatINR(finalUnitPrice * quantity)}`
                  : 'Out of Stock'}
              </span>
            </button>
          </div>

          {/* Add to Cart & Wishlist */}
          <div className={styles.secondaryActionsRow}>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!available}
              className={styles.cartBtn}
            >
              <ShoppingCart size={17} />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={handleToggleWishlist}
              className={`${styles.wishlistBtn} ${wishlisted ? styles.wishlistBtnActive : ''}`}
            >
              <Heart size={17} fill={wishlisted ? 'var(--primary)' : 'none'} />
              <span>{wishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
            </button>
          </div>

          {actionFeedback && (
            <div className={styles.actionFeedback} role="status">
              <CrochetFlower size={18} />
              <span>{actionFeedback}</span>
            </div>
          )}

          {/* Free Delivery Banner (Configured by Admin Store Settings) */}
          <div className={styles.deliveryBox}>
            <span className={styles.deliveryText}>
              <Truck size={17} />
              {freeShippingThreshold > 0
                ? `Free Delivery above ${formatINR(freeShippingThreshold)} across India`
                : 'Free Delivery across India'}
            </span>
          </div>
        </div>
      </div>

      {/* Non-Tabbed Content Sections (only rendered when DB data exists) */}
      <div className={styles.contentStack}>
        {/* 1. Product Summary & Best For */}
        {(summaryText || sc.bestFor || keyFeatures.length > 0 || benefits.length > 0) && (
          <section className={styles.sectionCard}>
            {summaryText && (
              <>
                <h2 className={styles.subHeading}>
                  <CrochetFlower />
                  Product Summary
                </h2>
                <p className={styles.summaryText}>
                  {summaryText}
                </p>
              </>
            )}

            {sc.bestFor && (
              <div className={styles.bestFor}>
                <strong>Best For: </strong>
                <span>{sc.bestFor}</span>
              </div>
            )}

            {(keyFeatures.length > 0 || benefits.length > 0) && (
              <div className={styles.twoColContent}>
                {keyFeatures.length > 0 && (
                  <div>
                    <h3 className={styles.subHeading}>
                      <CrochetFlower />
                      Key Features
                    </h3>
                    <div className={styles.featureCardGrid}>
                      {keyFeatures.map((feat, i) => (
                        <div key={i} className={styles.featureCard}>
                          <CheckCircle2 size={17} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {benefits.length > 0 && (
                  <div>
                    <h3 className={styles.subHeading}>
                      <CrochetFlower />
                      Benefits
                    </h3>
                    <div className={styles.featureCardGrid}>
                      {benefits.map((b, i) => (
                        <div key={i} className={styles.featureCard}>
                          <Sparkles size={17} color="var(--secondary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 2. Spiritual Significance, How to Use & Care Instructions */}
        {(spiritualSignificance.length > 0 || howToUse.length > 0 || careInstructions.length > 0) && (
          <section className={styles.sectionCard}>
            <div className={styles.twoColContent} style={{ marginTop: 0 }}>
              {(spiritualSignificance.length > 0 || howToUse.length > 0) && (
                <div>
                  {spiritualSignificance.length > 0 && (
                    <div>
                      <h3 className={styles.subHeading}>
                        <CrochetFlower />
                        The Story Behind It
                      </h3>
                      <ul className={styles.bulletList}>
                        {spiritualSignificance.map((item, i) => (
                          <li key={i} className={styles.bulletItem}>
                            <Sparkles size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: '3px' }} />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {howToUse.length > 0 && (
                    <div style={{ marginTop: spiritualSignificance.length > 0 ? '1.5rem' : 0 }}>
                      <h3 className={styles.subHeading}>
                        <CrochetFlower />
                        How to Use
                      </h3>
                      <div className={styles.timelineList}>
                        {howToUse.map((item, i) => (
                          <div key={i} className={styles.timelineStep}>
                            <span className={styles.stepNumber}>0{i + 1}</span>
                            <span style={{ fontSize: '0.885rem', lineHeight: 1.5 }}>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {careInstructions.length > 0 && (
                <div>
                  <h3 className={styles.subHeading}>
                    <CrochetFlower />
                    Care Instructions
                  </h3>
                  <ul className={styles.bulletList}>
                    {careInstructions.map((item, i) => (
                      <li key={i} className={styles.bulletItem}>
                        <ShieldCheck size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: '3px' }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. Specifications (only rows present in DB) */}
        {specRows.length > 0 && (
          <section className={styles.sectionCard}>
            <h2 className={styles.subHeading}>
              <CrochetFlower />
              Specifications
            </h2>
            <table className={styles.specTable}>
              <tbody>
                {specRows.map((row) => (
                  <tr key={row.label}>
                    <th>{row.label}</th>
                    <td style={row.mono ? { fontFamily: 'monospace' } : undefined}>{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* 4. FAQ Accordion (only if FAQs exist in DB) */}
        {faqs.length > 0 && (
          <section className={styles.faqSection}>
            <h2 className={styles.subHeading}>
              <CrochetFlower />
              Frequently Asked Questions
            </h2>
            <div className={styles.faqList}>
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className={styles.faqItem}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className={styles.faqQuestionBtn}
                    >
                      <span>{faq.question}</span>
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    {isOpen && <div className={styles.faqAnswer}>{faq.answer}</div>}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. Common No Refund Policy & Why Choose This Product */}
        <NoRefundPolicy />

        {/* 6. Customer Reviews & Post-Delivery Verification Section */}
        <ProductReviewsSection
          productId={product.id}
          initialReviews={product.reviews || []}
          initialRating={product.rating || 0}
          initialReviewCount={product.reviewCount || 0}
        />

        {/* 7. YOU MAY ALSO LIKE (Explore Other Premium Products In The Same Category) */}
        {relatedProducts && relatedProducts.length > 0 && (
          <section className={styles.relatedSection}>
            <ChainDivider links={20} />
            <h2 className={styles.relatedTitle}>You May Also Like</h2>
            <p className={styles.relatedText}>Explore more from the same category.</p>

            <div className={styles.relatedGrid}>
              {relatedProducts.map((rel: any) => (
                <ShopProductCard
                  key={rel.id}
                  id={rel.id}
                  slug={rel.slug}
                  name={rel.name}
                  price={rel.price}
                  compareAtPrice={rel.compareAtPrice}
                  primaryImage={rel.primaryImage}
                  rating={rel.rating}
                  reviewCount={rel.reviewCount}
                  isBestSeller={rel.isBestSeller}
                  material={rel.primaryCrystal || rel.material || null}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Interactive Image Zoom Lightbox Modal */}
      {lightboxOpen && activeMedia && activeMedia.type !== 'video' && (
        <div
          className={styles.lightboxBackdrop}
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className={styles.lightboxClose}
              aria-label="Close zoom view"
            >
              <X size={20} />
            </button>
            <img
              src={activeMedia.url}
              alt={product.name}
              className={styles.mainMedia}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget;
                if (activeMedia?.fileId && !target.src.includes('drive.google.com/thumbnail')) {
                  target.src = `https://drive.google.com/thumbnail?id=${activeMedia.fileId}&sz=w1200`;
                }
              }}
            />
          </div>
        </div>
      )}
    </main>
  );
}