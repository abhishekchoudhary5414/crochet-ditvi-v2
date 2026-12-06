'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clearLocalStoreOnLogout, getCart, getWishlist, syncStoreFromServer } from '@/lib/store-sync';
import {
  User, Package, MapPin, Heart, LogOut, Plus, Trash2, ChevronRight, Pencil, Sparkles,
  CheckCircle2, Phone, Mail, AlertCircle, ShoppingBag, ArrowRight, Star, Send, X,
} from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import Loader from '@/components/admin/loader/Loader';
import styles from './AccountPage.module.css';

/* ---------- Types & constants ---------- */
type Tab = 'overview' | 'orders' | 'addresses';
type Address = {
  id: string; fullName: string; phone: string; flatBuilding: string; streetArea: string;
  landmark: string; city: string; state: string; pinCode: string; isDefault: boolean;
};
type AccountData = {
  user: { id: string; name: string; email: string; phone?: string; createdAt: string; addresses: Address[] };
  orders: any[];
};
type ReviewTarget = { productId: string; productName: string; productImage?: string; orderNumber: string };

const CACHE_KEY = 'ditvi-crochet_account_cache';
const EMPTY_ADDRESS: Address = {
  id: '', fullName: '', phone: '', flatBuilding: '', streetArea: '',
  landmark: '', city: '', state: '', pinCode: '', isDefault: false,
};
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
];
const RATING_LABELS = ['', 'Could be better', 'Could be better', 'It’s okay', 'Really good', 'Loved it'];
const ORDER_STEPS = ['PENDING', 'SHIPPED', 'DELIVERED'];
const ADDRESS_FIELDS: { key: keyof Address; label: string; placeholder: string; full?: boolean; required?: boolean; digits?: number }[] = [
  { key: 'fullName', label: 'Full name', placeholder: 'e.g. Priya Sharma', required: true },
  { key: 'phone', label: '10-digit mobile number', placeholder: 'e.g. 9876543210', required: true, digits: 10 },
  { key: 'flatBuilding', label: 'Flat, house no., building', placeholder: 'e.g. Flat 402, Lotus Residency', required: true, full: true },
  { key: 'streetArea', label: 'Area, street, sector, village', placeholder: 'e.g. MG Road', required: true, full: true },
  { key: 'landmark', label: 'Landmark (optional)', placeholder: 'e.g. Near Shiva Temple' },
  { key: 'city', label: 'City', placeholder: 'e.g. Indore', required: true },
  { key: 'state', label: 'State', placeholder: 'e.g. Madhya Pradesh', required: true },
  { key: 'pinCode', label: '6-digit PIN code', placeholder: 'e.g. 452001', required: true, digits: 6 },
];

const formatDate = (d: string, withDay = false) =>
  new Date(d).toLocaleDateString('en-IN', { ...(withDay && { day: 'numeric' }), month: 'short', year: 'numeric' });

