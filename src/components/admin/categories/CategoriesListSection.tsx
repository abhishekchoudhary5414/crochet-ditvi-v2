'use client';

import React, { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileDown,
  Layers,
  LayoutGrid,
  List,
  Package,
  PackageOpen,
  Pencil,
  Plus,
  Scissors,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import styles from './CategoriesListSection.module.css';

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  _count?: { products?: number };
  [key: string]: unknown;
}

interface CategoriesListSectionProps {
  categories: any[];
  onAddCategory: () => void;
  onEditCategory: (cat: any) => void;
  onDeleteCategory: (cat: any) => void;
}

type SortKey = 'name' | 'most' | 'fewest';
type ViewMode = 'table' | 'grid';

const FALLBACK_IMAGE = '/images/ditvi-logo.png';
const EXPORT_HEADERS = ['Collection Name', 'Slug', 'Associated Products Count', 'Status'];

const productCount = (c: Category) => c._count?.products ?? 0;

const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (!img.src.includes(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
};

/* ------------------------------------------------------------------ */
/* Memoised rows / cards                                               */
/* ------------------------------------------------------------------ */

interface ItemProps {
  cat: Category;
  onEdit: (cat: Category) => void;
  onDelete: (cat: Category) => void;
}

const CategoryRow = memo(function CategoryRow({ cat, onEdit, onDelete }: ItemProps) {
  const count = productCount(cat);
  return (
    <tr>
      <td data-label="Banner" className={styles.cellBanner}>
        <img
          src={cat.imageUrl || FALLBACK_IMAGE}
          alt={cat.name}
          className={styles.catBannerImg}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImgError}
        />
      </td>
      <td data-label="Collection">
        <span className={styles.catNameText}>{cat.name}</span>
      </td>
      <td data-label="Slug">
        <span className={styles.slugTag}>/{cat.slug}</span>
      </td>
      <td data-label="Products">
        <span className={styles.productCountBadge}>
          <Package size={13} />
          {count} {count === 1 ? 'Product' : 'Products'}
        </span>
      </td>
      <td data-label="Status">
        <span className={count > 0 ? styles.badgeSuccess : styles.badgeWarning}>{count > 0 ? 'Active' : 'Empty'}</span>
      </td>
      <td data-label="Actions" className={styles.cellActions}>
        <div className={styles.actionGroup}>
          <button type="button" onClick={() => onEdit(cat)} className={styles.editBtn} aria-label={`Edit ${cat.name}`}>
            <Pencil size={14} />
            <span>Edit</span>
          </button>
          <button type="button" onClick={() => onDelete(cat)} className={styles.deleteBtn} aria-label={`Delete ${cat.name}`}>
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </td>
    </tr>
  );
});

