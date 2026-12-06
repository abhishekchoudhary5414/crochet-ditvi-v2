'use client';

import {
  Suspense,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Heart,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import BreadcrumbNav from '@/components/common/BreadcrumbNav';
import styles from './TrackOrder.module.css';

/* ---------- static data (created once, never re-allocated) ---------- */

interface Order {
  orderNumber: string;
  shippingStatus?: string;
  paymentStatus?: string;
  trackingCourier?: string;
  trackingNumber?: string;
  createdAt?: string;
}

const STEPS = [
  {
    title: 'Order confirmed',
    short: 'Your order is in and we’re getting it ready.',
    detail:
      'Every Ditvi piece is made by hand, so this step covers final finishing, stitch checks and a quality review before packing.',
    Icon: ClipboardCheck,
  },
  {
    title: 'Packed with care',
    short: 'Wrapped in tissue with a thank-you note.',
    detail:
      'Your piece is folded, wrapped in tissue paper and sealed in a protective pouch with washing and storage tips.',
    Icon: Package,
  },
  {
    title: 'On the way',
    short: 'Handed over to the courier.',
    detail:
      'The courier has picked up your parcel. Use the tracking number to follow it on the courier’s website or app.',
    Icon: Truck,
  },
  {
    title: 'Delivered',
    short: 'Arrived at your doorstep.',
    detail:
      'Your crochet order has arrived. Wash gently and dry flat to keep every stitch in shape.',
    Icon: MapPin,
  },
] as const;

const STATE_LABEL = { done: 'Completed', current: 'In progress', todo: 'Up next' } as const;

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function stepIndexFor(status: string) {
  if (status === 'PACKED') return 1;
  if (status === 'SHIPPED' || status === 'OUT_FOR_DELIVERY' || status === 'DISPATCHED') return 2;
  if (status === 'DELIVERED') return 3;
  return 0;
}

/* ---------- decorative background (rendered once, memoised) ---------- */

const Background = memo(function Background() {
  return (
    <svg
      className={styles.bg}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <symbol id="dc-yarn" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" />
          <path d="M14 38c22 8 50 8 72 0M10 54c24 10 56 10 80 0M22 74c18 6 38 6 56 0M34 14c-8 24-8 48 0 72M62 12c8 26 8 50 0 74" />
          <path d="M84 72c8 6 10 14 4 20" />
        </symbol>
        <symbol id="dc-granny" viewBox="0 0 100 100">
          <rect x="6" y="6" width="88" height="88" rx="10" />
          <rect x="24" y="24" width="52" height="52" rx="6" />
          <circle cx="50" cy="50" r="10" />
          <path d="M6 50h18M76 50h18M50 6v18M50 76v18" />
        </symbol>
        <symbol id="dc-hook" viewBox="0 0 120 40">
          <rect x="4" y="15" width="34" height="10" rx="5" />
          <path d="M38 20h70c8 0 12-3 12-8" />
        </symbol>
        <symbol id="dc-chain" viewBox="0 0 160 40">
          <ellipse cx="20" cy="20" rx="16" ry="9" />
          <ellipse cx="50" cy="20" rx="16" ry="9" />
          <ellipse cx="80" cy="20" rx="16" ry="9" />
          <ellipse cx="110" cy="20" rx="16" ry="9" />
          <ellipse cx="140" cy="20" rx="16" ry="9" />
        </symbol>
        <symbol id="dc-heart" viewBox="0 0 100 100">
          <path d="M50 86C20 62 10 44 10 30a20 20 0 0 1 40-6 20 20 0 0 1 40 6c0 14-10 32-40 56z" />
        </symbol>
      </defs>

      <path
        className={styles.thread}
        d="M-20 520C160 420 260 640 460 560S760 420 900 520s220 180 340 80"
      />

      <use href="#dc-yarn" x="40" y="70" width="140" height="140" className={`${styles.shape} ${styles.toneA} ${styles.drift}`} />
      <use href="#dc-granny" x="1030" y="50" width="110" height="110" className={`${styles.shape} ${styles.toneB} ${styles.driftSlow}`} />
      <use href="#dc-hook" x="880" y="640" width="220" height="73" className={`${styles.shape} ${styles.toneA} ${styles.drift}`} />
      <use href="#dc-chain" x="60" y="650" width="200" height="50" className={`${styles.shape} ${styles.toneB} ${styles.hideSm}`} />
      <use href="#dc-yarn" x="1010" y="360" width="90" height="90" className={`${styles.shape} ${styles.toneB} ${styles.driftSlow} ${styles.hideSm}`} />
      <use href="#dc-heart" x="560" y="700" width="50" height="50" className={`${styles.shape} ${styles.toneA} ${styles.drift} ${styles.hideSm}`} />
      <use href="#dc-granny" x="300" y="30" width="70" height="70" className={`${styles.shape} ${styles.toneA} ${styles.driftSlow} ${styles.hideSm}`} />
    </svg>
  );
});

/* ---------- small copy-to-clipboard button ---------- */

const CopyButton = memo(function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1800);
    } catch {
      /* clipboard unavailable – ignore */
    }
  }, [value]);

  return (
    <button
      type="button"
      className={styles.copy}
      onClick={onClick}
      aria-label={done ? 'Copied' : `Copy ${label}`}
      title={done ? 'Copied' : `Copy ${label}`}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
});

