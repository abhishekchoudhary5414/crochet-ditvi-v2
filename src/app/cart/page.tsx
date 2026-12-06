'use client';

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { formatINR } from '@/lib/india-localization';
import {
  CartItem,
  getCart,
  isInWishlist,
  setCart,
  syncStoreFromServer,
  toggleWishlistItem,
} from '@/lib/store-sync';
import styles from './CartPage.module.css';

const FALLBACK_IMAGE = '/images/ditvi-crochet-logo.png';
const DEFAULT_SHIPPING = { freeShippingThreshold: 999, flatRate: 79 };

/* ---------- Pure helpers (outside component: no re-creation per render) ---------- */
function getItemPrice(it: CartItem): number {
  return Number(it.unitPrice ?? it.price ?? 0);
}

function getQty(it: CartItem): number {
  return Number(it.quantity) || 1;
}

function buildKeys(list: CartItem[]): string[] {
  const seen = new Map<string, number>();
  return list.map((it) => {
    const base = `${it.productId}|${it.tier || ''}|${it.wristSize || ''}|${it.color || ''}|${it.ritual ? 1 : 0}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}#${n}`;
  });
}

/* ---------- Static decorative background (rendered once, never re-renders) ---------- */
const BackgroundArt = memo(function BackgroundArt() {
  return (
    <div className={styles.bgLayer} aria-hidden="true">
      <svg className={styles.bgPattern} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="cart-stitch" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M10 10 l6 6 m0 -6 l-6 6" className={styles.stitchA} />
            <path d="M32 32 l6 6 m0 -6 l-6 6" className={styles.stitchB} />
            <circle cx="36" cy="12" r="1.5" className={styles.dotA} />
            <circle cx="12" cy="36" r="1.5" className={styles.dotB} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cart-stitch)" />
      </svg>

      {/* Dashed thread across the top */}
      <svg
        className={styles.threadTop}
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className={styles.threadPath}
          d="M0 100 C 180 190, 340 20, 520 100 S 860 190, 1020 100 S 1300 20, 1440 110"
        />
      </svg>

      {/* Yarn ball – top right */}
      <svg className={styles.yarnTR} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.yarnStroke}>
          <circle cx="58" cy="58" r="44" className={styles.yarnFill} />
          <path d="M18 46 Q58 76 98 44" />
          <path d="M16 62 Q58 92 100 60" />
          <path d="M26 28 Q64 52 92 30" />
          <path d="M34 90 Q54 62 80 92" />
          <path d="M92 86 C112 98, 108 116, 82 112" />
        </g>
      </svg>

      {/* Crochet hook – left */}
      <svg className={styles.hookL} viewBox="0 0 220 60" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.hookStroke}>
          <path d="M10 44 L170 22" />
          <path d="M170 22 C186 20, 196 12, 188 8 C182 5, 176 10, 180 15" />
          <circle cx="22" cy="42" r="6" className={styles.hookGrip} />
        </g>
      </svg>

      {/* Chain stitches – bottom right */}
      <svg className={styles.chainBR} viewBox="0 0 240 70" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.chainStroke}>
          <ellipse cx="34" cy="35" rx="26" ry="14" />
          <ellipse cx="78" cy="35" rx="26" ry="14" />
          <ellipse cx="122" cy="35" rx="26" ry="14" />
          <ellipse cx="166" cy="35" rx="26" ry="14" />
          <ellipse cx="210" cy="35" rx="26" ry="14" />
        </g>
      </svg>

      {/* Hearts – bottom left */}
      <svg className={styles.heartsBL} viewBox="0 0 160 130" xmlns="http://www.w3.org/2000/svg">
        <path
          className={styles.heartA}
          d="M56 60 C56 42 28 40 28 62 C28 80 56 96 56 104 C56 96 84 80 84 62 C84 40 56 42 56 60 Z"
        />
        <path
          className={styles.heartB}
          d="M118 32 C118 22 100 21 100 34 C100 45 118 54 118 60 C118 54 136 45 136 34 C136 21 118 22 118 32 Z"
        />
      </svg>
    </div>
  );
});

/* ---------- Cart line item (memoized: only re-renders when its own data changes) ---------- */
interface CartItemCardProps {
  item: CartItem;
  index: number;
  onQty: (idx: number, delta: number) => void;
  onRemove: (idx: number) => void;
  onWishlist: (idx: number) => void;
}