const CategoryCard = memo(function CategoryCard({ cat, onEdit, onDelete }: ItemProps) {
  const count = productCount(cat);
  return (
    <article className={styles.catCard}>
      <div className={styles.catCardImgWrap}>
        <img
          src={cat.imageUrl || FALLBACK_IMAGE}
          alt={cat.name}
          className={styles.catCardImg}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImgError}
        />
        <span className={count > 0 ? styles.cardStatusOk : styles.cardStatusEmpty}>{count > 0 ? 'Active' : 'Empty'}</span>
      </div>
      <div className={styles.catCardBody}>
        <h3 className={styles.catCardName}>{cat.name}</h3>
        <span className={styles.slugTag}>/{cat.slug}</span>
        <span className={styles.productCountBadge}>
          <Package size={13} />
          {count} {count === 1 ? 'Product' : 'Products'}
        </span>
      </div>
      <div className={styles.catCardActions}>
        <button type="button" onClick={() => onEdit(cat)} className={styles.editBtn} aria-label={`Edit ${cat.name}`}>
          <Pencil size={14} />
          <span>Edit</span>
        </button>
        <button type="button" onClick={() => onDelete(cat)} className={styles.deleteBtn} aria-label={`Delete ${cat.name}`}>
          <Trash2 size={14} />
          <span>Delete</span>
        </button>
      </div>
    </article>
  );
});

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function CategoriesListSection({
  categories,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
}: CategoriesListSectionProps) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('name');
  const [view, setView] = useState<ViewMode>('table');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  // Typing stays instant; filtering runs at lower priority
  const deferredSearch = useDeferredValue(search);

  const filtered = useMemo<Category[]>(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = q
      ? (categories as Category[]).filter((c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
      : [...(categories as Category[])];

    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'most') list.sort((a, b) => productCount(b) - productCount(a));
    else list.sort((a, b) => productCount(a) - productCount(b));
    return list;
  }, [categories, deferredSearch, sort]);

  const totalItems = filtered.length;
  const effectivePageSize = pageSize === 'all' ? totalItems || 1 : pageSize;
  const totalPages = Math.ceil(totalItems / effectivePageSize) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginated = useMemo(
    () =>
      pageSize === 'all'
        ? filtered
        : filtered.slice((validCurrentPage - 1) * effectivePageSize, validCurrentPage * effectivePageSize),
    [filtered, pageSize, validCurrentPage, effectivePageSize]
  );

  const stats = useMemo(() => {
    const list = categories as Category[];
    let total = 0;
    let empty = 0;
    let top: Category | null = null;
    for (const c of list) {
      const n = productCount(c);
      total += n;
      if (n === 0) empty += 1;
      if (!top || n > productCount(top)) top = c;
    }
    return { total, empty, top, topCount: top ? productCount(top) : 0 };
  }, [categories]);

  /* ---------- handlers ---------- */

  const onSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearch('');
    setCurrentPage(1);
  }, []);

  const onSort = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(e.target.value as SortKey);
    setCurrentPage(1);
  }, []);

  const onPageSizeChange = useCallback((size: number | 'all') => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const exportRows = useCallback(
    () => filtered.map((c) => [c.name, c.slug, productCount(c), 'Active']),
    [filtered]
  );

  const handleExportCsv = useCallback(
    () => exportToCsv(EXPORT_HEADERS, exportRows(), 'ditvi-crochet-collections.csv'),
    [exportRows]
  );

  const handleExportExcel = useCallback(
    () => exportToExcel(EXPORT_HEADERS, exportRows(), 'ditvi-crochet-collections.xls'),
    [exportRows]
  );

  /* ---------- render ---------- */

  return (
    <div className={styles.container}>
      {/* 1. Hero */}
      <header className={styles.bannerHeader}>
        <div className={styles.bannerTitleArea}>
          <span className={styles.tagline}>
            <Scissors size={14} />
            <span>Ditvi Crochet · Handmade Catalogue</span>
          </span>
          <h2 className={styles.mainTitle}>Crochet Collections</h2>
          <p className={styles.mainSubtitle}>
            Organise amigurumi, blankets, wearables, home decor and accessories into collections your customers love to
            browse.
          </p>
        </div>

        <div className={styles.controlsArea}>
          <div className={styles.exportGroup}>
            <button type="button" onClick={handleExportCsv} className={styles.exportBtn}>
              <FileDown size={14} />
              CSV
            </button>
            <button type="button" onClick={handleExportExcel} className={styles.exportBtn}>
              <FileDown size={14} />
              Excel
            </button>
          </div>

          <button type="button" onClick={onAddCategory} className={styles.primaryBtn}>
            <Plus size={18} />
            <span>Add Collection</span>
          </button>
        </div>
      </header>

      {/* 2. Stat cards */}
      <section className={styles.cardsGrid} aria-label="Collection summary">
        <div className={styles.statCard}>
          <div className={`${styles.statIconWrap} ${styles.toneBrand}`}>
            <Layers size={22} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Collections</span>
            <span className={styles.statValue}>{categories.length}</span>
            <span className={styles.statSub}>Live on your storefront</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIconWrap} ${styles.toneSuccess}`}>
            <Package size={22} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Handmade Products</span>
            <span className={styles.statValue}>{stats.total}</span>
            <span className={styles.statSub}>Across all collections</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIconWrap} ${styles.toneYarn}`}>
            <Trophy size={22} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Top Collection</span>
            <span className={styles.statValueSm}>{stats.top ? stats.top.name : '—'}</span>
            <span className={styles.statSub}>{stats.topCount} products</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={`${styles.statIconWrap} ${stats.empty > 0 ? styles.toneWarning : styles.toneInfo}`}>
            {stats.empty > 0 ? <PackageOpen size={22} /> : <CheckCircle2 size={22} />}
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Empty Collections</span>
            <span className={styles.statValue}>{stats.empty}</span>
            <span className={styles.statSub}>{stats.empty > 0 ? 'Add products to fill them' : 'Every collection has products'}</span>
          </div>
        </div>
      </section>

      {/* 3. Toolbar */}
      <div className={styles.controlsBar}>
        <div className={styles.searchWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="search"
            placeholder="Search collections by name or slug…"
            value={search}
            onChange={onSearch}
            className={styles.searchInput}
            aria-label="Search collections"
          />
          {search && (
            <button type="button" onClick={clearSearch} className={styles.clearBtn} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        <div className={styles.toolGroup}>
          <select value={sort} onChange={onSort} className={styles.sortSelect} aria-label="Sort collections">
            <option value="name">Sort: Name A–Z</option>
            <option value="most">Sort: Most products</option>
            <option value="fewest">Sort: Fewest products</option>
          </select>

          <div className={styles.viewToggle} role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => setView('table')}
              className={view === 'table' ? `${styles.viewBtn} ${styles.viewBtnActive}` : styles.viewBtn}
              aria-pressed={view === 'table'}
              aria-label="Table view"
            >
              <List size={16} />
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              className={view === 'grid' ? `${styles.viewBtn} ${styles.viewBtnActive}` : styles.viewBtn}
              aria-pressed={view === 'grid'}
              aria-label="Card view"
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 4. List */}
      {paginated.length === 0 ? (
        <div className={styles.emptyState}>
          <PackageOpen size={36} />
          <p>No crochet collections match your search.</p>
        </div>
      ) : view === 'table' ? (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Banner</th>
                  <th>Collection</th>
                  <th>Slug</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((cat) => (
                  <CategoryRow key={cat.id} cat={cat} onEdit={onEditCategory} onDelete={onDeleteCategory} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={styles.cardGrid}>
          {paginated.map((cat) => (
            <CategoryCard key={cat.id} cat={cat} onEdit={onEditCategory} onDelete={onDeleteCategory} />
          ))}
        </div>
      )}

      {/* 5. Pagination */}
      <TablePagination
        totalItems={totalItems}
        pageSize={pageSize}
        currentPage={validCurrentPage}
        onPageChange={setCurrentPage}
        onPageSizeChange={onPageSizeChange}
        onExportCSV={handleExportCsv}
        onExportXLSX={handleExportExcel}
      />
    </div>
  );
}