/* ---------- page ---------- */

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get('orderNumber') || '';

  const [orderQuery, setOrderQuery] = useState(initialOrder);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const mountedRef = useRef(true);
  const requestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, []);

  const loadOrder = useCallback(
    async (value: string) => {
      const orderNumber = value.trim();
      if (!orderNumber) return;

      const requestId = ++requestRef.current;

      setLoading(true);
      setError('');
      setOrder(null);
      setSelected(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8_000);

      try {
        const res = await fetch(
          `/api/orders/status?orderNumber=${encodeURIComponent(orderNumber)}`,
          { signal: controller.signal, cache: 'no-store' }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'We couldn’t find an order with that number.');
        if (!mountedRef.current || requestRef.current !== requestId) return;
        setOrder(data.order);
      } catch (err) {
        if (!mountedRef.current || requestRef.current !== requestId) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('The tracking request timed out. Please try again.');
        } else {
          setError((err as Error).message || 'We couldn’t find an order with that number.');
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (mountedRef.current && requestRef.current === requestId) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let target = initialOrder;
    if (!target && typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('ditvi-crochet_track_order_num');
      if (stored) {
        target = stored;
        sessionStorage.removeItem('ditvi-crochet_track_order_num');
      }
    }
    if (target) {
      setOrderQuery(target);
      loadOrder(target);
      if (typeof window !== 'undefined' && window.location.search) {
        window.history.replaceState({}, '', '/track-order');
      }
    }
  }, [initialOrder, loadOrder]);

  const handleSearch = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      loadOrder(orderQuery);
    },
    [loadOrder, orderQuery]
  );

  const view = useMemo(() => {
    if (!order) return null;
    const ship = String(order.shippingStatus ?? '').toUpperCase();
    const pay = String(order.paymentStatus ?? '').toUpperCase();
    const refunded = ship === 'REFUNDED' || pay === 'REFUNDED';
    const cancelled = !refunded && (ship === 'CANCELLED' || pay === 'CANCELLED');
    const delivered = !refunded && !cancelled && ship === 'DELIVERED';
    const stopped = refunded || cancelled;
    const index = stopped ? 0 : stepIndexFor(ship);
    const created = order.createdAt ? new Date(order.createdAt) : null;
    return {
      refunded,
      cancelled,
      delivered,
      stopped,
      index,
      pay,
      label: String(order.shippingStatus ?? 'Processing').replace(/_/g, ' '),
      date: created && !isNaN(created.getTime()) ? dateFmt.format(created) : '—',
    };
  }, [order]);

  const stepState = (i: number): 'done' | 'current' | 'todo' => {
    if (!view) return 'todo';
    if (view.stopped) return i === 0 ? 'done' : 'todo';
    if (view.delivered || i < view.index) return 'done';
    return i === view.index ? 'current' : 'todo';
  };

  const activeStep = selected ?? view?.index ?? 0;
  const detail = STEPS[activeStep];
  const detailState = STATE_LABEL[stepState(activeStep)];

  const badgeTone = view?.refunded ? 'warn' : view?.cancelled ? 'danger' : view?.delivered ? 'success' : 'brand';
  const payTone = view?.refunded ? 'warn' : view?.cancelled ? 'danger' : view?.pay === 'PAID' ? 'success' : 'brand';

  return (
    <div className={styles.page}>
      <Background />
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <BreadcrumbNav items={[{ label: 'Track Order' }]} showBackButton backLabel="Back" />

        <header className={styles.heading}>
          <div>
            <p className={styles.pill}>
              <Sparkles size={14} />
              <span>Ditvi Crochet</span>
            </p>
            <h1>Track your crochet order</h1>
            <p className={styles.sub}>Enter your order number to see where your handmade piece is right now.</p>
          </div>
          <Link href="/account" className={styles.back}>
            <ArrowLeft size={15} />
            <span>My orders</span>
          </Link>
        </header>

        <form className={styles.searchCard} onSubmit={handleSearch}>
          <label htmlFor="tracking-order">Order number</label>
          <div className={styles.searchRow}>
            <div className={styles.inputWrap}>
              <Search size={18} />
              <input
                id="tracking-order"
                className={styles.searchInput}
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="e.g. Ditvi Crochet-IN-333997-592"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <button className={styles.searchButton} type="submit" disabled={loading || !orderQuery.trim()}>
              {loading ? <Loader2 size={17} className={styles.spin} /> : <Search size={17} />}
              <span>{loading ? 'Searching' : 'Track order'}</span>
            </button>
          </div>
        </form>

        <div aria-live="polite">
          {loading ? (
            <section className={styles.state}>
              <span className={styles.stateIcon}>
                <Loader2 size={34} className={styles.spin} />
              </span>
              <h2>Finding your order…</h2>
              <p>Checking the latest status of your parcel.</p>
            </section>
          ) : error ? (
            <section className={`${styles.state} ${styles.stateError}`}>
              <span className={styles.stateIcon}>
                <AlertCircle size={34} />
              </span>
              <h2>We couldn’t find that order</h2>
              <p>
                {error} Check the number in your confirmation email and try again.
              </p>
              <button type="button" className={styles.retry} onClick={() => loadOrder(orderQuery)}>
                <RotateCcw size={15} />
                <span>Try again</span>
              </button>
            </section>
          ) : order && view ? (
            <div className={styles.contentGrid}>
              <section className={styles.timelineCard}>
                <div className={styles.cardHeader}>
                  <h2>Order journey</h2>
                  <span className={`${styles.badge} ${styles[badgeTone]}`}>
                    {view.refunded ? (
                      <RotateCcw size={13} />
                    ) : view.cancelled ? (
                      <XCircle size={13} />
                    ) : view.delivered ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <Truck size={13} />
                    )}
                    {view.refunded ? 'Refunded' : view.cancelled ? 'Cancelled' : view.delivered ? 'Delivered' : view.label}
                  </span>
                </div>

                {view.refunded && (
                  <div className={`${styles.banner} ${styles.warn}`}>
                    <span className={styles.bannerIcon}>
                      <RotateCcw size={20} />
                    </span>
                    <div>
                      <h3>Refund processed</h3>
                      <p>
                        Your return is complete and the full amount is going back to your original payment method.
                        Banks usually take 3–5 business days to show it.
                      </p>
                    </div>
                  </div>
                )}

                {view.cancelled && (
                  <div className={`${styles.banner} ${styles.danger}`}>
                    <span className={styles.bannerIcon}>
                      <XCircle size={20} />
                    </span>
                    <div>
                      <h3>Order cancelled</h3>
                      <p>
                        This order was cancelled before it shipped and any pending payment has been released. You can
                        place a new order from the shop anytime.
                      </p>
                    </div>
                  </div>
                )}

                <ol className={styles.timeline} data-muted={view.stopped || undefined}>
                  {STEPS.map(({ title, short, Icon }, i) => {
                    const state = stepState(i);
                    return (
                      <li key={title} className={styles.stepItem} data-state={state}>
                        <button
                          type="button"
                          className={styles.step}
                          data-state={state}
                          data-selected={activeStep === i || undefined}
                          aria-expanded={activeStep === i}
                          aria-controls="step-detail"
                          onClick={() => setSelected(i)}
                        >
                          <span className={styles.stepIcon}>
                            <Icon size={20} />
                          </span>
                          <span className={styles.stepText}>
                            <strong>{title}</strong>
                            <small>{short}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div id="step-detail" className={styles.detail}>
                  <div className={styles.detailHead}>
                    <h3>{detail.title}</h3>
                    <span className={styles.detailState}>{detailState}</span>
                  </div>
                  <p>{detail.detail}</p>
                </div>
              </section>

              <aside className={styles.summaryCard}>
                <h2>Parcel details</h2>
                <dl className={styles.rows}>
                  <div className={styles.row}>
                    <dt>Order number</dt>
                    <dd className={styles.mono}>
                      #{order.orderNumber}
                      <CopyButton value={order.orderNumber} label="order number" />
                    </dd>
                  </div>
                  <div className={styles.row}>
                    <dt>Courier</dt>
                    <dd>{order.trackingCourier || 'Assigned at dispatch'}</dd>
                  </div>
                  <div className={styles.row}>
                    <dt>Tracking number</dt>
                    <dd className={order.trackingNumber ? styles.mono : undefined}>
                      {order.trackingNumber ? (
                        <>
                          {order.trackingNumber}
                          <CopyButton value={order.trackingNumber} label="tracking number" />
                        </>
                      ) : (
                        'Added once shipped'
                      )}
                    </dd>
                  </div>
                  <div className={styles.row}>
                    <dt>Payment</dt>
                    <dd>
                      <span className={`${styles.chip} ${styles[payTone]}`}>{order.paymentStatus || '—'}</span>
                    </dd>
                  </div>
                  <div className={styles.row}>
                    <dt>Ordered on</dt>
                    <dd>{view.date}</dd>
                  </div>
                </dl>
              </aside>

              <div className={styles.actionCard}>
                <div>
                  <Link href="/account">
                    <span>View all my orders</span>
                    <ArrowRight size={16} />
                  </Link>
                  <p>Tracking updates are emailed to the address on your order.</p>
                </div>
                <div className={styles.made}>
                  <Heart size={16} />
                  <span>Handmade with care</span>
                </div>
              </div>
            </div>
          ) : (
            <section className={styles.state}>
              <span className={styles.stateIcon}>
                <Package size={34} />
              </span>
              <h2>Enter your order number</h2>
              <p>You’ll find it in your order confirmation email, or under My orders in your account.</p>
            </section>
          )}
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className={styles.page} />}>
      <TrackOrderContent />
    </Suspense>
  );
}