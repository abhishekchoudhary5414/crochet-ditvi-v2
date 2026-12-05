'use client';

import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  CircleCheck,
  LayoutGrid,
  Loader,
  PackageOpen,
  Pencil,
  Plus,
  Search,
  Shapes,
  Trash2,
  TriangleAlert,
  Warehouse,
  X,
  type LucideIcon,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import { formatINR } from '@/lib/india-localization';
import styles from './ProductsListSection.module.css';

interface Product {
  id: string;
  sku: string;
  name: string;
  slug?: string;
  price: number;
  stockQuantity?: number;
  primaryImage?: string;
  primaryImageUrl?: string;
  media?: Array<{ url?: string; type?: string; position?: number }>;
  category?: string | { name?: string } | null;
  [key: string]: unknown;
}

interface ProductsListSectionProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (prod: Product) => void;
  onDeleteProduct: (prod: Product) => void;
  onUpdateProductStock?: (productId: string, newStock: number) => Promise<boolean>;
}

/* ---------- Module-level constants and helpers: created once ---------- */
const LOW_STOCK_LIMIT = 5;
const DEFAULT_CATEGORY = 'Uncategorized';
const EXPORT_HEADERS = ['SKU', 'Crochet Item', 'Collection', 'Price (INR)', 'Total Stock', 'Status'];

function rawCategory(p: Product): string {
  const c = p.category;
  if (c && typeof c === 'object') return c.name ?? '';
  return c ?? '';
}

function buildExportRows(items: Product[]) {
  return items.map((p) => [
    p.sku,
    p.name,
    rawCategory(p) || DEFAULT_CATEGORY,
    p.price,
    p.stockQuantity ?? 0,
    (p.stockQuantity ?? 0) > 0 ? 'Active' : 'Out of Stock',
  ]);
}

type StockLevel = 'in' | 'low' | 'out';

const STOCK_STATUS: Record<StockLevel, { label: string; className: string }> = {
  in: { label: 'In stock', className: styles.badgeSuccess },
  low: { label: 'Low stock', className: styles.badgeWarning },
  out: { label: 'Out of stock', className: styles.badgeDanger },
};

function getStockLevel(stock: number): StockLevel {
  if (stock <= 0) return 'out';
  if (stock <= LOW_STOCK_LIMIT) return 'low';
  return 'in';
}

interface StatDef {
  key: 'totalStock' | 'inStock' | 'lowStock' | 'collections';
  label: string;
  sub: string;
  icon: LucideIcon;
  tone: string;
  valueClass: string;
  unit: string;
}

const STAT_DEFS: readonly StatDef[] = [
  {
    key: 'totalStock',
    label: 'Total Stock',
    sub: 'Combined units across all creations',
    icon: Warehouse,
    tone: styles.toneBrand,
    valueClass: '',
    unit: 'Units',
  },
  {
    key: 'inStock',
    label: 'Ready to Ship',
    sub: 'Creations available at checkout',
    icon: CircleCheck,
    tone: styles.toneSuccess,
    valueClass: styles.valueSuccess,
    unit: 'Items',
  },
  {
    key: 'lowStock',
    label: 'Running Low',
    sub: `${LOW_STOCK_LIMIT} or fewer units left`,
    icon: TriangleAlert,
    tone: styles.toneWarning,
    valueClass: styles.valueWarning,
    unit: 'Items',
  },
  {
    key: 'collections',
    label: 'Collections',
    sub: 'Amigurumi, blankets, wearables and more',
    icon: LayoutGrid,
    tone: styles.toneYarn,
    valueClass: '',
    unit: '',
  },
];

/* ---------- Stat card ---------- */
const StatCard = memo(function StatCard({
  def,
  value,
}: {
  def: StatDef;
  value: number;
}) {
  const Icon = def.icon;
  return (
    <div className={styles.statCard}>
      <div className={`${styles.statIconWrap} ${def.tone}`}>
        <Icon size={22} aria-hidden="true" />
      </div>
      <div className={styles.statInfo}>
        <span className={styles.statLabel}>{def.label}</span>
        <span className={`${styles.statValue} ${def.valueClass}`}>
          {value}
          {def.unit && <span className={styles.statUnit}> {def.unit}</span>}
        </span>
        <span className={styles.statSub}>{def.sub}</span>
      </div>
    </div>
  );
});

/* ---------- Table row: memoized so only the edited row re-renders ---------- */
interface RowProps {
  product: Product;
  draft: number | undefined;
  saving: boolean;
  onDraftChange: (id: string, value: number) => void;
  onSave: (id: string) => void;
  onDiscard: (id: string) => void;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
}

