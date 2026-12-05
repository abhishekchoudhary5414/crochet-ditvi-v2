'use client';

import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  Heart,
  Mail,
  MapPin,
  PackageOpen,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCSV, exportToXLSX } from '@/lib/export-utils';
import styles from './CustomersSection.module.css';

/* ───────────────────────── Types ───────────────────────── */

interface CustomerOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  paymentStatus: string;
  shippingStatus: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  phone: string;
  type: 'Registered Patron' | 'Guest Shopper';
  joinedAt: string;
  city: string;
  state: string;
  defaultAddress: string;
  totalOrders: number;
  totalSpent: number;
  paidAmount: number;
  pendingAmount: number;
  cancelledAmount: number;
  paidCount: number;
  pendingCount: number;
  cancelledCount: number;
  orders: CustomerOrder[];
}

export interface CustomerOverview {
  totalCustomers: number;
  registeredCount: number;
  guestCount: number;
  totalOrders: number;
  totalLifetimeSpend: number;
  totalPaidAmount: number;
  totalPendingAmount: number;
  totalCancelledAmount: number;
}

interface CustomersSectionProps {
  initialCustomers?: Customer[];
  initialOverview?: CustomerOverview | null;
}

type Filter = 'all' | 'registered' | 'guest' | 'pending' | 'cancelled';
type SortKey = 'newest' | 'spent' | 'orders' | 'name';

/* ─────────────── Module-level constants (created once) ─────────────── */

const inrFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const monthYearFormat = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' });
const dateFormat = new Intl.DateTimeFormat('en-IN');

const money = (n: number) => `₹${inrFormat.format(Math.round(n || 0))}`;

function formatDate(value: string, formatter: Intl.DateTimeFormat) {
  const t = new Date(value);
  return Number.isNaN(t.getTime()) ? '—' : formatter.format(t);
}

const TYPE_LABEL: Record<Customer['type'], string> = {
  'Registered Patron': 'Member',
  'Guest Shopper': 'Guest',
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All customers' },
  { id: 'registered', label: 'Members' },
  { id: 'guest', label: 'Guests' },
  { id: 'pending', label: 'Payment pending' },
  { id: 'cancelled', label: 'Has cancellations' },
];

const PREDICATES: Record<Filter, (c: Customer) => boolean> = {
  all: () => true,
  registered: (c) => c.type === 'Registered Patron',
  guest: (c) => c.type === 'Guest Shopper',
  pending: (c) => c.pendingAmount > 0,
  cancelled: (c) => c.cancelledAmount > 0,
};

const SORTERS: Record<SortKey, (a: Customer, b: Customer) => number> = {
  newest: (a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt),
  spent: (a, b) => b.totalSpent - a.totalSpent,
  orders: (a, b) => b.totalOrders - a.totalOrders,
  name: (a, b) => a.name.localeCompare(b.name),
};

const EXPORT_HEADERS = [
  'Customer Name',
  'Email',
  'Phone',
  'Type',
  'City',
  'Total Orders',
  'Paid Amount',
  'Pending Amount',
  'Cancelled Amount',
  'Joined Date',
];

const EXPORT_NAME = 'Ditvi_Crochet_Customers';
const AVATAR_TONES = ['avatarRose', 'avatarYarn', 'avatarSky'] as const;
const SKELETON_ROWS = [0, 1, 2];

const EMPTY_STATS: CustomerOverview = {
  totalCustomers: 0,
  registeredCount: 0,
  guestCount: 0,
  totalOrders: 0,
  totalLifetimeSpend: 0,
  totalPaidAmount: 0,
  totalPendingAmount: 0,
  totalCancelledAmount: 0,
};

/* ───────────────────────── Helpers ───────────────────────── */

