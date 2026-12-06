'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  IndianRupee,
  MapPin,
  Package,
  PackageX,
  Printer,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  ShoppingBag,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { formatINR } from '@/lib/india-localization';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCSV, exportToXLSX } from '@/lib/export-utils';
import siteConfig from '@/data/site-config.json';
import styles from './OrdersSection.module.css';

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

interface OrderLineItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  wristSize?: string | null;
  product?: {
    id: string;
    name: string;
    slug: string;
    sku?: string;
    primaryImage?: string;
    beadSize?: string | null;
    primaryCrystal?: string | null;
  } | null;
}

interface OrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  flatBuilding?: string;
  streetArea?: string;
  landmark?: string | null;
  city: string;
  state: string;
  pinCode: string;
  addressLine1?: string;
  addressLine2?: string;
  shippingAddress?: any;
  billingAddress?: any;
  subtotal?: number;
  discountAmount?: number;
  couponCode?: string | null;
  shippingFee?: number;
  taxAmount?: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  shippingStatus: string;
  trackingNumber?: string | null;
  trackingCourier?: string | null;
  items?: OrderLineItem[];
  createdAt: string;
}

interface OrdersSectionProps {
  onRefreshOrders?: () => void;
  onRefundOrder?: (orderId: string, amount: number) => void;
  onUpdateStatus?: (orderId: string, shippingStatus: string, paymentStatus?: string) => Promise<void>;
  filterMode?: 'all' | 'returns';
}

interface Row {
  order: OrderItem;
  initials: string;
  dateShort: string;
  isPaid: boolean;
  isCancelled: boolean;
  isReturn: boolean;
  search: string;
}

const FALLBACK_IMAGE = '/images/ditvi-logo.png';
const SKELETON_ROWS = [1, 2, 3, 4];
const EXPORT_HEADERS = [
  'Order Number',
  'Date',
  'Customer Name',
  'Email',
  'Phone',
  'City',
  'PinCode',
  'Total Amount',
  'Payment Method',
  'Payment Status',
  'Shipping Status',
  'Tracking Number',
];

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All Orders' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'DISPATCHED', label: 'Dispatched' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'PAID', label: 'Paid' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'REFUNDED', label: 'Refunded' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const FULFILMENT_OPTIONS: { value: string; label: string }[] = [
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'PACKED', label: 'Packed' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REFUNDED', label: 'Refunded' },
];