const CartItemCard = memo(function CartItemCard({
  item,
  index,
  onQty,
  onRemove,
  onWishlist,
}: CartItemCardProps) {
  const qty = getQty(item);
  const unit = getItemPrice(item);

  return (
    <article className={styles.itemCard} style={{ '--i': Math.min(index, 6) } as React.CSSProperties}>
      <Link href={`/product/${item.slug}`} className={styles.itemImgLink} tabIndex={-1}>
        <img
          src={item.image || FALLBACK_IMAGE}
          alt={item.name}
          className={styles.itemImg}
          width={108}
          height={108}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const t = e.currentTarget;
            if (!t.src.endsWith(FALLBACK_IMAGE)) t.src = FALLBACK_IMAGE;
          }}
        />
      </Link>

      <div className={styles.itemBody}>
        <div className={styles.itemTop}>
          <Link href={`/product/${item.slug}`} className={styles.itemTitle}>
            {item.name}
          </Link>
          <div className={styles.priceBox}>
            <span className={styles.itemPrice}>{formatINR(unit * qty)}</span>
            {qty > 1 && <span className={styles.unitPrice}>{formatINR(unit)} each</span>}
          </div>
        </div>

        {(item.wristSize || item.ritual || (item.tier && item.tier !== 'standard')) && (
          <div className={styles.metaRow}>
            {item.tier && item.tier !== 'standard' && (
              <span className={styles.metaPill}>Edition: {item.tier.toUpperCase()}</span>
            )}
            {item.wristSize && <span className={styles.metaPill}>Size: {item.wristSize}</span>}
            {item.color && (
              <span className={styles.metaPill}>
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: item.color,
                    border: '1px solid var(--border)',
                    display: 'inline-block',
                  }}
                />
                Colour: {item.color}
              </span>
            )}
            {item.ritual && (
              <span className={`${styles.metaPill} ${styles.ritualPill}`}>
                <AutoAwesomeIcon fontSize="inherit" /> Energy Activation Ritual
              </span>
            )}
          </div>
        )}

        <div className={styles.itemActions}>
          <div className={styles.qtyStepper} role="group" aria-label={`Quantity for ${item.name}`}>
            <button
              type="button"
              onClick={() => onQty(index, -1)}
              className={styles.qtyBtn}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
            >
              <RemoveIcon fontSize="inherit" />
            </button>
            <span className={styles.qtyVal} aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onQty(index, 1)}
              className={styles.qtyBtn}
              aria-label="Increase quantity"
            >
              <AddIcon fontSize="inherit" />
            </button>
          </div>

          <div className={styles.textActions}>
            <button type="button" onClick={() => onWishlist(index)} className={styles.actionLink}>
              <FavoriteBorderIcon fontSize="inherit" />
              <span>Save to Wishlist</span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(index)}
              className={`${styles.actionLink} ${styles.removeLink}`}
            >
              <DeleteOutlinedIcon fontSize="inherit" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});

