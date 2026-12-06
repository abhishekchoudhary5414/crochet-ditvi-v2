'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Package,
  PackageX,
  Pencil,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  Warehouse,
  X,
  XCircle,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCSV, exportToXLSX } from '@/lib/export-utils';
import styles from './InventorySection.module.css';

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  primaryImage?: string;
  category?: { name: string };
  price: number;
  stockQuantity: number;
  totalStock: number;
  availableStock: number;
  reservedStock: number;
  soldCount: number;
  cancelledCount: number;
  refundedCount: number;
}

interface InventorySectionProps {
  onEditProduct?: (product: any) => void;
}

type StockStatus = 'in' | 'low' | 'out';
type StatusFilter = 'all' | StockStatus;

interface Row {
  product: InventoryProduct;
  available: number;
  sold: number;
  reserved: number;
  total: number;
  status: StockStatus;
  category: string;
  search: string;
}

const LOW_STOCK_LIMIT = 5;
const FALLBACK_IMAGE = '/images/ditvi-logo.png';
const EXPORT_HEADERS = ['SKU', 'Item Name', 'Category', 'Total Stock', 'Sold', 'Reserved Stock', 'Available Stock', 'Cancel', 'Refund', 'Stock Status'];
const STATUS_LABEL: Record<StockStatus, string> = { in: 'In Stock', low: 'Low Stock', out: 'Out of Stock' };
const SKELETON_ROWS = [1, 2, 3, 4];

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All Items' },
  { key: 'in', label: 'In Stock' },
  { key: 'low', label: 'Low Stock' },
  { key: 'out', label: 'Out of Stock' },
];

const toRow = (p: InventoryProduct): Row => {
  const available = p.availableStock ?? p.stockQuantity ?? 0;
  const sold = p.soldCount || 0;
  const reserved = p.reservedStock || 0;
  const total = p.totalStock ?? p.stockQuantity ?? 0;
  const category = p.category?.name || 'Uncategorised';
  return {
    product: p,
    available,
    sold,
    reserved,
    total,
    status: available === 0 ? 'out' : available <= LOW_STOCK_LIMIT ? 'low' : 'in',
    category,
    search: `${p.sku} ${p.name} ${category}`.toLowerCase(),
  };
};

