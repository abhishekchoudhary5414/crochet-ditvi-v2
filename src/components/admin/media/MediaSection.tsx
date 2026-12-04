'use client';

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudUpload,
  Copy,
  Expand,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  HardDrive,
  ImageOff,
  LayoutGrid,
  List,
  RefreshCw,
  Scissors,
  Search,
  X,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import styles from './MediaSection.module.css';

type MediaFile = {
  id: string;
  name: string;
  url: string;
  itemType: string;
  productSku?: string;
  sizeKb: number | string;
};

type StorageData = {
  folderId: string;
  driveEmail: string;
  isConnected: boolean;
  storage: {
    totalGb: string;
    usedMb: string;
    usedGb: string;
    availableGb: string;
    usagePercentage: number;
  };
  files: MediaFile[];
};

type ViewMode = 'grid' | 'list';
type SortKey = 'name' | 'sizeDesc' | 'sizeAsc';

const EXPORT_HEADERS = ['File Name', 'Asset Type', 'Product SKU', 'Estimated Size (KB)', 'URL'];
const ALL = 'all';

const toRows = (files: MediaFile[]) =>
  files.map((f) => [f.name, f.itemType, f.productSku || '—', f.sizeKb, f.url]);

/* ---------- Media card (memoized so search/typing doesn't re-render every card) ---------- */

type CardProps = {
  file: MediaFile;
  copied: boolean;
  onPreview: (file: MediaFile) => void;
  onCopy: (file: MediaFile) => void;
};

const MediaCard = memo(function MediaCard({ file, copied, onPreview, onCopy }: CardProps) {
  const [broken, setBroken] = useState(false);

  return (
    <article className={styles.card}>
      <button
        type="button"
        className={styles.thumb}
        onClick={() => onPreview(file)}
        aria-label={`Preview ${file.name}`}
      >
        {broken ? (
          <span className={styles.thumbFallback}>
            <ImageOff size={28} aria-hidden="true" />
            <span>Image unavailable</span>
          </span>
        ) : (
          <img
            src={file.url}
            alt={file.name}
            className={styles.thumbImg}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
          />
        )}
        <span className={styles.badge}>{file.itemType}</span>
        <span className={styles.thumbHover} aria-hidden="true">
          <Expand size={20} />
        </span>
      </button>

      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle} title={file.name}>
          {file.name}
        </h3>
        <p className={styles.cardMeta}>
          <span className={styles.sku}>{file.productSku || 'No SKU'}</span>
          <span>~{file.sizeKb} KB</span>
        </p>
        <div className={styles.cardActions}>
          <button type="button" className={styles.iconBtn} onClick={() => onCopy(file)} aria-label="Copy image link">
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </button>
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.iconBtn}
            aria-label="Open full image in new tab"
          >
            <ExternalLink size={16} aria-hidden="true" />
            <span>Open</span>
          </a>
        </div>
      </div>
    </article>
  );
});

/* ---------- Main component ---------- */