/* ---------- Page ---------- */
export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<{ id?: string; name?: string; email?: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [shippingConfig, setShippingConfig] = useState(DEFAULT_SHIPPING);

  // Always holds the latest cart so callbacks stay stable (no stale closures, no re-created handlers)
  const itemsRef = useRef<CartItem[]>([]);

  const applyItems = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initCart() {
      applyItems(getCart());

      // Sync from server first if authenticated
      await syncStoreFromServer();
      if (cancelled) return;

      const syncedItems = getCart();
      applyItems(syncedItems);

      // Live validation against DB so prices, titles, images and stock are always current
      if (syncedItems.length > 0) {
        try {
          const r = await fetch('/api/cart/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: syncedItems }),
          });
          const data = await r.json();
          if (!cancelled && data && Array.isArray(data.items)) {
            applyItems(data.items);
            setCart(data.items, false);
          }
        } catch {
          // Keep syncedItems
        }
      }

      if (!cancelled) setLoaded(true);
    }

    void initCart();

    const handleCartUpdated = () => applyItems(getCart());
    window.addEventListener('ditvi-crochet_cart_updated', handleCartUpdated);

    // Independent requests run in parallel with the cart sync
    fetch('/api/admin/settings/shipping')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d.config) {
          setShippingConfig({
            freeShippingThreshold: d.config.freeShippingThreshold ?? DEFAULT_SHIPPING.freeShippingThreshold,
            flatRate: d.config.flatRate ?? DEFAULT_SHIPPING.flatRate,
          });
        }
      })
      .catch(() => { });

    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d.user) setUser(d.user);
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setAuthChecked(true);
      });

    return () => {
      cancelled = true;
      window.removeEventListener('ditvi-crochet_cart_updated', handleCartUpdated);
    };
  }, [applyItems]);

  const commit = useCallback(
    (next: CartItem[]) => {
      applyItems(next);
      setCart(next, true);
    },
    [applyItems]
  );

  const updateQty = useCallback(
    (idx: number, delta: number) => {
      commit(
        itemsRef.current.map((it, i) =>
          i === idx ? { ...it, quantity: Math.max(1, (it.quantity || 1) + delta) } : it
        )
      );
    },
    [commit]
  );

  const removeItem = useCallback(
    (idx: number) => {
      commit(itemsRef.current.filter((_, i) => i !== idx));
    },
    [commit]
  );

  const moveToWishlist = useCallback(
    (idx: number) => {
      const item = itemsRef.current[idx];
      if (!item) return;
      if (!isInWishlist(item.productId)) {
        toggleWishlistItem({
          id: item.productId,
          name: item.name,
          slug: item.slug,
          price: item.unitPrice,
          image: item.image,
        });
      }
      removeItem(idx);
    },
    [removeItem]
  );

  // One pass over the cart for every derived number
  const { subtotal, totalQty, shippingFee, totalPayable, remaining, progress } = useMemo(() => {
    let sub = 0;
    let qty = 0;
    for (const it of items) {
      const q = getQty(it);
      sub += getItemPrice(it) * q;
      qty += it.quantity || 1;
    }
    const threshold = shippingConfig.freeShippingThreshold;
    const fee = sub === 0 || sub >= threshold ? 0 : shippingConfig.flatRate;
    return {
      subtotal: sub,
      totalQty: qty,
      shippingFee: fee,
      totalPayable: sub + fee,
      remaining: Math.max(0, threshold - sub),
      progress: threshold > 0 ? Math.min(1, sub / threshold) : 1,
    };
  }, [items, shippingConfig]);

  const itemKeys = useMemo(() => buildKeys(items), [items]);

  function saveCheckoutAndNavigate() {
    try {
      localStorage.setItem('ditvi-crochet_checkout_session', JSON.stringify({ source: 'cart', items }));
    } catch {
      // Ignore
    }
    router.push('/checkout');
  }

  async function handleCheckout() {
    if (items.length === 0) return;

    let currentUser = user;
    if (!authChecked) {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        currentUser = data.user || null;
        setUser(currentUser);
      } catch {
        currentUser = null;
      }
    }

    if (!currentUser) {
      // Save cart session then redirect to login with return URL
      try {
        localStorage.setItem('ditvi-crochet_checkout_session', JSON.stringify({ source: 'cart', items }));
      } catch {
        /* ignore */
      }
      router.push('/login?redirect=/checkout');
      return;
    }

    saveCheckoutAndNavigate();
  }

  return (
    <div className={styles.pageWrap}>
      <BackgroundArt />

      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <BreadcrumbNav items={[{ label: 'Shopping Cart' }]} showBackButton={true} backLabel="Back" />

        {/* Header */}
        <header className={styles.pageHeader}>
          <div className={styles.headerText}>
            <span className={styles.headerIcon} aria-hidden="true">
              <ShoppingBagIcon fontSize="inherit" />
            </span>
            <div>
              <h1 className={styles.heading}>Your Shopping Cart</h1>
              {!loaded ? (
                <div className={`${styles.skeletonLineSm} ${styles.skeletonPulse} ${styles.skeletonSub}`} />
              ) : (
                <p className={styles.subHeading}>
                  {items.length} {items.length === 1 ? 'item' : 'items'} ready for sacred dispatch
                </p>
              )}
            </div>
          </div>

          <div className={styles.headerSide}>
            <ol className={styles.steps} aria-label="Checkout progress">
              <li className={`${styles.step} ${styles.stepActive}`}>
                <span>1</span> Cart
              </li>
              <li className={styles.step}>
                <span>2</span> Checkout
              </li>
              <li className={styles.step}>
                <span>3</span> Done
              </li>
            </ol>
            <Link href="/shop" className={styles.backLink}>
              <ArrowBackIcon fontSize="inherit" />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </header>

        {!loaded ? (
          <div className={styles.cartGrid} aria-busy="true" aria-label="Loading your cart">
            <div className={styles.itemsCol}>
              {[1, 2].map((k) => (
                <div key={k} className={styles.skeletonCard}>
                  <div className={`${styles.skeletonImg} ${styles.skeletonPulse}`} />
                  <div className={styles.skeletonBody}>
                    <div className={`${styles.skeletonLineLg} ${styles.skeletonPulse} ${styles.w60}`} />
                    <div className={`${styles.skeletonLineSm} ${styles.skeletonPulse} ${styles.w40}`} />
                    <div className={`${styles.skeletonLine} ${styles.skeletonPulse} ${styles.w30}`} />
                  </div>
                </div>
              ))}
            </div>

            <aside className={styles.summaryCard}>
              <div className={`${styles.skeletonLineLg} ${styles.skeletonPulse} ${styles.w45}`} />
              <div className={`${styles.skeletonLine} ${styles.skeletonPulse}`} />
              <div className={`${styles.skeletonLine} ${styles.skeletonPulse}`} />
              <div className={`${styles.skeletonLine} ${styles.skeletonPulse} ${styles.skeletonBtn}`} />
            </aside>
          </div>
        ) : items.length === 0 ? (
          <div className={styles.emptyBox}>
            <svg
              className={styles.emptyArt}
              viewBox="0 0 160 160"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="80" cy="84" r="52" className={styles.emptyBall} />
              <path className={styles.emptyLine} d="M34 70 Q80 104 126 68" />
              <path className={styles.emptyLine} d="M30 90 Q80 124 130 88" />
              <path className={styles.emptyLine} d="M44 50 Q86 76 118 52" />
              <path className={styles.emptyLine} d="M122 118 C146 130, 140 152, 108 146" />
            </svg>
            <ShoppingBagIcon className={styles.emptyIcon} />
            <h2 className={styles.emptyTitle}>Your Ditvi Crochet Cart is Empty</h2>
            <p className={styles.emptyText}>
              Explore energized crystal bracelets, Rudraksha, and crochet items crafted for harmony.
            </p>
            <Link href="/shop" className={styles.shopBtn}>
              Explore Crochet Items
            </Link>
          </div>
        ) : (
          <div className={styles.cartGrid}>
            <section className={styles.itemsCol} aria-label="Cart items">
              {items.map((item, idx) => (
                <CartItemCard
                  key={itemKeys[idx]}
                  item={item}
                  index={idx}
                  onQty={updateQty}
                  onRemove={removeItem}
                  onWishlist={moveToWishlist}
                />
              ))}
            </section>

            <aside className={styles.summaryCard}>
              <h2 className={styles.summaryTitle}>Price Details</h2>

              <div className={styles.summaryRow}>
                <span>Subtotal ({totalQty} items)</span>
                <strong>{formatINR(subtotal)}</strong>
              </div>

              <div className={styles.summaryRow}>
                <span>Delivery Charges</span>
                <strong className={shippingFee === 0 ? styles.freeText : undefined}>
                  {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                </strong>
              </div>

              <div className={styles.freeShipBox}>
                <div className={styles.freeShipNote}>
                  <LocalShippingOutlinedIcon fontSize="inherit" />
                  <span>
                    {remaining === 0
                      ? 'Yay! Your order qualifies for FREE Delivery across India.'
                      : `Add ${formatINR(remaining)} more for FREE Delivery.`}
                  </span>
                </div>
                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                  aria-label="Progress to free delivery"
                >
                  <div
                    className={`${styles.progressFill} ${remaining === 0 ? styles.progressDone : ''}`}
                    style={{ '--p': progress } as React.CSSProperties}
                  />
                </div>
              </div>

              <div className={styles.totalRow}>
                <span>Total Payable</span>
                <span>{formatINR(totalPayable)}</span>
              </div>

              <button type="button" onClick={handleCheckout} className={styles.checkoutBtn}>
                <span>{user ? 'Proceed to Checkout' : 'Login to Checkout'}</span>
                <ArrowForwardIcon fontSize="inherit" />
              </button>

              <ul className={styles.trustList}>
                <li>
                  <LockOutlinedIcon fontSize="inherit" /> Secure checkout
                </li>
                <li>
                  <VerifiedUserOutlinedIcon fontSize="inherit" /> Handmade with care
                </li>
              </ul>
            </aside>
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}