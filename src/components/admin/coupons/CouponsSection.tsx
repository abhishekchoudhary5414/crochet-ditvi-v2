'use client';

import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Gift,
  PauseCircle,
  Percent,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import { formatINR } from '@/lib/india-localization';
import styles from './CouponsSection.module.css';

/* ───────────────────────── Types ───────────────────────── */

interface Coupon {
  id: string;
  code: string;
  discountPct: number | string;
  minOrderValue: number | string;
  maxDiscount?: number | string | null;
  isActive: boolean;
}

interface NewCoupon {
  code: string;
  discountPct: string;
  minOrderValue: string;
  maxDiscount: string;
  isActive: boolean;
}

interface CouponsSectionProps {
  coupons: any[];
  loadingCoupons: boolean;
  onRefresh: () => void;
  onCreateCoupon: (e: React.FormEvent) => void;
  onToggleCoupon: (coupon: any) => void;
  onDeleteCoupon: (coupon: any) => void;
  showCouponForm: boolean;
  setShowCouponForm: React.Dispatch<React.SetStateAction<boolean>>;
  savingCoupon: boolean;
  newCoupon: NewCoupon;
  setNewCoupon: React.Dispatch<React.SetStateAction<any>>;
}

type Filter = 'all' | 'active' | 'paused';

/* ─────────────── Module-level constants ─────────────── */

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All coupons' },
  { id: 'active', label: 'Live' },
  { id: 'paused', label: 'Paused' },
];

const PREDICATES: Record<Filter, (c: Coupon) => boolean> = {
  all: () => true,
  active: (c) => c.isActive,
  paused: (c) => !c.isActive,
};

const QUICK_DISCOUNTS = ['5', '10', '15', '20', '25'];
const EXPORT_HEADERS = ['Coupon Code', 'Discount (%)', 'Min Order (INR)', 'Max Discount (INR)', 'Status'];
const SKELETON_CARDS = [0, 1, 2];

const inr = (value: number | string | null | undefined) => formatINR(Number(value) || 0);

function paginate<T>(items: T[], page: number, size: number | 'all') {
  const max = size === 'all' ? 1 : Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, max);
  return {
    page: current,
    items: size === 'all' ? items : items.slice((current - 1) * size, current * size),
  };
}

/* ───────────────────────── Coupon card ───────────────────────── */

interface CardProps {
  coupon: Coupon;
  confirming: boolean;
  onToggle: (coupon: Coupon) => void;
  onAskDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (coupon: Coupon) => void;
}

const CouponCard = memo(function CouponCard({
  coupon: c,
  confirming,
  onToggle,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: CardProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(c.code);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable – ignore */
    }
  }, [c.code]);

  const hasCap = Boolean(Number(c.maxDiscount));

  return (
    <li className={`${styles.ticket} ${c.isActive ? '' : styles.ticketOff}`}>
      <div className={styles.ticketTop}>
        <div className={styles.discount}>
          <span className={styles.discountNum}>{c.discountPct}%</span>
          <span className={styles.discountText}>off</span>
        </div>
        <span className={`${styles.statusChip} ${c.isActive ? styles.chipLive : styles.chipPaused}`}>
          {c.isActive ? 'Live' : 'Paused'}
        </span>
      </div>

      <div className={styles.perforation} aria-hidden="true" />

      <div className={styles.ticketBody}>
        <div className={styles.codeRow}>
          <span className={styles.code}>{c.code}</span>
          <button
            type="button"
            className={styles.copyBtn}
            onClick={copyCode}
            aria-label={`Copy code ${c.code}`}
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <ul className={styles.facts}>
          <li>
            <ShoppingBag size={14} className={styles.factIcon} aria-hidden="true" />
            <span>
              Orders from <strong>{inr(c.minOrderValue)}</strong>
            </span>
          </li>
          <li>
            <Percent size={14} className={styles.factIcon} aria-hidden="true" />
            <span>{hasCap ? <>Saves up to <strong>{inr(c.maxDiscount)}</strong></> : 'No cap on the discount'}</span>
          </li>
        </ul>
      </div>

      <div className={styles.ticketFoot}>
        {confirming ? (
          <>
            <span className={styles.confirmText}>Delete this coupon?</span>
            <div className={styles.footActions}>
              <button type="button" className={styles.keepBtn} onClick={onCancelDelete}>
                Keep
              </button>
              <button type="button" className={styles.deleteSolid} onClick={() => onConfirmDelete(c)}>
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              role="switch"
              aria-checked={c.isActive}
              className={styles.switchBtn}
              onClick={() => onToggle(c)}
              aria-label={`${c.isActive ? 'Pause' : 'Activate'} coupon ${c.code}`}
            >
              <span className={`${styles.track} ${c.isActive ? styles.trackOn : ''}`}>
                <span className={styles.thumb} />
              </span>
              <span className={styles.switchLabel}>{c.isActive ? 'Live at checkout' : 'Paused'}</span>
            </button>
            <button
              type="button"
              className={styles.deleteBtn}
              onClick={() => onAskDelete(c.id)}
              aria-label={`Delete coupon ${c.code}`}
              title="Delete coupon"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </li>
  );
});