async function sendJson(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

/* ---------- Decorative crochet SVGs (colours come from CSS) ---------- */
function CrochetBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <svg className={styles.bdYarn} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="38" />
        <path d="M18 38c20 8 44 8 64 0M13 56c24 10 50 10 74 0M24 74c16 6 36 6 52 0M36 15c-8 24-8 54 2 72M62 14c8 22 8 52-2 73" />
        <path d="M82 70c10 6 6 20-6 20-10 0-14 4-18 10" strokeDasharray="2 6" />
      </svg>
      <svg className={styles.bdFlower} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="9" />
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="50" cy="22" rx="12" ry="17" transform={`rotate(${r} 50 50)`} />
        ))}
      </svg>
      <svg className={styles.bdGranny} viewBox="0 0 100 100">
        <rect x="6" y="6" width="88" height="88" rx="8" />
        <rect x="22" y="22" width="56" height="56" rx="6" />
        <rect x="36" y="36" width="28" height="28" rx="4" />
        <path d="M6 6l16 16M94 6L78 22M6 94l16-16M94 94L78 78" strokeDasharray="2 5" />
      </svg>
      <svg className={styles.bdHook} viewBox="0 0 200 40">
        <path d="M8 20h140" />
        <path d="M148 12h40a6 6 0 0 1 0 16h-40z" />
        <path d="M8 20c-4-8 2-14 10-12 4 1 5 6 2 8" />
      </svg>
      <svg className={styles.bdHeart} viewBox="0 0 100 100">
        <path d="M50 86C20 62 10 44 10 31 10 20 18 13 28 13c8 0 16 5 22 14 6-9 14-14 22-14 10 0 18 7 18 18 0 13-10 31-40 55z" />
        <path d="M30 32l10 10M45 28l10 10M60 32l10 10M38 52l10 10M52 52l10 10" strokeDasharray="2 5" />
      </svg>
      <svg className={styles.bdChain} viewBox="0 0 240 40">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx={22 + i * 38} cy="20" rx="20" ry="11" />
        ))}
      </svg>
      <svg className={styles.bdThread} viewBox="0 0 1200 160" preserveAspectRatio="none">
        <path d="M0 110c150-70 250 60 400 0s250-70 400 0 250 60 400-20" />
      </svg>
    </div>
  );
}

function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={styles.empty}>
      <svg className={styles.emptyArt} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="34" />
        <path d="M20 40c18 8 42 8 60 0M16 56c22 10 46 10 68 0M32 22c-6 20-6 44 2 58M64 20c6 20 6 44-2 59" />
      </svg>
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}

function PageHead({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <header className={styles.head}>
      <div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {action}
    </header>
  );
}

function OrderProgress({ status }: { status: string }) {
  if (status === 'CANCELLED') return null;
  const current = Math.max(ORDER_STEPS.indexOf(status === 'DISPATCHED' ? 'SHIPPED' : status), 0);
  return (
    <ol className={styles.progress} aria-label="Order progress">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} className={i <= current ? styles.stepDone : ''}>
          <span />
          {step.charAt(0) + step.slice(1).toLowerCase()}
        </li>
      ))}
    </ol>
  );
}