function getInitials(name: string) {
  if (!name) return 'DC';
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function paymentTone(status: string) {
  const v = status.toLowerCase();
  if (/cancel|fail|refund/.test(v)) return 'chipDanger';
  if (/^(paid|success|completed|captured)$/.test(v)) return 'chipSuccess';
  return 'chipWarning';
}

function shippingTone(status: string) {
  const v = status.toLowerCase();
  if (/deliver/.test(v)) return 'chipSuccess';
  if (/cancel|return/.test(v)) return 'chipDanger';
  return 'chipInfo';
}

/* ───────────────────────── Small components ───────────────────────── */

const PaymentMix = memo(function PaymentMix({
  paid,
  pending,
  cancelled,
}: {
  paid: number;
  pending: number;
  cancelled: number;
}) {
  const total = paid + pending + cancelled;
  const paidPct = total > 0 ? (paid / total) * 100 : 0;
  const pendingPct = total > 0 ? (pending / total) * 100 : 0;
  const cancelledPct = total > 0 ? 100 - paidPct - pendingPct : 0;

  return (
    <div className={styles.mix}>
      <svg
        className={styles.mixBar}
        viewBox="0 0 100 3"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Payment split: ${Math.round(paidPct)}% paid, ${Math.round(pendingPct)}% pending, ${Math.round(cancelledPct)}% cancelled`}
      >
        <rect className={styles.mixPaid} x={0} y={0} width={paidPct} height={3} />
        <rect className={styles.mixPending} x={paidPct} y={0} width={pendingPct} height={3} />
        <rect
          className={styles.mixCancelled}
          x={paidPct + pendingPct}
          y={0}
          width={cancelledPct}
          height={3}
        />
      </svg>
      <ul className={styles.legend}>
        <li>
          <span className={`${styles.dot} ${styles.dotPaid}`} />
          Paid {money(paid)}
        </li>
        <li>
          <span className={`${styles.dot} ${styles.dotPending}`} />
          Pending {money(pending)}
        </li>
        <li>
          <span className={`${styles.dot} ${styles.dotCancelled}`} />
          Cancelled {money(cancelled)}
        </li>
      </ul>
    </div>
  );
});

function Amount({
  label,
  value,
  tone,
  area,
  Icon,
}: {
  label: string;
  value: number;
  tone: string;
  area: string;
  Icon: LucideIcon;
}) {
  return (
    <div className={`${styles.cellAmount} ${styles[area]}`} data-label={label}>
      {value > 0 ? (
        <span className={`${styles.amountBadge} ${styles[tone]}`}>
          <Icon size={13} aria-hidden="true" />
          {money(value)}
        </span>
      ) : (
        <span className={styles.amountZero}>₹0</span>
      )}
    </div>
  );
}

interface RowProps {
  customer: Customer;
  open: boolean;
  onToggle: (id: string) => void;
}

const CustomerRow = memo(function CustomerRow({ customer: c, open, onToggle }: RowProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(c.email);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable – ignore */
    }
  }, [c.email]);

  const tone = AVATAR_TONES[(c.name.charCodeAt(0) || 0) % AVATAR_TONES.length];
  const hasLocation = Boolean(c.city) && c.city !== 'Location Pending';
  const location = hasLocation ? `${c.city}${c.state ? `, ${c.state}` : ''}` : '';
  const TypeIcon = c.type === 'Registered Patron' ? ShieldCheck : User;
  const detailsId = `customer-details-${c.id}`;

  return (
    <li className={`${styles.row} ${open ? styles.rowOpen : ''}`}>
      <div className={styles.rowMain}>
        <div className={`${styles.cellCustomer} ${styles.customerCell}`}>
          <div className={`${styles.avatar} ${styles[tone]}`} aria-hidden="true">
            {getInitials(c.name)}
          </div>
          <div className={styles.customerMeta}>
            <span className={styles.name}>{c.name}</span>
            <span className={styles.sub}>Customer since {formatDate(c.joinedAt, monthYearFormat)}</span>
            <span className={styles.typeTag}>
              <TypeIcon size={11} aria-hidden="true" />
              {TYPE_LABEL[c.type]}
            </span>
          </div>
        </div>

        <div className={`${styles.cellContact} ${styles.contact}`}>
          <a className={styles.link} href={`mailto:${c.email}`}>
            <Mail size={13} className={styles.icon} aria-hidden="true" />
            <span className={styles.linkText}>{c.email}</span>
          </a>
          {c.phone && (
            <a className={styles.link} href={`tel:${c.phone}`}>
              <Phone size={13} className={styles.iconMuted} aria-hidden="true" />
              <span className={styles.linkText}>{c.phone}</span>
            </a>
          )}
          {hasLocation && (
            <span className={styles.link}>
              <MapPin size={13} className={styles.iconYarn} aria-hidden="true" />
              <span className={styles.linkText}>{location}</span>
            </span>
          )}
        </div>

        <div className={styles.cellOrders} data-label="Orders">
          <span className={styles.ordersPill}>
            <ShoppingBag size={14} aria-hidden="true" />
            {c.totalOrders} {c.totalOrders === 1 ? 'order' : 'orders'}
          </span>
        </div>

        <Amount label="Paid" value={c.paidAmount} tone="amountPaid" area="areaPaid" Icon={CheckCircle2} />
        <Amount label="Pending" value={c.pendingAmount} tone="amountPending" area="areaPending" Icon={Clock} />
        <Amount label="Cancelled" value={c.cancelledAmount} tone="amountCancelled" area="areaCancelled" Icon={XCircle} />

        <button
          type="button"
          className={styles.toggle}
          onClick={() => onToggle(c.id)}
          aria-expanded={open}
          aria-controls={detailsId}
          aria-label={`${open ? 'Hide' : 'Show'} orders for ${c.name}`}
        >
          <ChevronDown size={18} className={open ? styles.chevOpen : styles.chev} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div className={styles.details} id={detailsId}>
          <div className={styles.detailsTop}>
            <p className={styles.address}>
              <MapPin size={14} className={styles.iconYarn} aria-hidden="true" />
              <span>{c.defaultAddress || 'No saved delivery address yet'}</span>
            </p>
            <button type="button" className={styles.ghostBtn} onClick={copyEmail}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied ? 'Email copied' : 'Copy email'}</span>
            </button>
          </div>

          {c.orders && c.orders.length > 0 ? (
            <ul className={styles.orderList}>
              {c.orders.map((o) => (
                <li key={o.id} className={styles.order}>
                  <span className={styles.orderNum}>#{o.orderNumber}</span>
                  <span className={styles.orderDate}>{formatDate(o.createdAt, dateFormat)}</span>
                  <span className={`${styles.statusChip} ${styles[paymentTone(o.paymentStatus)]}`}>
                    {o.paymentStatus}
                  </span>
                  <span className={`${styles.statusChip} ${styles[shippingTone(o.shippingStatus)]}`}>
                    {o.shippingStatus}
                  </span>
                  <span className={styles.orderAmt}>{money(o.totalAmount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.noOrders}>No orders placed yet.</p>
          )}
        </div>
      )}
    </li>
  );
});

function SkeletonRow() {
  return (
    <li className={styles.row} aria-hidden="true">
      <div className={styles.rowMain}>
        <div className={`${styles.cellCustomer} ${styles.customerCell}`}>
          <div className={`${styles.skelAvatar} ${styles.skel}`} />
          <div className={styles.skelStack}>
            <div className={`${styles.skelLine} ${styles.skelLong} ${styles.skel}`} />
            <div className={`${styles.skelLine} ${styles.skelShort} ${styles.skel}`} />
          </div>
        </div>
        <div className={`${styles.cellContact} ${styles.skelStack}`}>
          <div className={`${styles.skelLine} ${styles.skelLong} ${styles.skel}`} />
          <div className={`${styles.skelLine} ${styles.skelShort} ${styles.skel}`} />
        </div>
        <div className={styles.cellOrders}>
          <div className={`${styles.skelPill} ${styles.skel}`} />
        </div>
        <div className={`${styles.cellAmount} ${styles.areaPaid}`}>
          <div className={`${styles.skelPill} ${styles.skel}`} />
        </div>
        <div className={`${styles.cellAmount} ${styles.areaPending}`}>
          <div className={`${styles.skelPill} ${styles.skel}`} />
        </div>
        <div className={`${styles.cellAmount} ${styles.areaCancelled}`}>
          <div className={`${styles.skelPill} ${styles.skel}`} />
        </div>
      </div>
    </li>
  );
}

/* ───────────────────────── Main component ───────────────────────── */

export default function CustomersSection({
  initialCustomers = [],
  initialOverview = null,
}: CustomersSectionProps) {
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [overview, setOverview] = useState<CustomerOverview | null>(initialOverview);
  const [loading, setLoading] = useState(initialCustomers.length === 0);
  const [hasError, setHasError] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [openId, setOpenId] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  const abortRef = useRef<AbortController | null>(null);
  const deferredQuery = useDeferredValue(searchQuery);

  const fetchCustomers = useCallback(async () => {
    if (abortRef.current && !abortRef.current.signal.aborted) {
      abortRef.current.abort(new DOMException('Superseded by a newer customers request', 'AbortError'));
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setHasError(false);
    try {
      const res = await fetch('/api/admin/customers', { signal: controller.signal });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      if (data.customers) setCustomers(data.customers);
      if (data.overview) setOverview(data.overview);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      console.error('Error fetching customers:', err);
      setHasError(true);
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
    return () => {
      if (abortRef.current && !abortRef.current.signal.aborted) {
        abortRef.current.abort(new DOMException('CustomersSection unmounted', 'AbortError'));
      }
      abortRef.current = null;
    };
  }, [fetchCustomers]);

  /* Pre-lowercased search index – rebuilt only when the data changes */
  const indexed = useMemo(
    () =>
      customers.map((c) => ({
        c,
        hay: `${c.name} ${c.email} ${c.phone} ${c.city} ${c.state}`.toLowerCase(),
      })),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const test = PREDICATES[filter];
    return indexed
      .filter(({ c, hay }) => test(c) && (!q || hay.includes(q)))
      .map(({ c }) => c)
      .sort(SORTERS[sortKey]);
  }, [indexed, deferredQuery, filter, sortKey]);

  const stats = useMemo<CustomerOverview>(() => {
    if (overview) return overview;
    return customers.reduce<CustomerOverview>(
      (acc, c) => {
        acc.totalCustomers += 1;
        if (c.type === 'Registered Patron') acc.registeredCount += 1;
        else acc.guestCount += 1;
        acc.totalOrders += c.totalOrders;
        acc.totalLifetimeSpend += c.totalSpent;
        acc.totalPaidAmount += c.paidAmount;
        acc.totalPendingAmount += c.pendingAmount;
        acc.totalCancelledAmount += c.cancelledAmount;
        return acc;
      },
      { ...EMPTY_STATS }
    );
  }, [overview, customers]);

  const showSkeleton = loading && customers.length === 0;

  const statCards = useMemo(
    () => [
      { label: 'Customers', value: String(stats.totalCustomers), Icon: Users, tone: 'toneBrand' },
      { label: 'Orders', value: String(stats.totalOrders), Icon: ShoppingBag, tone: 'toneInfo' },
      { label: 'Paid', value: money(stats.totalPaidAmount), Icon: CheckCircle2, tone: 'toneSuccess' },
      { label: 'Pending', value: money(stats.totalPendingAmount), Icon: Clock, tone: 'toneWarning' },
      { label: 'Cancelled', value: money(stats.totalCancelledAmount), Icon: XCircle, tone: 'toneDanger' },
    ],
    [stats]
  );

  /* Pagination – clamp so a refresh or filter never leaves an empty page */
  const totalItems = filteredCustomers.length;
  const maxPage = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(currentPage, maxPage);
  const pagedCustomers = useMemo(
    () =>
      pageSize === 'all'
        ? filteredCustomers
        : filteredCustomers.slice((page - 1) * pageSize, page * pageSize),
    [filteredCustomers, page, pageSize]
  );

  const handleToggle = useCallback((id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  }, []);

  const handlePageSize = useCallback((size: number | 'all') => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const buildExportRows = useCallback(
    () =>
      filteredCustomers.map((c) => [
        c.name,
        c.email,
        c.phone,
        TYPE_LABEL[c.type],
        c.city,
        c.totalOrders,
        c.paidAmount,
        c.pendingAmount,
        c.cancelledAmount,
        formatDate(c.joinedAt, dateFormat),
      ]),
    [filteredCustomers]
  );

  const handleExportCSV = useCallback(
    () => exportToCSV(EXPORT_NAME, EXPORT_HEADERS, buildExportRows()),
    [buildExportRows]
  );

  const handleExportXLSX = useCallback(
    () => exportToXLSX(EXPORT_NAME, EXPORT_HEADERS, buildExportRows()),
    [buildExportRows]
  );

  return (
    <section className={styles.container} aria-labelledby="customers-title">
      {/* Banner */}
      <header className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>
              <Heart size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 id="customers-title" className={styles.title}>
                Customers
              </h2>
              <p className={styles.subtitle}>
                Ditvi Crochet shoppers, their handmade orders and payment status.
              </p>
            </div>
          </div>

          <div className={styles.exportGroup}>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handleExportCSV}
              title="Download customers as CSV"
            >
              <Download size={14} aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handleExportXLSX}
              title="Download customers as Excel"
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        <PaymentMix
          paid={stats.totalPaidAmount}
          pending={stats.totalPendingAmount}
          cancelled={stats.totalCancelledAmount}
        />
      </header>

      {/* Stats */}
      <div className={styles.stats}>
        {statCards.map(({ label, value, Icon, tone }) => (
          <div key={label} className={styles.stat}>
            <span className={`${styles.statIcon} ${styles[tone]}`}>
              <Icon size={20} aria-hidden="true" />
            </span>
            <div className={styles.statText}>
              <span className={styles.statLabel}>{label}</span>
              <span className={styles.statValue}>{showSkeleton ? '—' : value}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar} role="search">
        <label className={styles.search}>
          <Search size={16} className={styles.icon} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by name, email, phone or city"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Search customers"
          />
        </label>

        <select
          className={styles.select}
          value={sortKey}
          onChange={(e) => {
            setSortKey(e.target.value as SortKey);
            setCurrentPage(1);
          }}
          aria-label="Sort customers"
        >
          <option value="newest">Newest first</option>
          <option value="spent">Highest spend</option>
          <option value="orders">Most orders</option>
          <option value="name">Name A–Z</option>
        </select>

        <button
          type="button"
          className={styles.refresh}
          onClick={fetchCustomers}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? styles.spin : ''} aria-hidden="true" />
          <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>

      <div className={styles.chips} role="group" aria-label="Filter customers">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`${styles.chip} ${filter === f.id ? styles.chipActive : ''}`}
            aria-pressed={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              setCurrentPage(1);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <p className={styles.meta} aria-live="polite">
        {showSkeleton
          ? 'Loading customers…'
          : `Showing ${totalItems} ${totalItems === 1 ? 'customer' : 'customers'}`}
      </p>

      {/* List */}
      <div className={styles.listCard}>
        <div className={styles.listHead} aria-hidden="true">
          <span className={styles.cellCustomer}>Customer</span>
          <span className={styles.cellContact}>Contact</span>
          <span className={styles.cellOrders}>Orders</span>
          <span className={styles.areaPaid}>Paid</span>
          <span className={styles.areaPending}>Pending</span>
          <span className={styles.areaCancelled}>Cancelled</span>
        </div>

        {showSkeleton ? (
          <ul className={styles.list}>
            {SKELETON_ROWS.map((n) => (
              <SkeletonRow key={n} />
            ))}
          </ul>
        ) : hasError && customers.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <AlertCircle size={26} aria-hidden="true" />
            </span>
            <h3 className={styles.emptyTitle}>We couldn’t load your customers</h3>
            <p>Check your connection and try again.</p>
            <button type="button" className={styles.refresh} onClick={fetchCustomers}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        ) : pagedCustomers.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <PackageOpen size={26} aria-hidden="true" />
            </span>
            <h3 className={styles.emptyTitle}>No customers found</h3>
            <p>Try a different name, city or filter.</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {pagedCustomers.map((c) => (
              <CustomerRow
                key={c.id}
                customer={c}
                open={openId === c.id}
                onToggle={handleToggle}
              />
            ))}
          </ul>
        )}

        <TablePagination
          totalItems={totalItems}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={handlePageSize}
          onExportCSV={handleExportCSV}
          onExportXLSX={handleExportXLSX}
        />
      </div>
    </section>
  );
}