const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (!img.src.includes(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
};

const STATUS_CLASS: Record<StockStatus, string> = {
  in: styles.stockIn,
  low: styles.stockLow,
  out: styles.stockOut,
};

const METER_CLASS: Record<StockStatus, string> = {
  in: styles.meterIn,
  low: styles.meterLow,
  out: styles.meterOut,
};

/* ------------------------------------------------------------------ */
/* Memoised row                                                        */
/* ------------------------------------------------------------------ */

interface RowProps {
  row: Row;
  onEdit?: (product: any) => void;
}

const InventoryRow = memo(function InventoryRow({ row, onEdit }: RowProps) {
  const { product: p, available, sold, reserved, total, status, category } = row;
  return (
    <tr>
      <td data-label="SKU">
        <span className={styles.skuBadge}>{p.sku}</span>
      </td>

      <td data-label="Crochet Item" className={styles.cellItem}>
        <div className={styles.productCell}>
          {p.primaryImage ? (
            <img
              src={p.primaryImage}
              alt={p.name}
              className={styles.productThumb}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={handleImgError}
            />
          ) : (
            <span className={styles.productThumbEmpty}>
              <Package size={18} />
            </span>
          )}
          <div className={styles.productText}>
            <span className={styles.productName}>{p.name}</span>
            <span className={styles.categoryTag}>{category}</span>
          </div>
        </div>
      </td>

      <td data-label="Total Stock">
        <span className={styles.numStrong}>{total} units</span>
      </td>

      <td data-label="Sold">
        <span className={sold > 0 ? styles.numSold : styles.numMuted}>{sold} sold</span>
      </td>

      <td data-label="Reserved">
        <span className={reserved > 0 ? styles.numSold : styles.numMuted}>{reserved} reserved</span>
      </td>

      <td data-label="Available">
        <div className={styles.availableCell}>
          <span className={styles.numAvailable}>{available} units</span>
          <progress className={`${styles.meter} ${METER_CLASS[status]}`} value={available} max={total || 1} aria-label="Available share of total stock" />
        </div>
      </td>

      <td data-label="Cancel">
        {p.cancelledCount > 0 ? (
          <span className={styles.pillDanger}>
            <XCircle size={12} />
            {p.cancelledCount} cancelled
          </span>
        ) : (
          <span className={styles.numMuted}>0</span>
        )}
      </td>

      <td data-label="Refund">
        {p.refundedCount > 0 ? (
          <span className={styles.pillInfo}>
            <RotateCcw size={12} />
            {p.refundedCount} restored
          </span>
        ) : (
          <span className={styles.numMuted}>0</span>
        )}
      </td>

      <td data-label="Status">
        <span className={`${styles.stockBadge} ${STATUS_CLASS[status]}`}>{STATUS_LABEL[status]}</span>
      </td>

      <td data-label="Action" className={styles.cellAction}>
        {onEdit && (
          <button type="button" onClick={() => onEdit(p)} className={styles.actionEditBtn} aria-label={`Edit ${p.name}`}>
            <Pencil size={13} />
            <span>Edit</span>
          </button>
        )}
      </td>
    </tr>
  );
});

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function InventorySection({ onEditProduct }: InventorySectionProps) {
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  const deferredQuery = useDeferredValue(searchQuery);

  const loadInventory = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/products', { signal });
      if (res.ok) {
        const data = await res.json();
        if (data.products) setProducts(data.products);
      }
    } catch (err: any) {
      if (!signal?.aborted && err?.name !== 'AbortError') console.error('Failed to load inventory:', err);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadInventory(controller.signal);
    return () => controller.abort(new DOMException('InventorySection unmounted', 'AbortError'));
  }, [loadInventory]);

  // Derived fields are computed once per data load, not on every render
  const rows = useMemo(() => products.map(toRow), [products]);

  const totals = useMemo(() => {
    const t = { stock: 0, sold: 0, reserved: 0, cancelled: 0, refunded: 0, in: 0, low: 0, out: 0 };
    for (const r of rows) {
      t.stock += r.available;
      t.sold += r.sold;
      t.reserved += r.product.reservedStock || 0;
      t.cancelled += r.product.cancelledCount || 0;
      t.refunded += r.product.refundedCount || 0;
      t[r.status] += 1;
    }
    return t;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return rows.filter((r) => (statusFilter === 'all' || r.status === statusFilter) && (!q || r.search.includes(q)));
  }, [rows, deferredQuery, statusFilter]);

  const totalItems = filtered.length;
  const pageCount = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalItems / pageSize));
  const validPage = Math.min(currentPage, pageCount);

  const pagedRows = useMemo(
    () => (pageSize === 'all' ? filtered : filtered.slice((validPage - 1) * pageSize, validPage * pageSize)),
    [filtered, pageSize, validPage]
  );

  /* ---------- handlers ---------- */

  const onSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  const onFilter = useCallback((key: StatusFilter) => {
    setStatusFilter(key);
    setCurrentPage(1);
  }, []);

  const onPageSizeChange = useCallback((size: number | 'all') => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const exportRows = useCallback(
    () =>
      filtered.map((r) => [
        r.product.sku,
        r.product.name,
        r.category,
        r.total,
        r.sold,
        r.reserved,
        r.available,
        r.product.cancelledCount || 0,
        r.product.refundedCount || 0,
        STATUS_LABEL[r.status],
      ]),
    [filtered]
  );

  const handleExportCSV = useCallback(
    () => exportToCSV('DitviCrochet_Inventory_Report', EXPORT_HEADERS, exportRows()),
    [exportRows]
  );

  const handleExportXLSX = useCallback(
    () => exportToXLSX('DitviCrochet_Inventory_Report', EXPORT_HEADERS, exportRows()),
    [exportRows]
  );

  const refresh = useCallback(() => loadInventory(), [loadInventory]);

  const dash = loading ? '…' : undefined;
  const counts: Record<StatusFilter, number> = { all: rows.length, in: totals.in, low: totals.low, out: totals.out };

  /* ---------- render ---------- */

  return (
    <div className={styles.container}>
      {/* Hero */}
      <header className={styles.bannerHeader}>
        <div className={styles.bannerTitleArea}>
          <span className={styles.tagline}>
            <Scissors size={14} />
            <span>Ditvi Crochet · Studio Inventory</span>
          </span>
          <h2 className={styles.mainTitle}>Inventory &amp; Stock Movement</h2>
          <p className={styles.mainSubtitle}>
            Live stock of your handmade pieces, units sold, and items restored from cancelled and refunded orders.
          </p>
        </div>

        <div className={styles.controlsArea}>
          <div className={styles.topStockBadge}>
            <Warehouse size={16} />
            <span>Available now</span>
            <strong>{dash ?? `${totals.stock} units`}</strong>
          </div>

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

          <button type="button" className={styles.refreshButton} onClick={refresh} disabled={loading}>
            <RefreshCw size={16} className={loading ? styles.spin : undefined} />
            <span>{loading ? 'Refreshing…' : 'Refresh Stock'}</span>
          </button>
        </div>
      </header>

      {/* Stat cards */}
      <section className={styles.summaryRow} aria-label="Inventory summary">
        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneBrand}`}>
            <Warehouse size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Available Stock</span>
            <span className={styles.summaryValue}>{dash ?? totals.stock}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneSuccess}`}>
            <CheckCircle2 size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Units Sold</span>
            <span className={styles.summaryValue}>{dash ?? totals.sold}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneInfo}`}>
            <RotateCcw size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Refund Restocks</span>
            <span className={styles.summaryValue}>{dash ?? totals.refunded}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={`${styles.summaryIcon} ${styles.toneDanger}`}>
            <XCircle size={22} />
          </div>
          <div className={styles.summaryContent}>
            <span className={styles.summaryLabel}>Cancelled Orders</span>
            <span className={styles.summaryValue}>{dash ?? totals.cancelled}</span>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className={styles.controlsBar}>
        <div className={styles.searchWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="search"
            placeholder="Search by SKU, item name or collection…"
            value={searchQuery}
            onChange={onSearch}
            className={styles.searchInput}
            aria-label="Search inventory"
          />
          {searchQuery && (
            <button type="button" onClick={clearSearch} className={styles.clearBtn} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        <div className={styles.filterRow} role="group" aria-label="Filter by stock status">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onFilter(f.key)}
              aria-pressed={statusFilter === f.key}
              className={statusFilter === f.key ? `${styles.filterChip} ${styles.filterChipActive}` : styles.filterChip}
            >
              {f.key === 'low' && <AlertTriangle size={13} />}
              {f.key === 'out' && <PackageX size={13} />}
              {f.label}
              <span className={styles.filterCount}>{counts[f.key]}</span>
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
                <div className={`${styles.skelThumb} ${styles.shimmer}`} />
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
            <PackageX size={36} />
            <div className={styles.emptyTitle}>No crochet items found</div>
            <p>No products match your current search or filter.</p>
          </div>
        ) : (
          <div className={styles.tableResponsive}>
            <table className={styles.directoryTable}>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Crochet Item</th>
                  <th>Total Stock</th>
                  <th>Sold</th>
                  <th>Reserved</th>
                  <th>Available</th>
                  <th>Cancel</th>
                  <th>Refund</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map((row) => (
                  <InventoryRow key={row.product.id} row={row} onEdit={onEditProduct} />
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
    </div>
  );
}