function SkeletonCard() {
  return (
    <li className={styles.ticket} aria-hidden="true">
      <div className={styles.ticketTop}>
        <div className={`${styles.skel} ${styles.skelBig}`} />
      </div>
      <div className={styles.perforation} />
      <div className={styles.ticketBody}>
        <div className={`${styles.skel} ${styles.skelBar}`} />
        <div className={`${styles.skel} ${styles.skelLine}`} />
        <div className={`${styles.skel} ${styles.skelLineShort}`} />
      </div>
    </li>
  );
}

/* ───────────────────────── Main component ───────────────────────── */

export default function CouponsSection({
  coupons,
  loadingCoupons,
  onRefresh,
  onCreateCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  showCouponForm,
  setShowCouponForm,
  savingCoupon,
  newCoupon,
  setNewCoupon,
}: CouponsSectionProps) {
  const uid = useId();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [filter, setFilter] = useState<Filter>('all');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  const list = coupons as Coupon[];

  /* One pass for every stat */
  const stats = useMemo(() => {
    let active = 0;
    let best = 0;
    for (const c of list) {
      if (c.isActive) active += 1;
      const pct = Number(c.discountPct) || 0;
      if (pct > best) best = pct;
    }
    return { total: list.length, active, paused: list.length - active, best };
  }, [list]);

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const test = PREDICATES[filter];
    return list.filter((c) => test(c) && (!q || c.code.toLowerCase().includes(q)));
  }, [list, deferredSearch, filter]);

  const paged = useMemo(() => paginate(filtered, currentPage, pageSize), [filtered, currentPage, pageSize]);

  /* Handlers (stable so memoized cards don't re-render) */
  const handleToggle = useCallback((c: Coupon) => onToggleCoupon(c), [onToggleCoupon]);
  const handleAskDelete = useCallback((id: string) => setConfirmId(id), []);
  const handleCancelDelete = useCallback(() => setConfirmId(null), []);
  const handleConfirmDelete = useCallback(
    (c: Coupon) => {
      setConfirmId(null);
      onDeleteCoupon(c);
    },
    [onDeleteCoupon]
  );

  const setField = useCallback(
    <K extends keyof NewCoupon>(key: K, value: NewCoupon[K]) =>
      setNewCoupon((prev: NewCoupon) => ({ ...prev, [key]: value })),
    [setNewCoupon]
  );

  const exportRows = useCallback(
    () =>
      filtered.map((c) => [
        c.code,
        `${c.discountPct}%`,
        c.minOrderValue,
        c.maxDiscount || 'No Cap',
        c.isActive ? 'Active' : 'Inactive',
      ]),
    [filtered]
  );

  const handleExportCsv = useCallback(
    () => exportToCsv(EXPORT_HEADERS, exportRows(), 'ditvi-crochet-coupons.csv'),
    [exportRows]
  );

  const handleExportExcel = useCallback(
    () => exportToExcel(EXPORT_HEADERS, exportRows(), 'ditvi-crochet-coupons.xls'),
    [exportRows]
  );

  const showSkeleton = loadingCoupons && list.length === 0;
  const previewPct = Number(newCoupon.discountPct) || 0;
  const previewCap = Number(newCoupon.maxDiscount) || 0;

  const stat = [
    { label: 'All coupons', value: String(stats.total), note: 'Created so far', Icon: Ticket, tone: styles.toneBrand },
    { label: 'Live at checkout', value: String(stats.active), note: 'Ready to use', Icon: CheckCircle2, tone: styles.toneSuccess },
    { label: 'Paused', value: String(stats.paused), note: 'Switched off for now', Icon: PauseCircle, tone: styles.toneWarning },
    { label: 'Biggest offer', value: `${stats.best}%`, note: 'Highest discount', Icon: Percent, tone: styles.toneInfo },
  ];

  return (
    <section className={styles.container} aria-labelledby={`${uid}-title`}>
      {/* Banner */}
      <header className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>
              <Ticket size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 id={`${uid}-title`} className={styles.title}>
                Coupons &amp; offers
              </h2>
              <p className={styles.subtitle}>
                Percentage-off codes for Ditvi Crochet orders, with a minimum cart value and an optional cap.
              </p>
            </div>
          </div>

          <div className={styles.bannerActions}>
            <button type="button" className={styles.bannerBtn} onClick={handleExportCsv} title="Download as CSV">
              <Download size={14} aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button type="button" className={styles.bannerBtn} onClick={handleExportExcel} title="Download as Excel">
              <FileSpreadsheet size={14} aria-hidden="true" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              className={styles.bannerBtn}
              onClick={onRefresh}
              disabled={loadingCoupons}
              title="Reload coupons"
            >
              <RefreshCw size={14} className={loadingCoupons ? styles.spin : ''} aria-hidden="true" />
              <span>{loadingCoupons ? 'Syncing…' : 'Sync'}</span>
            </button>
            <button
              type="button"
              className={`${styles.bannerBtn} ${styles.bannerPrimary}`}
              onClick={() => setShowCouponForm((v) => !v)}
              aria-expanded={showCouponForm}
            >
              {showCouponForm ? <X size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
              <span>{showCouponForm ? 'Close' : 'New coupon'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className={styles.stats}>
        {stat.map(({ label, value, note, Icon, tone }) => (
          <div key={label} className={styles.stat}>
            <span className={`${styles.statIcon} ${tone}`}>
              <Icon size={20} aria-hidden="true" />
            </span>
            <div className={styles.statText}>
              <span className={styles.statLabel}>{label}</span>
              <span className={styles.statValue}>{showSkeleton ? '—' : value}</span>
              <span className={styles.statNote}>{note}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Create form with live preview */}
      {showCouponForm && (
        <form onSubmit={onCreateCoupon} className={styles.formCard}>
          <div className={styles.formHeader}>
            <Gift size={20} className={styles.iconPrimary} aria-hidden="true" />
            <h3 className={styles.formTitle}>Create a coupon</h3>
          </div>

          <div className={styles.formLayout}>
            <div className={styles.formFields}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor={`${uid}-code`}>
                  Coupon code
                </label>
                <input
                  id={`${uid}-code`}
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="e.g. YARN15"
                  value={newCoupon.code}
                  onChange={(e) => setField('code', e.target.value.toUpperCase().replace(/\s/g, ''))}
                  className={`${styles.input} ${styles.codeInput}`}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor={`${uid}-pct`}>
                  Discount (%)
                </label>
                <input
                  id={`${uid}-pct`}
                  type="number"
                  required
                  min={1}
                  max={90}
                  inputMode="numeric"
                  value={newCoupon.discountPct}
                  onChange={(e) => setField('discountPct', e.target.value)}
                  className={styles.input}
                />
                <div className={styles.quick} role="group" aria-label="Quick discount picks">
                  {QUICK_DISCOUNTS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={`${styles.quickChip} ${newCoupon.discountPct === pct ? styles.quickActive : ''}`}
                      aria-pressed={newCoupon.discountPct === pct}
                      onClick={() => setField('discountPct', pct)}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor={`${uid}-min`}>
                  Minimum order (₹)
                </label>
                <input
                  id={`${uid}-min`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={newCoupon.minOrderValue}
                  onChange={(e) => setField('minOrderValue', e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor={`${uid}-max`}>
                  Maximum discount (₹, optional)
                </label>
                <input
                  id={`${uid}-max`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="No cap"
                  value={newCoupon.maxDiscount}
                  onChange={(e) => setField('maxDiscount', e.target.value)}
                  className={styles.input}
                />
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={newCoupon.isActive}
                className={`${styles.switchBtn} ${styles.formSwitch}`}
                onClick={() => setField('isActive', !newCoupon.isActive)}
              >
                <span className={`${styles.track} ${newCoupon.isActive ? styles.trackOn : ''}`}>
                  <span className={styles.thumb} />
                </span>
                <span className={styles.switchLabel}>
                  {newCoupon.isActive ? 'Go live right away' : 'Save as paused'}
                </span>
              </button>
            </div>

            <div className={styles.previewWrap} aria-hidden="true">
              <span className={styles.previewLabel}>Preview</span>
              <div className={styles.ticket}>
                <div className={styles.ticketTop}>
                  <div className={styles.discount}>
                    <span className={styles.discountNum}>{previewPct}%</span>
                    <span className={styles.discountText}>off</span>
                  </div>
                </div>
                <div className={styles.perforation} />
                <div className={styles.ticketBody}>
                  <div className={styles.codeRow}>
                    <span className={styles.code}>{newCoupon.code || 'YOURCODE'}</span>
                  </div>
                  <ul className={styles.facts}>
                    <li>
                      <ShoppingBag size={14} className={styles.factIcon} />
                      <span>
                        Orders from <strong>{inr(newCoupon.minOrderValue)}</strong>
                      </span>
                    </li>
                    <li>
                      <Percent size={14} className={styles.factIcon} />
                      <span>
                        {previewCap > 0 ? (
                          <>
                            Saves up to <strong>{inr(previewCap)}</strong>
                          </>
                        ) : (
                          'No cap on the discount'
                        )}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="button" className={styles.cancelBtn} onClick={() => setShowCouponForm(false)}>
              Cancel
            </button>
            <button type="submit" className={styles.saveBtn} disabled={savingCoupon}>
              <span>{savingCoupon ? 'Saving…' : 'Save coupon'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={16} className={styles.iconPrimary} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by coupon code"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Search coupons"
          />
        </label>

        <div className={styles.chips} role="group" aria-label="Filter coupons">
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
      </div>

      <p className={styles.meta} aria-live="polite">
        {showSkeleton ? 'Loading coupons…' : `${filtered.length} ${filtered.length === 1 ? 'coupon' : 'coupons'}`}
      </p>

      {/* Coupon grid */}
      {showSkeleton ? (
        <ul className={styles.grid}>
          {SKELETON_CARDS.map((n) => (
            <SkeletonCard key={n} />
          ))}
        </ul>
      ) : paged.items.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>
            <Ticket size={26} aria-hidden="true" />
          </span>
          <h3 className={styles.emptyTitle}>
            {list.length === 0 ? 'No coupons yet' : 'No coupons match'}
          </h3>
          <p>
            {list.length === 0
              ? 'Create a code to reward customers who love your amigurumi, blankets and wearables.'
              : 'Try a different code or filter.'}
          </p>
          {list.length === 0 && (
            <button type="button" className={styles.saveBtn} onClick={() => setShowCouponForm(true)}>
              <Plus size={15} aria-hidden="true" />
              <span>Create your first coupon</span>
            </button>
          )}
        </div>
      ) : (
        <ul className={`${styles.grid} ${loadingCoupons ? styles.dim : ''}`} aria-busy={loadingCoupons}>
          {paged.items.map((c) => (
            <CouponCard
              key={c.id}
              coupon={c}
              confirming={confirmId === c.id}
              onToggle={handleToggle}
              onAskDelete={handleAskDelete}
              onCancelDelete={handleCancelDelete}
              onConfirmDelete={handleConfirmDelete}
            />
          ))}
        </ul>
      )}

      <div className={styles.pagerCard}>
        <TablePagination
          totalItems={filtered.length}
          pageSize={pageSize}
          currentPage={paged.page}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size: number | 'all') => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          onExportCSV={handleExportCsv}
          onExportXLSX={handleExportExcel}
        />
      </div>
    </section>
  );
}