'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import { formatINR } from '@/lib/india-localization';
import {
  WishlistItem,
  addToCart,
  getWishlist,
  removeFromWishlist as removeWishlistItem,
  syncStoreFromServer,
} from '@/lib/store-sync';
import styles from './WishlistPage.module.css';

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initWishlist() {
      setItems(getWishlist());
      await syncStoreFromServer();
      if (!cancelled) {
        setItems(getWishlist());
        setLoaded(true);
      }
    }

    void initWishlist();

    const handleUpdate = () => {
      setItems(getWishlist());
    };
    window.addEventListener('rehas_wishlist_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener('rehas_wishlist_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  function removeFromWishlist(id: string) {
    setItems(removeWishlistItem(id));
  }

  function moveToCart(item: WishlistItem) {
    addToCart({
      productId: item.id,
      name: item.name,
      slug: item.slug,
      image: item.image,
      unitPrice: item.price || 499,
      quantity: 1,
    });
    removeFromWishlist(item.id);
  }

  return (
    <div className={styles.pageWrap}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <BreadcrumbNav
          items={[{ label: 'My Wishlist' }]}
          showBackButton={true}
          backLabel="Back"
        />

        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.heading}>My Wishlist</h1>
            <p className={styles.subHeading}>
              {items.length} saved {items.length === 1 ? 'item' : 'items'}
            </p>
          </div>
          <Link href="/shop" style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none' }}>
            ← Browse Storefront
          </Link>
        </div>

        {!loaded ? (
          <div className={styles.emptyBox}>Loading your wishlist...</div>
        ) : items.length === 0 ? (
          <div className={styles.emptyBox}>
            <Heart size={44} color="var(--primary)" style={{ opacity: 0.7 }} />
            <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--primary)', margin: 0 }}>
              Your Wishlist is Empty
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: 0, maxWidth: '380px', fontSize: '0.9rem' }}>
              Tap the heart icon on any sacred bracelet or crochet item to save it here for later.
            </p>
            <Link href="/shop" className={styles.shopBtn}>
              Discover Crochet Items
            </Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {items.map((item) => (
              <div key={item.id} className={styles.card}>
                <Link href={`/product/${item.slug}`} className={styles.imgWrap}>
                  <img
                    src={item.image || '/images/rehas-logo.png'}
                    alt={item.name}
                    className={styles.img}
                    referrerPolicy="no-referrer"
                  />
                </Link>
                <div className={styles.cardBody}>
                  <Link href={`/product/${item.slug}`} className={styles.title}>
                    {item.name}
                  </Link>
                  <span className={styles.price}>{formatINR(item.price || 499)}</span>

                  <div className={styles.actions}>
                    <button type="button" onClick={() => moveToCart(item)} className={styles.moveBtn}>
                      <ShoppingCart size={15} />
                      <span>Move to Cart</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(item.id)}
                      className={styles.removeBtn}
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
