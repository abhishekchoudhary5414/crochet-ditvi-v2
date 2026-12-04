'use client';

import { memo, useCallback, useId, useMemo } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import styles from './TablePagination.module.css';

interface TablePaginationProps {
  totalItems: number;
  currentPage: number;
  pageSize: number | 'all';
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number | 'all') => void;
  onExportCSV?: () => void;
  onExportXLSX?: () => void;
}

/* Hoisted: created once. */
const PAGE_SIZES = [10, 20, 50, 100] as const;
const ICON = 16;

/** Page numbers with gaps, e.g. 1 … 4 5 6 … 20 (all pages when there are 7 or fewer). */
function getPageItems(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  const items: (number | 'gap')[] = [1];

  if (left > 2) items.push('gap');
  for (let i = left; i <= right; i++) items.push(i);
  if (right < total - 1) items.push('gap');
  items.push(total);

  return items;
}

/* Memoized so unchanged arrows don't re-render when the page changes. */
const ArrowButton = memo(function ArrowButton({
  label,
  disabled,
  hideOnPhone,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  hideOnPhone?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${styles.navArrow} ${hideOnPhone ? styles.hideOnPhone : ''}`}
      title={label}
      aria-label={label}
    >
      {children}
    </button>
  );
});

function TablePagination({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onExportCSV,
  onExportXLSX,
}: TablePaginationProps) {
  const selectId = useId();

  const isAll = pageSize === 'all';
  const size = isAll ? Math.max(totalItems, 1) : pageSize;
  const totalPages = isAll || totalItems === 0 ? 1 : Math.ceil(totalItems / size);
  /* Never show a page that doesn't exist, even if the parent is a render behind. */
  const page = Math.min(Math.max(currentPage, 1), totalPages);

  const startItem = totalItems === 0 ? 0 : isAll ? 1 : (page - 1) * size + 1;
  const endItem = isAll ? totalItems : Math.min(page * size, totalItems);
  const showPager = !isAll && totalPages > 1;

  const pageItems = useMemo(() => getPageItems(page, totalPages), [page, totalPages]);

  const handleSizeChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const v = e.target.value;
      onPageSizeChange(v === 'all' ? 'all' : parseInt(v, 10));
      onPageChange(1);
    },
    [onPageSizeChange, onPageChange],
  );

  const goFirst = useCallback(() => onPageChange(1), [onPageChange]);
  const goPrev = useCallback(() => onPageChange(page - 1), [onPageChange, page]);
  const goNext = useCallback(() => onPageChange(page + 1), [onPageChange, page]);
  const goLast = useCallback(() => onPageChange(totalPages), [onPageChange, totalPages]);

  return (
    <div className={styles.paginationContainer}>
      {/* Yarn progress: how far along the list you are (native element, no inline styles) */}
      {showPager && (
        <progress
          className={styles.progress}
          max={totalPages}
          value={page}
          aria-label={`Page ${page} of ${totalPages}`}
        />
      )}

      {/* Export */}
      {(onExportCSV || onExportXLSX) && (
        <div className={styles.exportControls}>
          <span className={styles.exportLabel}>Save list</span>
          {onExportCSV && (
            <button
              type="button"
              onClick={onExportCSV}
              className={styles.exportBtn}
              title="Download as CSV"
            >
              <Download size={14} aria-hidden="true" />
              <span>CSV</span>
            </button>
          )}
          {onExportXLSX && (
            <button
              type="button"
              onClick={onExportXLSX}
              className={`${styles.exportBtn} ${styles.exportXlsx}`}
              title="Download as Excel (XLSX)"
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              <span>Excel</span>
            </button>
          )}
        </div>
      )}

      {/* Page size, range and navigation */}
      <div className={styles.navControls}>
        <div className={styles.pageSizeWrap}>
          <label htmlFor={selectId} className={styles.pageSizeLabel}>
            Show
          </label>
          <div className={styles.selectWrap}>
            <select
              id={selectId}
              value={pageSize}
              onChange={handleSizeChange}
              className={styles.pageSizeSelect}
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
              <option value="all">All ({totalItems})</option>
            </select>
            <ChevronDown size={14} className={styles.selectIcon} aria-hidden="true" />
          </div>
        </div>

        <span className={styles.rangeInfo} aria-live="polite">
          {totalItems === 0 ? 'Nothing stitched yet' : `${startItem}–${endItem} of ${totalItems}`}
        </span>

        {showPager && (
          <nav className={styles.pageButtons} aria-label="Pagination">
            <ArrowButton label="First page" disabled={page <= 1} onClick={goFirst} hideOnPhone>
              <ChevronsLeft size={ICON} aria-hidden="true" />
            </ArrowButton>
            <ArrowButton label="Previous page" disabled={page <= 1} onClick={goPrev}>
              <ChevronLeft size={ICON} aria-hidden="true" />
            </ArrowButton>

            {/* Tablet and up: numbered pages */}
            <ul className={styles.pageList}>
              {pageItems.map((item, idx) =>
                item === 'gap' ? (
                  <li key={`gap-${idx}`} className={styles.gap} aria-hidden="true">
                    …
                  </li>
                ) : (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => onPageChange(item)}
                      className={`${styles.pageBtn} ${item === page ? styles.pageBtnActive : ''}`}
                      aria-label={`Page ${item}`}
                      aria-current={item === page ? 'page' : undefined}
                    >
                      {item}
                    </button>
                  </li>
                ),
              )}
            </ul>

            {/* Phones: compact counter */}
            <span className={styles.pageCompact}>
              {page} / {totalPages}
            </span>

            <ArrowButton label="Next page" disabled={page >= totalPages} onClick={goNext}>
              <ChevronRight size={ICON} aria-hidden="true" />
            </ArrowButton>
            <ArrowButton label="Last page" disabled={page >= totalPages} onClick={goLast} hideOnPhone>
              <ChevronsRight size={ICON} aria-hidden="true" />
            </ArrowButton>
          </nav>
        )}
      </div>
    </div>
  );
}

export default memo(TablePagination);