const ProductRow = memo(function ProductRow({
  product: p,
  draft,
  saving,
  onDraftChange,
  onSave,
  onDiscard,
  onEdit,
  onDelete,
}: RowProps) {
  const stock = p.stockQuantity ?? 0;
  const previewImage = p.primaryImage || p.primaryImageUrl || [...(p.media || [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0]?.url || '';
  const hasDraft = draft !== undefined && draft !== stock;
  const status = STOCK_STATUS[getStockLevel(stock)];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && hasDraft && !saving) onSave(p.id);
    else if (e.key === 'Escape') onDiscard(p.id);
  };

  return (
    <tr>
      <td className={styles.cellSku} data-label="SKU">
        <span className={styles.skuTag}>{p.sku}</span>
      </td>

      <td className={styles.cellItem} data-label="Crochet item">
        <div className={styles.itemCell}>
          <div className={styles.itemThumb}>
            {previewImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewImage}
                alt=""
                width={44}
                height={44}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Shapes size={20} aria-hidden="true" />
            )}
          </div>
          <div className={styles.itemDetails}>
            <span className={styles.itemName}>{p.name}</span>
            {p.slug && <span className={styles.itemSlug}>/{p.slug}</span>}
          </div>
        </div>
      </td>

      <td data-label="Collection">
        <span className={styles.categoryPill}>{rawCategory(p) || DEFAULT_CATEGORY}</span>
      </td>

      <td data-label="Price">
        <span className={styles.price}>{formatINR(p.price)}</span>
      </td>

      <td data-label="Stock">
        <div className={styles.stockCell}>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={draft !== undefined ? draft : stock}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              onDraftChange(p.id, Number.isNaN(val) ? 0 : val);
            }}
            onKeyDown={handleKeyDown}
            className={styles.stockInput}
            aria-label={`Stock for ${p.name}`}
            title="Edit stock. Enter saves, Escape discards."
          />
          <span className={styles.unit}>units</span>
          {hasDraft && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSave(p.id)}
                className={styles.stockSaveBtn}
                title="Save stock"
                aria-label={`Save stock for ${p.name}`}
              >
                {saving ? (
                  <Loader size={14} className={styles.spin} aria-hidden="true" />
                ) : (
                  <Check size={14} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => onDiscard(p.id)}
                className={styles.stockCancelBtn}
                title="Discard change"
                aria-label={`Discard stock change for ${p.name}`}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </td>

      <td data-label="Status">
        <span className={`${styles.badge} ${status.className}`}>{status.label}</span>
      </td>

      <td className={styles.cellActions} data-label="Actions">
        <div className={styles.rowActions}>
          <button
            type="button"
            onClick={() => onEdit(p)}
            className={styles.editBtn}
            aria-label={`Edit ${p.name}`}
          >
            <Pencil size={14} aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(p)}
            className={styles.deleteBtn}
            aria-label={`Delete ${p.name}`}
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </td>
    </tr>
  );
});