/* ---------- Page ---------- */
export default function AccountPage() {
  const router = useRouter();
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [active, setActive] = useState<Tab>('overview');
  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    function syncCart() {
      const items = getCart();
      const total = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
      setCartCount(total);
    }
    syncCart();
    window.addEventListener('storage', syncCart);
    window.addEventListener('ditvi-crochet_cart_updated', syncCart);
    return () => {
      window.removeEventListener('storage', syncCart);
      window.removeEventListener('ditvi-crochet_cart_updated', syncCart);
    };
  }, []);

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [review, setReview] = useState<ReviewTarget | null>(null);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNote, setReviewNote] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => setToast({ text, type });

  const applyData = useCallback((result: AccountData) => {
    setData(result);
    setProfileName(result.user.name || '');
    setProfilePhone(result.user.phone || '');
  }, []);

  const loadAccount = useCallback(async (background = false) => {
    if (!background) {
      setAccountError(null);
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (cached?.user) { applyData(cached); setLoading(false); }
      } catch { /* ignore cache read failure */ }
    }
    try {
      const res = await fetch('/api/account', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (res.status === 401 || res.status === 404) {
        localStorage.removeItem(CACHE_KEY);
        setData(null);
        router.replace('/login');
        return;
      }
      const result = await res.json().catch(() => ({}));
      if (res.ok && result.user) {
        setAccountError(null);
        applyData(result);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(result)); } catch { /* ignore */ }
      } else if (!background) {
        setData(null);
        setAccountError(result.error || 'We couldn’t load your account details. Please try again.');
      }
    } catch {
      if (!background) {
        setData(null);
        setAccountError('Could not reach the server. Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [applyData, router]);

  useEffect(() => {
    loadAccount();
    const syncCount = () => setWishlistCount(getWishlist().length);
    syncCount();
    void syncStoreFromServer().then(syncCount);
    window.addEventListener('ditvi-crochet_wishlist_updated', syncCount);
    return () => window.removeEventListener('ditvi-crochet_wishlist_updated', syncCount);
  }, [loadAccount]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  function goTab(tab: Tab) {
    setActive(tab);
    setShowAddressForm(false);
    setIsEditingProfile(false);
    setToast(null);
  }

  function openAddressForm(value: Address = EMPTY_ADDRESS) {
    setAddress(value);
    setShowAddressForm(true);
  }

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    setSavingAddress(true);
    try {
      const { ok, data: result } = await sendJson('/api/account/addresses', 'POST', address);
      if (!ok) return notify(result.error || 'Could not save the address. Please check the details.', 'error');
      notify(address.id ? 'Address updated.' : 'Address added.');
      setAddress(EMPTY_ADDRESS);
      setShowAddressForm(false);
      await loadAccount(true);
    } catch {
      notify('Could not save the address. Please try again.', 'error');
    } finally {
      setSavingAddress(false);
    }
  }

  async function makeDefaultAddress(id: string) {
    try {
      const { ok } = await sendJson('/api/account/addresses', 'PATCH', { id, isDefault: true });
      if (ok) { notify('Default address updated.'); await loadAccount(true); }
    } catch { /* ignore */ }
  }

  async function deleteAddress(id: string) {
    if (!confirm('Remove this address?')) return;
    try {
      await fetch(`/api/account/addresses?id=${id}`, { method: 'DELETE' });
      notify('Address removed.');
      await loadAccount(true);
    } catch { /* ignore */ }
  }

  async function updateProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { ok, data: result } = await sendJson('/api/account/profile', 'PUT', { name: profileName, phone: profilePhone });
      if (!ok) return notify(result.error || 'Could not update your details. Please try again.', 'error');
      notify('Your details are saved.');
      setIsEditingProfile(false);
      await loadAccount(true);
    } catch {
      notify('Could not update your details. Please try again.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  function openReview(target: ReviewTarget) {
    setReview(target);
    setRating(5);
    setHoverRating(0);
    setComment('');
    setReviewNote(null);
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!review || !comment.trim()) return;
    setSubmittingReview(true);
    setReviewNote(null);
    try {
      const { ok, data: result } = await sendJson('/api/reviews', 'POST', {
        productId: review.productId,
        rating,
        orderNumber: review.orderNumber,
        author: data?.user?.name || 'Verified Patron',
        comment: comment.trim(),
      });
      if (!ok) return setReviewNote({ type: 'err', text: result.error || 'Could not post your review. Please try again.' });
      setReviewNote({ type: 'ok', text: 'Dhanyawad! Your review has been posted.' });
      setTimeout(() => setReview(null), 2200);
    } catch {
      setReviewNote({ type: 'err', text: 'Something went wrong while posting your review. Please try again.' });
    } finally {
      setSubmittingReview(false);
    }
  }

  async function logout() {
    try {
      localStorage.removeItem(CACHE_KEY);
      clearLocalStoreOnLogout();
    } catch { /* ignore */ }
    await fetch('/api/auth/me', { method: 'DELETE' });
    router.replace('/login');
  }

  const user = data?.user;
  const orders = data?.orders ?? [];
  const addresses = user?.addresses ?? [];
  const counts: Record<Tab, number | null> = { overview: null, orders: orders.length, addresses: addresses.length };
  const initials = user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'RM';
  const firstName = user?.name?.split(' ')[0] || '';
  const primary = addresses.find((a) => a.isDefault) || addresses[0];
  const shopButton = (
    <Link href="/shop" className={styles.btn}><ShoppingBag size={16} /> Shop bracelets <ArrowRight size={16} /></Link>
  );

  if (loading) {
    return <Loader variant="page" message="Loading your account…" />;
  }

  return (
    <div className={styles.pageWrap}>
      <CrochetBackdrop />
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <BreadcrumbNav
          items={[
            { label: 'My Account', href: active !== 'overview' ? '/account' : undefined },
            ...(active !== 'overview' ? [{ label: active === 'addresses' ? 'Saved Addresses' : 'My Orders' }] : []),
          ]}
          showBackButton={true}
          backLabel="Back"
        />

        {toast && (
          <div className={`${styles.toast} ${toast.type === 'error' ? styles.toastError : ''}`} role="status">
            {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{toast.text}</span>
            <button type="button" className={styles.toastClose} onClick={() => setToast(null)} aria-label="Dismiss"><X size={16} /></button>
          </div>
        )}

        <div className={styles.layout}>
          {/* Sidebar */}
          <aside className={styles.panel}>
            {loading ? (
              <Loader />
            ) : user ? (
              <>
                <div className={styles.panelHead}>
                  <div className={styles.avatar}>{initials}</div>
                  <div>
                    <h2 className={styles.panelName}>{user.name}</h2>
                    <p className={styles.panelSince}>Stitching with us since {formatDate(user.createdAt)}</p>
                  </div>
                </div>

                <nav className={styles.tabs} style={{ ['--i' as string]: TABS.findIndex((t) => t.id === active) }} aria-label="Account sections">
                  <span className={styles.pill} aria-hidden="true" />
                  {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      className={`${styles.tab} ${active === id ? styles.tabActive : ''}`}
                      onClick={() => goTab(id)}
                      aria-current={active === id ? 'page' : undefined}
                    >
                      <Icon size={18} /> <span className={styles.tabLabel}>{label}</span>
                      {counts[id] !== null && <span className={styles.count}>{counts[id]}</span>}
                    </button>
                  ))}
                </nav>

                <div className={styles.panelFoot}>
                  <Link href="/wishlist" className={`${styles.tab} ${styles.wishLink}`}>
                    <Heart size={18} /> <span className={styles.tabLabel}>Wishlist</span>
                    <span className={styles.count}>{wishlistCount}</span>
                  </Link>
                  <Link href="/cart" className={`${styles.tab} ${styles.wishLink}`}>
                    <ShoppingBag size={18} /> <span className={styles.tabLabel}>Cart</span>
                    <span className={styles.count}>{cartCount}</span>
                  </Link>
                  <button type="button" onClick={logout} className={styles.signOut}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              </>
            ) : null}
          </aside>

          {/* Content */}
          <section className={styles.content}>
            {loading ? (
              <Loader />
            ) : user ? (
              <div className={styles.pane} key={active}>
                {active === 'overview' && (
                  <>
                    <PageHead title={`Welcome back, ${firstName}`} text="Made stitch by stitch. Here’s everything in one place." action={shopButton} />

                    <div className={styles.tiles}>
                      <button type="button" className={styles.tile} onClick={() => goTab('orders')}>
                        <span className={styles.tileIcon}><Package size={22} /></span>
                        <strong>{orders.length}</strong>
                        <span className={styles.tileLabel}>{orders.length === 1 ? 'Order' : 'Orders'} <ChevronRight size={16} /></span>
                      </button>
                      <button type="button" className={styles.tile} onClick={() => goTab('addresses')}>
                        <span className={styles.tileIcon}><MapPin size={22} /></span>
                        <strong>{addresses.length}</strong>
                        <span className={styles.tileLabel}>Saved {addresses.length === 1 ? 'address' : 'addresses'} <ChevronRight size={16} /></span>
                      </button>
                      <Link href="/wishlist" className={styles.tile}>
                        <span className={styles.tileIcon}><Heart size={22} /></span>
                        <strong>{wishlistCount}</strong>
                        <span className={styles.tileLabel}>Wishlist {wishlistCount === 1 ? 'item' : 'items'} <ChevronRight size={16} /></span>
                      </Link>
                      <Link href="/cart" className={styles.tile}>
                        <span className={styles.tileIcon}><ShoppingBag size={22} /></span>
                        <strong>{cartCount}</strong>
                        <span className={styles.tileLabel}>Cart {cartCount === 1 ? 'item' : 'items'} <ChevronRight size={16} /></span>
                      </Link>
                    </div>

                    <div className={styles.cols}>
                      <div className={styles.card}>
                        <div className={styles.cardTop}>
                          <h2><User size={18} /> Your details</h2>
                          <button type="button" className={styles.linkBtn} onClick={() => setIsEditingProfile((p) => !p)}>
                            <Pencil size={14} /> {isEditingProfile ? 'Cancel' : 'Edit details'}
                          </button>
                        </div>
                        <div className={styles.cardBody}>
                          {isEditingProfile ? (
                            <form onSubmit={updateProfile} className={styles.form}>
                              <label className={styles.field}>
                                Full name
                                <input type="text" required value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                              </label>
                              <label className={styles.field}>
                                Mobile number (optional)
                                <input type="tel" inputMode="numeric" maxLength={10} placeholder="e.g. 9876543210" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value.replace(/\D/g, ''))} />
                              </label>
                              <div className={styles.actions}>
                                <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setIsEditingProfile(false)}>Cancel</button>
                                <button type="submit" className={styles.btn} disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save changes'}</button>
                              </div>
                            </form>
                          ) : (
                            <ul className={styles.info}>
                              {[
                                { icon: User, label: 'Name', value: user.name },
                                { icon: Mail, label: 'Email', value: user.email },
                                { icon: Phone, label: 'Mobile', value: user.phone ? `+91 ${user.phone}` : 'Not added yet' },
                              ].map(({ icon: Icon, label, value }) => (
                                <li key={label} className={styles.infoItem}>
                                  <span className={styles.infoIcon}><Icon size={18} /></span>
                                  <div><span>{label}</span><strong>{value}</strong></div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className={styles.card}>
                        <div className={styles.cardTop}>
                          <h2><MapPin size={18} /> Default address</h2>
                          <button type="button" className={styles.linkBtn} onClick={() => goTab('addresses')}>Manage addresses</button>
                        </div>
                        <div className={styles.cardBody}>
                          {primary ? (
                            <div>
                              <div className={styles.nameRow}>
                                {primary.fullName}
                                <span className={`${styles.badge} ${styles.badgeStatic}`}><CheckCircle2 size={12} /> Default</span>
                              </div>
                              <p className={styles.addrText}>
                                {primary.flatBuilding}, {primary.streetArea}{primary.landmark ? `, Near ${primary.landmark}` : ''}<br />
                                {primary.city}, {primary.state} — <strong>{primary.pinCode}</strong>
                              </p>
                              <span className={styles.nameRow}><Phone size={14} /> +91 {primary.phone}</span>
                            </div>
                          ) : (
                            <EmptyState title="No address yet" text="You haven’t saved an address yet.">
                              <button type="button" className={styles.btn} onClick={() => { goTab('addresses'); openAddressForm(); }}>
                                <Plus size={16} /> Add an address
                              </button>
                            </EmptyState>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {active === 'orders' && (
                  <>
                    <PageHead
                      title="Your orders"
                      text={`${orders.length} ${orders.length === 1 ? 'order' : 'orders'} so far.`}
                      action={<Link href="/shop" className={styles.btn}><Sparkles size={16} /> Shop bracelets <ArrowRight size={16} /></Link>}
                    />

                    {orders.length === 0 ? (
                      <EmptyState title="No orders yet" text="Once you order something handmade, you’ll see it here with a link to track it.">
                        <Link href="/shop" className={styles.btn}>Browse the shop <ArrowRight size={16} /></Link>
                      </EmptyState>
                    ) : (
                      <div className={styles.orders}>
                        {orders.map((order: any) => {
                          const st = String(order.shippingStatus).toUpperCase();
                          return (
                            <article className={styles.order} key={order.id}>
                              <div className={styles.orderTop}>
                                <div><span>Placed on</span><strong>{formatDate(order.createdAt, true)}</strong></div>
                                <div><span>Order number</span><strong>{order.orderNumber}</strong></div>
                                <div><span>Total</span><strong>₹{Math.round(order.totalAmount).toLocaleString('en-IN')}</strong></div>
                                <span className={styles.status} data-s={st}><CheckCircle2 size={13} /> {order.shippingStatus}</span>
                              </div>
                              <OrderProgress status={st} />

                              {(order.items || order.orderItems || []).map((item: any) => {
                                const productId = item.product?.id || item.productId;
                                return (
                                  <div className={styles.item} key={item.id}>
                                    <div className={styles.thumb}>
                                      <img src={item.product?.primaryImage || '/images/ditvi-crochet-logo.png'} alt={item.product?.name || 'Bracelet'} loading="lazy" />
                                    </div>
                                    <div>
                                      <Link className={styles.itemName} href={`/product/${item.product?.slug || ''}`}>
                                        {item.product?.name || 'Ditvi Crochet'}
                                      </Link>
                                      <span className={styles.itemQty}>Quantity: {item.quantity}</span>
                                    </div>
                                    <div className={styles.itemBtns}>
                                      <Link
                                        className={`${styles.btn} ${styles.btnGhost} ${styles.smallBtn}`}
                                        href="/track-order"
                                        onClick={() => sessionStorage.setItem('ditvi-crochet_track_order_num', order.orderNumber)}
                                      >
                                        Track order <ArrowRight size={14} />
                                      </Link>
                                      {st === 'DELIVERED' && productId && (
                                        <button
                                          type="button"
                                          className={styles.linkBtn}
                                          onClick={() => openReview({
                                            productId,
                                            productName: item.product?.name || 'Your bracelet',
                                            productImage: item.product?.primaryImage,
                                            orderNumber: order.orderNumber,
                                          })}
                                        >
                                          <Star size={14} className={styles.starIcon} /> Write a review
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {active === 'addresses' && (
                  <>
                    <PageHead
                      title="Saved addresses"
                      text="Save them once for faster checkout."
                      action={!showAddressForm && (
                        <button type="button" className={styles.btn} onClick={() => openAddressForm()}>
                          <Plus size={16} /> Add address
                        </button>
                      )}
                    />

                    {showAddressForm && (
                      <form className={styles.formCard} onSubmit={saveAddress}>
                        <h2>{address.id ? 'Edit address' : 'New address'}</h2>
                        <div className={styles.form}>
                          {ADDRESS_FIELDS.map(({ key, label, placeholder, full, required, digits }) => (
                            <label key={key} className={`${styles.field} ${full ? styles.full : ''}`}>
                              {label}
                              <input
                                value={String(address[key])}
                                required={required}
                                placeholder={placeholder}
                                maxLength={digits}
                                inputMode={digits ? 'numeric' : undefined}
                                onChange={(e) => setAddress({ ...address, [key]: digits ? e.target.value.replace(/\D/g, '') : e.target.value })}
                              />
                            </label>
                          ))}
                          <label className={`${styles.check} ${styles.full}`}>
                            <input type="checkbox" checked={address.isDefault} onChange={(e) => setAddress({ ...address, isDefault: e.target.checked })} />
                            Make this my default address
                          </label>
                          <div className={styles.actions}>
                            <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setShowAddressForm(false)}>Cancel</button>
                            <button type="submit" className={styles.btn} disabled={savingAddress}>{savingAddress ? 'Saving…' : 'Save address'}</button>
                          </div>
                        </div>
                      </form>
                    )}

                    <div className={styles.addrGrid}>
                      {addresses.map((item) => (
                        <article key={item.id} className={`${styles.addr} ${item.isDefault ? styles.addrDefault : ''}`}>
                          {item.isDefault && <span className={styles.badge}><CheckCircle2 size={12} /> Default</span>}
                          <h3>{item.fullName}</h3>
                          <p className={styles.addrText}>
                            {item.flatBuilding}, {item.streetArea}{item.landmark ? `, Near ${item.landmark}` : ''}<br />
                            {item.city}, {item.state} — <strong>{item.pinCode}</strong>
                          </p>
                          <strong className={styles.addrPhone}>Mobile: +91 {item.phone}</strong>
                          <div className={styles.addrActions}>
                            {!item.isDefault && (
                              <button type="button" className={`${styles.linkBtn} ${styles.linkOk}`} onClick={() => makeDefaultAddress(item.id)}>
                                <CheckCircle2 size={14} /> Make default
                              </button>
                            )}
                            <button
                              type="button"
                              className={styles.linkBtn}
                              onClick={() => { openAddressForm({ ...EMPTY_ADDRESS, ...item, landmark: item.landmark || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            >
                              <Pencil size={14} /> Edit
                            </button>
                            <button type="button" className={`${styles.linkBtn} ${styles.linkDanger}`} onClick={() => deleteAddress(item.id)}>
                              <Trash2 size={14} /> Remove
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>

                    {addresses.length === 0 && !showAddressForm && (
                      <EmptyState title="No addresses saved" text="Add your home or work address so checkout is just a few taps.">
                        <button type="button" className={styles.btn} onClick={() => openAddressForm()}>
                          <Plus size={16} /> Add an address
                        </button>
                      </EmptyState>
                    )}
                  </>
                )}
              </div>
            ) : (
              <EmptyState title="We couldn’t load your account" text={accountError || 'Please sign in again to see your details.'}>
                {accountError ? (
                  <button type="button" className={styles.btn} onClick={() => { setLoading(true); void loadAccount(); }}>
                    Try again <ArrowRight size={16} />
                  </button>
                ) : (
                  <Link href="/login" className={styles.btn}>Sign in <ArrowRight size={16} /></Link>
                )}
              </EmptyState>
            )}
          </section>
        </div>
      </main>

      {review && (
        <div className={styles.overlay} onClick={() => setReview(null)}>
          <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.close} onClick={() => setReview(null)} aria-label="Close"><X size={18} /></button>

            <div className={styles.modalHead}>
              {review.productImage && <img src={review.productImage} alt={review.productName} />}
              <div>
                <small><CheckCircle2 size={13} /> Delivered · Order #{review.orderNumber}</small>
                <h3 id="review-title">{review.productName}</h3>
              </div>
            </div>

            <div className={styles.fieldLabel}>Your rating</div>
            <div className={styles.stars} onMouseLeave={() => setHoverRating(0)}>
              {[1, 2, 3, 4, 5].map((s) => {
                const lit = s <= (hoverRating || rating);
                return (
                  <button
                    key={s}
                    type="button"
                    className={`${styles.star} ${lit ? styles.starOn : ''}`}
                    onClick={() => setRating(s)}
                    onMouseEnter={() => setHoverRating(s)}
                    aria-label={`${s} star${s > 1 ? 's' : ''}`}
                  >
                    <Star size={28} />
                  </button>
                );
              })}
              <span className={styles.starLabel}>{RATING_LABELS[hoverRating || rating]}</span>
            </div>

            {reviewNote && <div className={`${styles.note} ${reviewNote.type === 'ok' ? styles.noteOk : styles.noteErr}`}>{reviewNote.text}</div>}

            <form onSubmit={submitReview} className={styles.formSingle}>
              <label className={styles.field}>
                Tell us how it turned out
                <textarea required rows={4} placeholder="How does it look and feel? Would you gift it?" value={comment} onChange={(e) => setComment(e.target.value)} />
              </label>
              <div className={styles.actions}>
                <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setReview(null)}>Cancel</button>
                <button type="submit" className={styles.btn} disabled={submittingReview}>
                  <Send size={14} /> {submittingReview ? 'Posting…' : 'Post review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}