const TRACKER_STEPS = ['Processing', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'];
const TRACKER_INDEX: Record<string, number> = {
  PROCESSING: 0,
  PACKED: 1,
  DISPATCHED: 2,
  SHIPPED: 2,
  OUT_FOR_DELIVERY: 3,
  DELIVERED: 4,
};

const SELECT_TONE: Record<string, string> = {
  DELIVERED: styles.selectSuccess,
  CANCELLED: styles.selectDanger,
  REFUNDED: styles.selectDanger,
  DISPATCHED: styles.selectInfo,
  SHIPPED: styles.selectInfo,
  OUT_FOR_DELIVERY: styles.selectInfo,
};

const toRow = (o: OrderItem): Row => {
  const isReturn = o.shippingStatus === 'REFUNDED' || o.shippingStatus === 'CANCELLED' || o.paymentStatus === 'REFUNDED';
  return {
    order: o,
    initials: o.customerName
      ? o.customerName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
      : 'DC',
    dateShort: new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    isPaid: o.paymentStatus === 'PAID',
    isCancelled: o.paymentStatus === 'CANCELLED' || o.shippingStatus === 'CANCELLED',
    isReturn,
    search: `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.customerPhone} ${o.city}`.toLowerCase(),
  };
};

const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (!img.src.includes(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
};

const addressLine = (o: OrderItem) => {
  const address = o.shippingAddress && typeof o.shippingAddress === 'object'
    ? o.shippingAddress
    : o.billingAddress && typeof o.billingAddress === 'object'
      ? o.billingAddress
      : {};

  return [
    o.flatBuilding,
    o.streetArea,
    o.addressLine1,
    o.addressLine2,
    address.addressLine1,
    address.address_line1,
    address.flatBuilding,
    address.addressLine2,
    address.address_line2,
    address.streetArea,
  ].filter((value, index, values): value is string =>
    typeof value === 'string' && value.trim().length > 0 && values.indexOf(value) === index
  ).join(', ');
};

const cityFromAddress = (o: OrderItem) => {
  const address = o.shippingAddress && typeof o.shippingAddress === 'object'
    ? o.shippingAddress
    : o.billingAddress && typeof o.billingAddress === 'object'
      ? o.billingAddress
      : {};
  return o.city || address.city || '';
};

const stateFromAddress = (o: OrderItem) => {
  const address = o.shippingAddress && typeof o.shippingAddress === 'object'
    ? o.shippingAddress
    : o.billingAddress && typeof o.billingAddress === 'object'
      ? o.billingAddress
      : {};
  return o.state || address.state || '';
};

const pinCodeFromAddress = (o: OrderItem) => {
  const address = o.shippingAddress && typeof o.shippingAddress === 'object'
    ? o.shippingAddress
    : o.billingAddress && typeof o.billingAddress === 'object'
      ? o.billingAddress
      : {};
  return o.pinCode || address.pinCode || address.pincode || address.pin_code || '';
};

/* ------------------------------------------------------------------ */
/* Memoised table row                                                  */
/* ------------------------------------------------------------------ */

interface OrderRowProps {
  row: Row;
  onStatusChange: (orderId: string, status: string) => void;
  onView: (order: OrderItem) => void;
  onLabel: (order: OrderItem) => void;
  onRefund?: (orderId: string, amount: number) => void;
}

const OrderRow = memo(function OrderRow({ row, onStatusChange, onView, onLabel, onRefund }: OrderRowProps) {
  const { order: o, initials, dateShort, isPaid, isCancelled } = row;
  const payClass = isPaid ? styles.paymentPaid : isCancelled ? styles.paymentCancelled : styles.paymentPending;
  const selectClass = `${styles.fulfillmentSelect} ${SELECT_TONE[o.shippingStatus] || ''}`;

  return (
    <tr>
      <td data-label="Order #">
        <div className={styles.orderNumberCell}>
          <span className={styles.orderNumber}>{o.orderNumber}</span>
          <span className={styles.orderDate}>{dateShort}</span>
        </div>
      </td>

      <td data-label="Customer">
        <div className={styles.customerCell}>
          <div className={styles.customerAvatar}>{initials}</div>
          <div className={styles.customerInfo}>
            <span className={styles.customerName}>{o.customerName}</span>
            <span className={styles.customerPhone}>{o.customerPhone}</span>
          </div>
        </div>
      </td>

      <td data-label="Destination">
        <div className={styles.locationCell}>
          <span className={styles.cityText}>{o.city}</span>
          <span className={styles.pinText}>PIN: {o.pinCode}</span>
        </div>
      </td>

      <td data-label="Amount">
        <span className={styles.amountCell}>{formatINR(o.totalAmount)}</span>
      </td>

      <td data-label="Payment">
        <span className={`${styles.paymentBadge} ${payClass}`}>
          {isPaid ? <CheckCircle2 size={12} /> : isCancelled ? <XCircle size={12} /> : <Clock size={12} />}
          <span>
            {o.paymentMethod} · {o.paymentStatus}
          </span>
        </span>
      </td>

      <td data-label="Fulfilment">
        <select
          value={o.shippingStatus}
          onChange={(e) => onStatusChange(o.id, e.target.value)}
          className={selectClass}
          aria-label={`Fulfilment status for ${o.orderNumber}`}
        >
          {FULFILMENT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </td>

      <td data-label="Actions" className={styles.cellActions}>
        <div className={styles.actionsGroup}>
          <button type="button" onClick={() => onView(o)} className={styles.iconActionBtn} title="View order details" aria-label={`View ${o.orderNumber}`}>
            <Eye size={15} />
          </button>
          <button type="button" onClick={() => onLabel(o)} className={styles.labelActionBtn} title="Print shipping label" aria-label={`Print label for ${o.orderNumber}`}>
            <Printer size={15} />
          </button>
          {isPaid && onRefund && (
            <button type="button" onClick={() => onRefund(o.id, o.totalAmount)} className={styles.refundBtn}>
              <RotateCcw size={12} />
              <span>Refund</span>
            </button>
          )}
        </div>
      </td>
    </tr>
  );
});

/* ------------------------------------------------------------------ */
/* Modals (mounted only while open)                                    */
/* ------------------------------------------------------------------ */

function useCloseOnEscape(onClose: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);
}

const Tracker = memo(function Tracker({ status }: { status: string }) {
  const stopped = status === 'CANCELLED' || status === 'REFUNDED';
  if (stopped) {
    return (
      <div className={styles.trackerStopped}>
        <PackageX size={16} />
        <span>This order is {status.toLowerCase()}</span>
      </div>
    );
  }
  const current = TRACKER_INDEX[status] ?? 0;
  return (
    <ol className={styles.tracker} aria-label="Order progress">
      {TRACKER_STEPS.map((label, i) => (
        <li
          key={label}
          className={i < current ? `${styles.step} ${styles.stepDone}` : i === current ? `${styles.step} ${styles.stepActive}` : styles.step}
        >
          <span className={styles.stepDot}>{i < current ? <Check size={12} /> : i + 1}</span>
          <span className={styles.stepLabel}>{label}</span>
        </li>
      ))}
    </ol>
  );
});

interface DetailModalProps {
  order: OrderItem;
  onClose: () => void;
  onPrintLabel: (order: OrderItem) => void;
}

const DetailModal = memo(function DetailModal({ order, onClose, onPrintLabel }: DetailModalProps) {
  useCloseOnEscape(onClose);
  const items = order.items || [];

  return (
    <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-label={`Order ${order.orderNumber}`} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleWrap}>
            <h3 className={styles.modalTitle}>Order · {order.orderNumber}</h3>
            <p className={styles.modalSubtitle}>
              Placed {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
              {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
          <button type="button" className={styles.modalCloseBtn} onClick={onClose} aria-label="Close order details">
            <X size={16} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <Tracker status={order.shippingStatus} />

          <div>
            <h4 className={styles.modalSectionTitle}>Handmade items ({items.length})</h4>
            {items.length === 0 ? (
              <div className={styles.detailBox}>No product line items recorded for this order.</div>
            ) : (
              <div className={styles.purchasedList}>
                {items.map((item) => (
                  <div key={item.id} className={styles.purchasedItemCard}>
                    <img
                      src={item.product?.primaryImage || FALLBACK_IMAGE}
                      alt={item.product?.name || 'Crochet item'}
                      className={styles.purchasedThumb}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={handleImgError}
                    />
                    <div className={styles.purchasedInfo}>
                      <div className={styles.purchasedName}>{item.product?.name || 'Crochet item'}</div>
                      <div className={styles.purchasedMeta}>
                        {item.product?.sku && <span>SKU: {item.product.sku}</span>}
                        {item.wristSize && <span>Size: {item.wristSize}</span>}
                        {item.product?.primaryCrystal && <span>Material: {item.product.primaryCrystal}</span>}
                      </div>
                    </div>
                    <div className={styles.purchasedPriceCol}>
                      <span className={styles.purchasedLineTotal}>{formatINR(item.price * item.quantity)}</span>
                      <span className={styles.purchasedUnitCalc}>
                        {item.quantity} × {formatINR(item.price)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.detailGrid}>
            <div className={styles.detailBox}>
              <h4 className={styles.modalSectionTitle}>
                <MapPin size={13} /> Customer &amp; delivery
              </h4>
              <strong>{order.customerName}</strong>
              <span>
                {order.customerPhone} · {order.customerEmail}
              </span>
              <span>{addressLine(order)}</span>
              {order.landmark && <span>Landmark: {order.landmark}</span>}
              <span>
                {cityFromAddress(order)}, {stateFromAddress(order)} — <strong>{pinCodeFromAddress(order)}</strong>
              </span>
              {order.trackingNumber && (
                <span className={styles.trackingLine}>
                  <Truck size={13} />
                  <span>
                    <strong>{order.trackingCourier || 'Shiprocket'}</strong> ({order.trackingNumber})
                  </span>
                </span>
              )}
            </div>

            <div className={styles.detailBox}>
              <h4 className={styles.modalSectionTitle}>
                <IndianRupee size={13} /> Payment breakdown
              </h4>
              <div className={styles.summaryRowLine}>
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal ?? order.totalAmount)}</span>
              </div>
              {(order.discountAmount ?? 0) > 0 && (
                <div className={styles.summaryRowLine}>
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-{formatINR(order.discountAmount || 0)}</span>
                </div>
              )}
              <div className={styles.summaryRowLine}>
                <span>Shipping</span>
                <span>{(order.shippingFee ?? 0) === 0 ? 'FREE' : formatINR(order.shippingFee || 0)}</span>
              </div>
              {(order.taxAmount ?? 0) > 0 && (
                <div className={styles.summaryRowLine}>
                  <span>GST / Tax</span>
                  <span>{formatINR(order.taxAmount || 0)}</span>
                </div>
              )}
              <div className={styles.summaryTotalLine}>
                <span>Total paid / payable</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={styles.secondaryBtn} onClick={onClose}>
            Close
          </button>
          <button type="button" className={styles.printBtn} onClick={() => onPrintLabel(order)}>
            <Printer size={15} />
            <span>Print Parcel Label</span>
          </button>
        </div>
      </div>
    </div>
  );
});

interface LabelModalProps {
  order: OrderItem;
  onClose: () => void;
}

const LabelModal = memo(function LabelModal({ order, onClose }: LabelModalProps) {
  useCloseOnEscape(onClose);
  const { brand, contact, socials } = siteConfig as any;

  return (
    <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-label="Parcel shipping label" onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleWrap}>
            <h3 className={styles.modalTitle}>Parcel Shipping Label</h3>
            <p className={styles.modalSubtitle}>Print and stick onto the parcel for {order.orderNumber}</p>
          </div>
          <button type="button" className={styles.modalCloseBtn} onClick={onClose} aria-label="Close shipping label">
            <X size={16} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <div id="printable-parcel-label" className={styles.labelSheet}>
            <div className={styles.labelTopBar}>
              <div className={styles.labelBrandBlock}>
                <img src={brand.logo} alt={brand.name} className={styles.labelLogo} />
                <div>
                  <div className={styles.labelBrandName}>{brand.name}</div>
                  <div className={styles.labelBrandSub}>{brand.subName}</div>
                </div>
              </div>
              <div className={styles.labelOrderMeta}>
                <span className={styles.labelOrderNum}>{order.orderNumber}</span>
                <span className={styles.labelPayBadge}>
                  {order.paymentMethod === 'COD' ? `COD · COLLECT ${formatINR(order.totalAmount)}` : 'PREPAID · DO NOT COLLECT'}
                </span>
              </div>
            </div>

            <div className={styles.labelAddressGrid}>
              <div className={styles.labelToBlock}>
                <span className={styles.labelBlockTag}>Deliver to</span>
                <div className={styles.labelRecipientName}>{order.customerName}</div>
                <div className={styles.labelAddressText}>{addressLine(order)}</div>
                {order.landmark && <div className={styles.labelAddressText}>Landmark: {order.landmark}</div>}
                <div className={styles.labelAddressText}>
                  {cityFromAddress(order)}, {stateFromAddress(order)}
                </div>
                <div className={styles.labelPinCode}>PIN: {pinCodeFromAddress(order)}</div>
                <div className={styles.labelAddressText}>
                  <strong>Phone:</strong> {order.customerPhone}
                </div>
              </div>

              <div className={styles.labelFromBlock}>
                <span className={styles.labelBlockTag}>From (return address)</span>
                <div className={styles.labelFromText}>
                  <strong>{contact.address.centerName}</strong>
                </div>
                <div className={styles.labelFromText}>{contact.address.street}</div>
                <div className={styles.labelFromText}>
                  {contact.address.city}, {contact.address.state} - <strong>{contact.address.pinCode}</strong>
                </div>
                <div className={styles.labelFromText}>{contact.address.country}</div>
                <div className={styles.labelFromText}>
                  <strong>Phone:</strong> {contact.phone}
                </div>
                <div className={styles.labelFromText}>
                  <strong>GSTIN:</strong> {brand.gstin}
                </div>
              </div>
            </div>

            <div className={styles.labelItemsSection}>
              <table className={styles.labelItemsTable}>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items || []).map((item) => (
                    <tr key={item.id}>
                      <td>{item.product?.name || 'Crochet item'}</td>
                      <td>{item.wristSize || 'Standard'}</td>
                      <td>{item.quantity}</td>
                      <td>{formatINR(item.price * item.quantity)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3}>
                      <strong>
                        Total ({order.paymentMethod}) · {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </strong>
                    </td>
                    <td>
                      <strong>{formatINR(order.totalAmount)}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className={styles.labelFooter}>
              <span>HANDMADE WITH LOVE · HANDLE WITH CARE</span>
              <span>{socials.website}</span>
            </div>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={styles.secondaryBtn} onClick={onClose}>
            Close
          </button>
          <button type="button" className={styles.printBtn} onClick={() => window.print()}>
            <Printer size={15} />
            <span>Print Label</span>
          </button>
        </div>
      </div>
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function OrdersSection({ onRefundOrder, onUpdateStatus, filterMode = 'all' }: OrdersSectionProps) {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);
  const [detailOrder, setDetailOrder] = useState<OrderItem | null>(null);
  const [labelOrder, setLabelOrder] = useState<OrderItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const deferredQuery = useDeferredValue(searchQuery);
  const abortRef = useRef<AbortController | null>(null);

  const loadOrders = useCallback(async () => {
    abortRef.current?.abort(new DOMException('Superseded by a newer orders request', 'AbortError'));
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/orders', { signal: controller.signal });
      if (res.ok) {
        const data = await res.json();
        if (data.orders) {
          const normalized = data.orders.map((order: any) => {
            const address = order.shippingAddress && typeof order.shippingAddress === 'object'
              ? order.shippingAddress
              : order.shipping_address && typeof order.shipping_address === 'object'
                ? order.shipping_address
                : {};
            const billing = order.billingAddress && typeof order.billingAddress === 'object'
              ? order.billingAddress
              : order.billing_address && typeof order.billing_address === 'object'
                ? order.billing_address
                : {};
            const source = Object.keys(address).length > 0 ? address : billing;

            return {
              ...order,
              shippingAddress: source,
              flatBuilding: order.flatBuilding ?? order.flatBuildingAddress ?? source.addressLine1 ?? source.address_line1 ?? source.flatBuilding ?? '',
              streetArea: order.streetArea ?? source.addressLine2 ?? source.address_line2 ?? source.streetArea ?? '',
              landmark: order.landmark ?? source.landmark ?? '',
              city: order.city ?? source.city ?? '',
              state: order.state ?? source.state ?? '',
              pinCode: order.pinCode ?? order.pincode ?? source.pinCode ?? source.pincode ?? source.pin_code ?? '',
            };
          });
          setOrders(normalized);
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') console.error('Error fetching orders:', err);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    return () => abortRef.current?.abort(new DOMException('OrdersSection unmounted', 'AbortError'));
  }, [loadOrders]);

  /* ---------- derived data (computed once per data change) ---------- */

  const rows = useMemo(() => orders.map(toRow), [orders]);
  const baseRows = useMemo(() => (filterMode === 'returns' ? rows.filter((r) => r.isReturn) : rows), [rows, filterMode]);

  const metrics = useMemo(() => {
    const m = { total: orders.length, paid: 0, pending: 0, refunded: 0, cancelled: 0 };
    for (const o of orders) {
      const amount = o.totalAmount || 0;
      if (o.paymentStatus === 'PAID') m.paid += amount;
      if (o.paymentStatus !== 'PAID' && o.paymentStatus !== 'CANCELLED' && o.paymentStatus !== 'REFUNDED') m.pending += amount;
      if (o.paymentStatus === 'REFUNDED' || o.shippingStatus === 'REFUNDED') m.refunded += amount;
      if (o.paymentStatus === 'CANCELLED' || o.shippingStatus === 'CANCELLED') m.cancelled += amount;
    }
    return m;
  }, [orders]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: baseRows.length };
    for (const r of baseRows) {
      const { shippingStatus, paymentStatus } = r.order;
      counts[shippingStatus] = (counts[shippingStatus] || 0) + 1;
      if (paymentStatus !== shippingStatus) counts[paymentStatus] = (counts[paymentStatus] || 0) + 1;
    }
    return counts;
  }, [baseRows]);

  const filteredRows = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return baseRows.filter((r) => {
      if (selectedStatus !== 'ALL' && r.order.shippingStatus !== selectedStatus && r.order.paymentStatus !== selectedStatus) return false;
      return !q || r.search.includes(q);
    });
  }, [baseRows, deferredQuery, selectedStatus]);

  const totalItems = filteredRows.length;
  const pageCount = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalItems / pageSize));
  const validPage = Math.min(currentPage, pageCount);

  const pagedRows = useMemo(
    () => (pageSize === 'all' ? filteredRows : filteredRows.slice((validPage - 1) * pageSize, validPage * pageSize)),
    [filteredRows, pageSize, validPage]
  );

  /* ---------- handlers ---------- */

  const handleStatusChange = useCallback(
    async (orderId: string, newStatus: string) => {
      setActionError(null);
      let previous: OrderItem | undefined;

      // Optimistic update
      setOrders((current) =>
        current.map((o) => {
          if (o.id !== orderId) return o;
          previous = o;
          return {
            ...o,
            shippingStatus: newStatus,
            paymentStatus: newStatus === 'CANCELLED' ? 'CANCELLED' : o.paymentStatus,
          };
        })
      );

      try {
        if (onUpdateStatus) {
          await onUpdateStatus(orderId, newStatus);
        } else {
          const res = await fetch('/api/admin/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId, shippingStatus: newStatus }),
          });
          if (!res.ok) throw new Error('Status update failed');
        }
      } catch (e) {
        // Roll back so the screen never shows a status that was not saved
        const prev = previous;
        if (prev) {
          setOrders((current) =>
            current.map((o) =>
              o.id === orderId ? { ...o, shippingStatus: prev.shippingStatus, paymentStatus: prev.paymentStatus } : o
            )
          );
        }
        setActionError('Could not update the order status. Please try again.');
        console.error(e);
      }
    },
    [onUpdateStatus]
  );

  const onSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  const onFilter = useCallback((key: string) => {
    setSelectedStatus(key);
    setCurrentPage(1);
  }, []);

  const onPageSizeChange = useCallback((size: number | 'all') => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const openDetail = useCallback((o: OrderItem) => setDetailOrder(o), []);
  const openLabel = useCallback((o: OrderItem) => setLabelOrder(o), []);
  const closeDetail = useCallback(() => setDetailOrder(null), []);
  const closeLabel = useCallback(() => setLabelOrder(null), []);
  const detailToLabel = useCallback((o: OrderItem) => {
    setDetailOrder(null);
    setLabelOrder(o);
  }, []);

  const exportRows = useCallback(
    () =>
      filteredRows.map(({ order: o }) => [
        o.orderNumber,
        new Date(o.createdAt).toLocaleDateString('en-IN'),
        o.customerName,
        o.customerEmail,
        o.customerPhone,
        o.city,
        o.pinCode,
        o.totalAmount,
        o.paymentMethod,
        o.paymentStatus,
        o.shippingStatus,
        o.trackingNumber || 'N/A',
      ]),
    [filteredRows]
  );

  const handleExportCSV = useCallback(() => exportToCSV('DitviCrochet_Orders_Report', EXPORT_HEADERS, exportRows()), [exportRows]);
  const handleExportXLSX = useCallback(() => exportToXLSX('DitviCrochet_Orders_Report', EXPORT_HEADERS, exportRows()), [exportRows]);

  const money = (n: number) => (loading ? '…' : formatINR(Math.round(n)));

  /* ---------- render ---------- */

  return (
    <div className={styles.container}>
      {/* Hero */}
      <header className={styles.bannerHeader}>
        <div className={styles.bannerTitleArea}>
          <span className={styles.tagline}>
            <Scissors size={14} />
            <span>Ditvi Crochet · Order Fulfilment</span>
          </span>
          <h2 className={styles.mainTitle}>{filterMode === 'returns' ? 'Returns & Refunds' : 'Customer Orders & Dispatches'}</h2>
          <p className={styles.mainSubtitle}>Follow every handmade order from the hook to the doorstep: payments, packing and courier tracking in one place.</p>
        </div>

        <div className={styles.controlsArea}>
          <div className={styles.exportGroup}>
            <button type="button" onClick={handleExportCSV} className={styles.exportBtn} title="Download CSV">
              <Download size={14} />
              CSV
            </button>
            <button type="button" onClick={handleExportXLSX} className={styles.exportBtn} title="Download Excel">
              <FileSpreadsheet size={14} />
              Excel
            </button>
          </div>

          <button type="button" className={styles.refreshButton} onClick={loadOrders} disabled={loading}>
            <RefreshCw size={16} className={loading ? styles.spin : undefined} />
            <span>{loading ? 'Refreshing…' : 'Refresh Orders'}</span>
          </button>
        </div>
      </header>

      {actionError && (
        <div className={styles.alertError} role="alert">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className={styles.alertClose} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Stat cards */}
      <section className={styles.summaryRow} aria-label="Order summary">
        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneBrand}`}>
            <ShoppingBag size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Total Orders</span>
            <span className={styles.summaryValue}>{loading ? '…' : metrics.total}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneSuccess}`}>
            <CheckCircle2 size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Paid Volume</span>
            <span className={styles.summaryValue}>{money(metrics.paid)}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneWarning}`}>
            <Clock size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Pending Volume</span>
            <span className={styles.summaryValue}>{money(metrics.pending)}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneInfo}`}>
            <RotateCcw size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Total Refunded</span>
            <span className={styles.summaryValue}>{money(metrics.refunded)}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneDanger}`}>
            <XCircle size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Cancelled Volume</span>
            <span className={styles.summaryValue}>{money(metrics.cancelled)}</span>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className={styles.controlsBar}>
        <div className={styles.searchWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="search"
            placeholder="Search by order #, customer, phone or city…"
            value={searchQuery}
            onChange={onSearch}
            className={styles.searchInput}
            aria-label="Search orders"
          />
          {searchQuery && (
            <button type="button" onClick={clearSearch} className={styles.clearBtn} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        <div className={styles.filterRow} role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onFilter(f.key)}
              aria-pressed={selectedStatus === f.key}
              className={selectedStatus === f.key ? `${styles.filterChip} ${styles.filterChipActive}` : styles.filterChip}
            >
              {f.label}
              <span className={styles.filterCount}>{statusCounts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Table card */}
      <div className={styles.tableCard}>
        {loading ? (
          <div className={styles.skeletonList} aria-busy="true">
            {SKELETON_ROWS.map((n) => (
              <div key={n} className={styles.skelRow}>
                <div className={`${styles.skelAvatar} ${styles.shimmer}`} />
                <div className={styles.skelLines}>
                  <div className={`${styles.skelLine} ${styles.skelWide} ${styles.shimmer}`} />
                  <div className={`${styles.skelLine} ${styles.skelNarrow} ${styles.shimmer}`} />
                </div>
                <div className={`${styles.skelPill} ${styles.shimmer}`} />
              </div>
            ))}
          </div>
        ) : pagedRows.length === 0 ? (
          <div className={styles.emptyState}>
            <Package size={36} />
            <div className={styles.emptyTitle}>No orders found</div>
            <p>No customer orders match your current search and filter.</p>
          </div>
        ) : (
          <div className={styles.tableResponsive}>
            <table className={styles.directoryTable}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Destination</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Fulfilment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map((row) => (
                  <OrderRow
                    key={row.order.id}
                    row={row}
                    onStatusChange={handleStatusChange}
                    onView={openDetail}
                    onLabel={openLabel}
                    onRefund={onRefundOrder}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          totalItems={totalItems}
          currentPage={validPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={onPageSizeChange}
          onExportCSV={handleExportCSV}
          onExportXLSX={handleExportXLSX}
        />
      </div>

      {detailOrder && <DetailModal order={detailOrder} onClose={closeDetail} onPrintLabel={detailToLabel} />}
      {labelOrder && <LabelModal order={labelOrder} onClose={closeLabel} />}
    </div>
  );
}