/* ---------- Main section ---------- */
export default function ProductsListSection({
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onUpdateProductStock,
}: ProductsListSectionProps) {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  // Local draft stock values for inline editing
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [savingStockId, setSavingStockId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /* Typing stays instant; the filter runs on a deferred value. */
  const deferredSearch = useDeferredValue(search);

  /* Lets handleSave stay stable while drafts change, so memoized rows don't re-render. */
  const draftsRef = useRef(stockDrafts);
  draftsRef.current = stockDrafts;

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.name ?? '').toLowerCase().includes(q) ||
        (p.sku ?? '').toLowerCase().includes(q) ||
        rawCategory(p).toLowerCase().includes(q),
    );
  }, [products, deferredSearch]);

  const totalItems = filtered.length;
  const effectivePageSize = pageSize === 'all' ? totalItems || 1 : pageSize;
  const totalPages = Math.ceil(totalItems / effectivePageSize) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginated = useMemo(
    () =>
      pageSize === 'all'
        ? filtered
        : filtered.slice(
          (validCurrentPage - 1) * effectivePageSize,
          validCurrentPage * effectivePageSize,
        ),
    [filtered, pageSize, validCurrentPage, effectivePageSize],
  );

  /* One pass over the catalog for all four stat cards. */
  const stats = useMemo(() => {
    let totalStock = 0;
    let inStock = 0;
    let lowStock = 0;
    const collections = new Set<string>();
    for (const p of products) {
      const s = p.stockQuantity ?? 0;
      totalStock += s;
      if (s > 0) inStock++;
      if (s <= LOW_STOCK_LIMIT) lowStock++;
      const c = rawCategory(p);
      if (c) collections.add(c);
    }
    return { totalStock, inStock, lowStock, collections: collections.size };
  }, [products]);

  /* Clear the error message after a few seconds. */
  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(null), 6000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  const handleExportCsv = useCallback(() => {
    exportToCsv(EXPORT_HEADERS, buildExportRows(filtered), 'ditvi-crochet-collection.csv');
  }, [filtered]);

  const handleExportExcel = useCallback(() => {
    exportToExcel(EXPORT_HEADERS, buildExportRows(filtered), 'ditvi-crochet-collection.xls');
  }, [filtered]);

  const handleDraftChange = useCallback((id: string, value: number) => {
    setStockDrafts((prev) => ({ ...prev, [id]: value }));
  }, []);

  const handleDiscard = useCallback((id: string) => {
    setStockDrafts((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }, []);

  const handleSaveStock = useCallback(
    async (productId: string) => {
      const draft = draftsRef.current[productId];
      if (draft === undefined || draft < 0) return;

      setSavingStockId(productId);
      setErrorMsg(null);
      try {
        if (onUpdateProductStock) {
          const ok = await onUpdateProductStock(productId, draft);
          if (ok === false) throw new Error('Failed to update stock');
        } else {
          const res = await fetch(`/api/admin/products/${productId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stockQuantity: draft }),
          });
          if (!res.ok) throw new Error('Failed to update stock');
        }
        handleDiscard(productId); // clear the draft after a successful update
      } catch (err) {
        console.error(err);
        setErrorMsg('Could not update the stock quantity. Please try again.');
      } finally {
        setSavingStockId(null);
      }
    },
    [onUpdateProductStock, handleDiscard],
  );

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearch('');
    setCurrentPage(1);
  }, []);

  const handlePageSizeChange = useCallback((size: number | 'all') => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  return (
    <div className={styles.container}>
      {/* 1. Banner */}
      <div className={styles.bannerHeader}>
        <div className={styles.bannerTitleArea}>
          <span className={styles.tagline}>
            <Shapes size={14} aria-hidden="true" />
            Handmade with love
          </span>
          <h2 className={styles.mainTitle}>Crochet Creations</h2>
          <p className={styles.mainSubtitle}>
            Manage your amigurumi, blankets and wearables, plus pricing and yarn stock, all in one place.
          </p>
        </div>

        <button type="button" onClick={onAddProduct} className={styles.primaryBtn}>
          <Plus size={16} aria-hidden="true" />
          <span>Add Creation</span>
        </button>
      </div>

      {/* 2. Stat cards */}
      <div className={styles.cardsGrid}>
        {STAT_DEFS.map((def) => (
          <StatCard key={def.key} def={def} value={stats[def.key]} />
        ))}
      </div>

      {/* Stock update error (replaces the browser alert) */}
      {errorMsg && (
        <div className={styles.alert} role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <span className={styles.alertText}>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className={styles.alertClose}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 3. Search */}
      <div className={styles.controlsBar}>
        <label className={styles.searchWrapper}>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by SKU, name or collection…"
            value={search}
            onChange={handleSearchChange}
            className={styles.searchInput}
            aria-label="Search crochet creations"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              className={styles.clearBtn}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </label>
        <span className={styles.resultCount} aria-live="polite">
          {totalItems} {totalItems === 1 ? 'creation' : 'creations'}
        </span>
      </div>

      {/* 4. Catalog */}
      <div className={styles.tableCard}>
        {paginated.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <PackageOpen size={28} aria-hidden="true" />
            </div>
            <h3 className={styles.emptyTitle}>No crochet items found</h3>
            <p className={styles.emptyText}>
              {search
                ? 'Nothing matches your search. Try a different name, SKU or collection.'
                : 'Add your first handmade piece and it will show up here.'}
            </p>
            {search ? (
              <button type="button" onClick={clearSearch} className={styles.secondaryBtn}>
                Clear search
              </button>
            ) : (
              <button type="button" onClick={onAddProduct} className={styles.primaryBtn}>
                <Plus size={16} aria-hidden="true" />
                <span>Add Creation</span>
              </button>
            )}
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">SKU</th>
                  <th scope="col">Crochet item</th>
                  <th scope="col">Collection</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((p) => (
                  <ProductRow
                    key={p.id}
                    product={p}
                    draft={stockDrafts[p.id]}
                    saving={savingStockId === p.id}
                    onDraftChange={handleDraftChange}
                    onSave={handleSaveStock}
                    onDiscard={handleDiscard}
                    onEdit={onEditProduct}
                    onDelete={onDeleteProduct}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. Pagination and export */}
        <TablePagination
          totalItems={totalItems}
          pageSize={pageSize}
          currentPage={validCurrentPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={handlePageSizeChange}
          onExportCSV={handleExportCsv}
          onExportXLSX={handleExportExcel}
        />
      </div>
    </div>
  );
}