export default function MediaSection() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState<StorageData | null>(null);

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [typeFilter, setTypeFilter] = useState(ALL);
  const [sort, setSort] = useState<SortKey>('name');
  const [view, setView] = useState<ViewMode>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(12);

  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadStorageData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/admin/drive/storage', { signal });
      if (!res.ok) throw new Error('Request failed');
      setData(await res.json());
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        console.error(e);
        setError(true);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadStorageData(controller.signal);
    return () => controller.abort();
  }, [loadStorageData]);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  /* ----- derived data ----- */

  const files = data?.files;

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    (files ?? []).forEach((f) => counts.set(f.itemType, (counts.get(f.itemType) || 0) + 1));
    return Array.from(counts.entries());
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const result = (files ?? []).filter(
      (f) =>
        (typeFilter === ALL || f.itemType === typeFilter) &&
        (!q || f.name.toLowerCase().includes(q) || (f.productSku || '').toLowerCase().includes(q))
    );
    const size = (f: MediaFile) => Number(f.sizeKb) || 0;
    if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'sizeDesc') result.sort((a, b) => size(b) - size(a));
    else result.sort((a, b) => size(a) - size(b));
    return result;
  }, [files, deferredSearch, typeFilter, sort]);

  const totalItems = filteredFiles.length;
  const effectivePageSize = pageSize === 'all' ? totalItems || 1 : pageSize;
  const totalPages = Math.ceil(totalItems / effectivePageSize) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedFiles = useMemo(
    () =>
      pageSize === 'all'
        ? filteredFiles
        : filteredFiles.slice((validCurrentPage - 1) * effectivePageSize, validCurrentPage * effectivePageSize),
    [filteredFiles, pageSize, validCurrentPage, effectivePageSize]
  );

  /* ----- handlers ----- */

  const handleExportCsv = useCallback(
    () => exportToCsv(EXPORT_HEADERS, toRows(filteredFiles), 'ditvi-crochet-media-assets.csv'),
    [filteredFiles]
  );

  const handleExportExcel = useCallback(
    () => exportToExcel(EXPORT_HEADERS, toRows(filteredFiles), 'ditvi-crochet-media-assets.xls'),
    [filteredFiles]
  );

  const handleCopy = useCallback((file: MediaFile) => {
    navigator.clipboard
      ?.writeText(file.url)
      .then(() => {
        setCopiedId(file.id);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => undefined);
  }, []);

  const handlePreview = useCallback(
    (file: MediaFile) => {
      const index = filteredFiles.findIndex((f) => f.id === file.id);
      if (index >= 0) setPreviewIndex(index);
    },
    [filteredFiles]
  );

  const closePreview = useCallback(() => setPreviewIndex(null), []);
  const stepPreview = useCallback(
    (dir: 1 | -1) =>
      setPreviewIndex((i) => (i === null || totalItems === 0 ? i : (i + dir + totalItems) % totalItems)),
    [totalItems]
  );

  /* Lightbox: keyboard support + scroll lock (only attached while open) */
  const lightboxOpen = previewIndex !== null;
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
      else if (e.key === 'ArrowRight') stepPreview(1);
      else if (e.key === 'ArrowLeft') stepPreview(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, closePreview, stepPreview]);

  const previewFile = previewIndex !== null ? filteredFiles[previewIndex] : null;

  /* ----- storage values (no invented fallbacks) ----- */

  const storage = data?.storage;
  const usedLabel = storage
    ? parseFloat(storage.usedGb) > 0
      ? `${storage.usedGb} GB`
      : `${storage.usedMb} MB`
    : '—';
  const percent = Math.min(100, Math.max(0, storage?.usagePercentage ?? 0));
  const driveUrl = data?.folderId ? `https://drive.google.com/drive/folders/${data.folderId}` : undefined;

  const resetPage = () => setCurrentPage(1);

  return (
    <div className={styles.container}>
      {/* 1. Header */}
      <header className={styles.header}>
        <div className={styles.headerText}>
          <span className={styles.tagline}>
            <Scissors size={14} aria-hidden="true" />
            Ditvi Crochet · Media library
          </span>
          <h2 className={styles.title}>Photos &amp; Drive storage</h2>
          <p className={styles.subtitle}>
            Product photos for amigurumi, wearables, home décor and made-to-order pieces, plus your Google Drive space.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnSecondary} onClick={() => loadStorageData()} disabled={loading}>
            <RefreshCw size={16} className={loading ? styles.spin : undefined} aria-hidden="true" />
            <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          {driveUrl ? (
            <a className={styles.btnPrimary} href={driveUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} aria-hidden="true" />
              <span>Open Drive folder</span>
            </a>
          ) : (
            <span className={`${styles.btnPrimary} ${styles.btnDisabled}`} aria-disabled="true">
              <ExternalLink size={16} aria-hidden="true" />
              <span>Open Drive folder</span>
            </span>
          )}
        </div>
      </header>

      {error && (
        <div className={styles.alert} role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>Couldn’t load your Drive library. Check your connection and try again.</span>
          <button type="button" className={styles.alertBtn} onClick={() => loadStorageData()}>
            Try again
          </button>
        </div>
      )}

      {/* 2. Storage stats */}
      <section className={styles.stats} aria-label="Storage overview">
        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneBrand}`}>
            <HardDrive size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Total storage</span>
            <span className={styles.statValue}>{storage ? `${storage.totalGb} GB` : '—'}</span>
            <span className={styles.statSub}>{data?.driveEmail || 'Google Drive quota'}</span>
          </div>
        </div>

        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneWarn}`}>
            <CloudUpload size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Used</span>
            <span className={styles.statValue}>{usedLabel}</span>
            <progress className={styles.progress} max={100} value={percent} aria-label="Storage used" />
            <span className={styles.statSub}>{storage ? `${storage.usagePercentage}% of your space` : ''}</span>
          </div>
        </div>

        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneOk}`}>
            <CheckCircle2 size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Available</span>
            <span className={`${styles.statValue} ${styles.valueOk}`}>
              {storage ? `${storage.availableGb} GB` : '—'}
            </span>
            <span className={styles.statSub}>Room for more product photos</span>
          </div>
        </div>
      </section>

      {/* 3. Controls */}
      <section className={styles.controls} aria-label="Filter media">
        <div className={styles.controlsTop}>
          <label className={styles.search}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by photo name or SKU"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              className={styles.searchInput}
              aria-label="Search media"
            />
            {search && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => {
                  setSearch('');
                  resetPage();
                }}
                aria-label="Clear search"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>

          <select
            className={styles.select}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as SortKey);
              resetPage();
            }}
            aria-label="Sort photos"
          >
            <option value="name">Name (A–Z)</option>
            <option value="sizeDesc">Largest first</option>
            <option value="sizeAsc">Smallest first</option>
          </select>

          <div className={styles.segment} role="group" aria-label="Layout">
            <button
              type="button"
              className={view === 'grid' ? styles.segmentActive : styles.segmentBtn}
              onClick={() => setView('grid')}
              aria-pressed={view === 'grid'}
              aria-label="Grid view"
            >
              <LayoutGrid size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={view === 'list' ? styles.segmentActive : styles.segmentBtn}
              onClick={() => setView('list')}
              aria-pressed={view === 'list'}
              aria-label="List view"
            >
              <List size={18} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.exports}>
            <button type="button" className={styles.btnSecondary} onClick={handleExportCsv} disabled={!totalItems}>
              <FileText size={16} aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button type="button" className={styles.btnSecondary} onClick={handleExportExcel} disabled={!totalItems}>
              <FileSpreadsheet size={16} aria-hidden="true" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        {typeCounts.length > 0 && (
          <div className={styles.chips} role="group" aria-label="Filter by type">
            <button
              type="button"
              className={typeFilter === ALL ? styles.chipActive : styles.chip}
              onClick={() => {
                setTypeFilter(ALL);
                resetPage();
              }}
              aria-pressed={typeFilter === ALL}
            >
              All <span className={styles.chipCount}>{files?.length ?? 0}</span>
            </button>
            {typeCounts.map(([type, count]) => (
              <button
                key={type}
                type="button"
                className={typeFilter === type ? styles.chipActive : styles.chip}
                onClick={() => {
                  setTypeFilter(type);
                  resetPage();
                }}
                aria-pressed={typeFilter === type}
              >
                {type} <span className={styles.chipCount}>{count}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. Media */}
      {loading && !data ? (
        <div className={styles.grid} aria-busy="true" aria-label="Loading photos">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      ) : paginatedFiles.length === 0 ? (
        <div className={styles.empty}>
          <Cloud size={36} aria-hidden="true" />
          <p className={styles.emptyTitle}>{files?.length ? 'No photos match your filters' : 'No photos yet'}</p>
          <p className={styles.emptyText}>
            {files?.length
              ? 'Try a different name, SKU or asset type.'
              : 'Upload product photos to your Drive folder and refresh to see them here.'}
          </p>
          {(search || typeFilter !== ALL) && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => {
                setSearch('');
                setTypeFilter(ALL);
                resetPage();
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className={view === 'grid' ? styles.grid : styles.listView}>
          {paginatedFiles.map((file) => (
            <MediaCard
              key={file.id}
              file={file}
              copied={copiedId === file.id}
              onPreview={handlePreview}
              onCopy={handleCopy}
            />
          ))}
        </div>
      )}

      {/* 5. Pagination */}
      <TablePagination
        totalItems={totalItems}
        pageSize={pageSize}
        currentPage={validCurrentPage}
        onPageChange={setCurrentPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setCurrentPage(1);
        }}
        onExportCSV={handleExportCsv}
        onExportXLSX={handleExportExcel}
      />

      {/* 6. Lightbox */}
      {previewFile && (
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={previewFile.name}>
          <button type="button" className={styles.backdrop} onClick={closePreview} aria-label="Close preview" />
          <div className={styles.lightboxPanel}>
            <div className={styles.lightboxBar}>
              <div className={styles.lightboxInfo}>
                <strong className={styles.lightboxTitle}>{previewFile.name}</strong>
                <span className={styles.lightboxMeta}>
                  {previewFile.itemType} · {previewFile.productSku || 'No SKU'} · ~{previewFile.sizeKb} KB
                </span>
              </div>
              <button type="button" className={styles.lightboxClose} onClick={closePreview} aria-label="Close">
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.lightboxStage}>
              <button
                type="button"
                className={`${styles.navBtn} ${styles.navPrev}`}
                onClick={() => stepPreview(-1)}
                aria-label="Previous photo"
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <img
                src={previewFile.url}
                alt={previewFile.name}
                className={styles.lightboxImg}
                referrerPolicy="no-referrer"
                decoding="async"
              />
              <button
                type="button"
                className={`${styles.navBtn} ${styles.navNext}`}
                onClick={() => stepPreview(1)}
                aria-label="Next photo"
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.lightboxFoot}>
              <span className={styles.lightboxCount}>
                {(previewIndex ?? 0) + 1} of {totalItems}
              </span>
              <div className={styles.lightboxActions}>
                <button type="button" className={styles.btnSecondary} onClick={() => handleCopy(previewFile)}>
                  {copiedId === previewFile.id ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  <span>{copiedId === previewFile.id ? 'Copied' : 'Copy link'}</span>
                </button>
                <a className={styles.btnPrimary} href={previewFile.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={16} aria-hidden="true" />
                  <span>Open full size</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}