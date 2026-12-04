'use client';

import { memo, useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Globe,
  ImageOff,
  ImagePlus,
  Pencil,
  PenLine,
  Plus,
  RefreshCw,
  Scissors,
  Search,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import styles from './BlogsSection.module.css';

interface BlogArticle {
  id: string;
  title: string;
  slug?: string;
  summary: string;
  content: string;
  imageUrl: string;
  author: string;
  tags?: string;
  published: boolean;
  createdAt: string;
}

interface FormState {
  title: string;
  category: string;
  summary: string;
  content: string;
  author: string;
  imageUrl: string;
}

type SortKey = 'newest' | 'oldest' | 'title';
type Toast = { type: 'success' | 'error'; text: string } | null;

const CATEGORIES = [
  'Beginner Tutorials',
  'Patterns & Projects',
  'Yarn & Tools',
  'Care & Washing',
  'Gift Ideas',
];
const DEFAULT_CATEGORY = 'Patterns & Projects';
const DEFAULT_AUTHOR = 'Ditvi Crochet Team';
const ALL = 'all';
const SUMMARY_LIMIT = 200;
const MAX_IMAGE_DIM = 1200;
const EXPORT_HEADERS = ['Article Title', 'Category', 'Author', 'Publish Date', 'Summary'];

const EMPTY_FORM: FormState = {
  title: '',
  category: DEFAULT_CATEGORY,
  summary: '',
  content: '',
  author: DEFAULT_AUTHOR,
  imageUrl: '',
};

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function formatDate(value: string): string {
  const t = Date.parse(value);
  return Number.isNaN(t) ? value : dateFormat.format(t);
}

function readMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/* Client-side compression to WebP before the Drive upload. createImageBitmap + close()
   keeps peak memory lower than an <img> element, and the canvas is released after use. */
async function compressImageForDrive(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.82));
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const compressed = new File([blob], `${baseName}.webp`, { type: 'image/webp' });
    return compressed.size < file.size ? compressed : file;
  } catch {
    return file;
  }
}

/* ---------- Article card ---------- */

const ArticleCard = memo(function ArticleCard({
  art,
  onEdit,
  onDelete,
}: {
  art: BlogArticle;
  onEdit: (art: BlogArticle) => void;
  onDelete: (art: BlogArticle) => void;
}) {
  const [broken, setBroken] = useState(false);
  const minutes = useMemo(() => readMinutes(art.content || art.summary), [art.content, art.summary]);

  return (
    <article className={styles.card}>
      <div className={styles.cover}>
        {art.imageUrl && !broken ? (
          <img
            src={art.imageUrl}
            alt=""
            className={styles.coverImg}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
          />
        ) : (
          <span className={styles.coverFallback}>
            <ImageOff size={28} aria-hidden="true" />
            <span>No cover image</span>
          </span>
        )}
        <span className={art.published ? styles.statusLive : styles.statusDraft}>
          {art.published ? 'Published' : 'Draft'}
        </span>
      </div>

      <div className={styles.cardBody}>
        <span className={styles.category}>
          <Tag size={13} aria-hidden="true" />
          {art.tags || DEFAULT_CATEGORY}
        </span>
        <h3 className={styles.cardTitle}>{art.title}</h3>
        <p className={styles.excerpt}>{art.summary}</p>

        <div className={styles.cardMeta}>
          <span className={styles.author}>By {art.author}</span>
          <span className={styles.metaItem}>
            <Clock size={13} aria-hidden="true" />
            {minutes} min read
          </span>
        </div>
        <span className={styles.date}>{formatDate(art.createdAt)}</span>

        <div className={styles.cardActions}>
          <button type="button" className={styles.editBtn} onClick={() => onEdit(art)}>
            <Pencil size={15} aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className={styles.delBtn}
            onClick={() => onDelete(art)}
            aria-label={`Delete ${art.title}`}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
});

/* ---------- Main component ---------- */

export default function BlogsSection() {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [categoryFilter, setCategoryFilter] = useState(ALL);
  const [sort, setSort] = useState<SortKey>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(9);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingArticle, setSavingArticle] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BlogArticle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<Toast>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const loadBlogs = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch('/api/admin/blogs', { signal });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      setArticles(data.blogs || []);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setLoadError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadBlogs(controller.signal);
    return () => controller.abort();
  }, [loadBlogs]);

  /* ----- modal behaviour: Esc to close + scroll lock, attached only while open ----- */
  const modalOpen = showForm || deleteTarget !== null;
  const busy = savingArticle || uploadingImage;
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget) {
        if (!deleting) setDeleteTarget(null);
      } else if (!busy) {
        setShowForm(false);
      }
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [modalOpen, deleteTarget, deleting, busy]);

  /* ----- derived data ----- */

  const stats = useMemo(() => {
    const published = articles.reduce((n, a) => n + (a.published ? 1 : 0), 0);
    const cats = new Map<string, number>();
    articles.forEach((a) => {
      const c = a.tags || DEFAULT_CATEGORY;
      cats.set(c, (cats.get(c) || 0) + 1);
    });
    return { total: articles.length, published, drafts: articles.length - published, cats: Array.from(cats.entries()) };
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const result = articles.filter(
      (a) =>
        (categoryFilter === ALL || (a.tags || DEFAULT_CATEGORY) === categoryFilter) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          (a.tags && a.tags.toLowerCase().includes(q)))
    );
    const time = (a: BlogArticle) => Date.parse(a.createdAt) || 0;
    if (sort === 'newest') result.sort((a, b) => time(b) - time(a));
    else if (sort === 'oldest') result.sort((a, b) => time(a) - time(b));
    else result.sort((a, b) => a.title.localeCompare(b.title));
    return result;
  }, [articles, deferredSearch, categoryFilter, sort]);

  const totalItems = filteredArticles.length;
  const effectivePageSize = pageSize === 'all' ? totalItems || 1 : pageSize;
  const totalPages = Math.ceil(totalItems / effectivePageSize) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedArticles = useMemo(
    () =>
      pageSize === 'all'
        ? filteredArticles
        : filteredArticles.slice((validCurrentPage - 1) * effectivePageSize, validCurrentPage * effectivePageSize),
    [filteredArticles, pageSize, validCurrentPage, effectivePageSize]
  );

  /* ----- form handlers ----- */

  const setField = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value })),
    []
  );

  const handleOpenCreate = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }, []);

  const handleOpenEdit = useCallback((art: BlogArticle) => {
    setEditingId(art.id);
    setForm({
      title: art.title,
      category: art.tags || DEFAULT_CATEGORY,
      summary: art.summary,
      content: art.content || art.summary,
      author: art.author || DEFAULT_AUTHOR,
      imageUrl: art.imageUrl || '',
    });
    setShowForm(true);
  }, []);

  const uploadImage = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        notify('error', 'Please choose an image file (JPG, PNG, WebP…).');
        return;
      }
      setUploadingImage(true);
      try {
        const compressed = await compressImageForDrive(file);
        const formData = new FormData();
        formData.append('file', compressed);
        formData.append('category', 'Crochet-Blogs');
        const res = await fetch('/api/admin/drive/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not upload the image to Google Drive.');
        setField('imageUrl', data.url);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Could not upload the image to Google Drive.');
      } finally {
        setUploadingImage(false);
      }
    },
    [notify, setField]
  );

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) uploadImage(file);
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadImage(file);
  };

  async function handleSubmitForm(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) return;

    setSavingArticle(true);
    try {
      const payload = {
        title: form.title.trim(),
        summary: form.summary.trim(),
        content: form.content.trim() || form.summary.trim(),
        imageUrl: form.imageUrl,
        author: form.author.trim() || DEFAULT_AUTHOR,
        tags: form.category,
      };
      const res = await fetch(editingId ? `/api/admin/blogs/${editingId}` : '/api/admin/blogs', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the article.');

      setArticles((prev) =>
        editingId ? prev.map((a) => (a.id === editingId ? data.blog : a)) : [data.blog, ...prev]
      );
      setShowForm(false);
      notify('success', editingId ? 'Article updated.' : 'Article published.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save the article.');
    } finally {
      setSavingArticle(false);
    }
  }

  const requestDelete = useCallback((art: BlogArticle) => setDeleteTarget(art), []);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/blogs/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete the article.');
      setArticles((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      notify('success', 'Article deleted.');
      setDeleteTarget(null);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not delete the article.');
    } finally {
      setDeleting(false);
    }
  }

  /* ----- exports ----- */

  const toRows = useCallback(
    () => filteredArticles.map((a) => [a.title, a.tags || DEFAULT_CATEGORY, a.author, a.createdAt, a.summary]),
    [filteredArticles]
  );
  const handleExportCsv = useCallback(
    () => exportToCsv(EXPORT_HEADERS, toRows(), 'ditvi-crochet-articles.csv'),
    [toRows]
  );
  const handleExportExcel = useCallback(
    () => exportToExcel(EXPORT_HEADERS, toRows(), 'ditvi-crochet-articles.xls'),
    [toRows]
  );

  const resetPage = () => setCurrentPage(1);
  const hasFilters = Boolean(search) || categoryFilter !== ALL;

  return (
    <div className={styles.container}>
      {/* 1. Header */}
      <header className={styles.header}>
        <div className={styles.headerText}>
          <span className={styles.tagline}>
            <Scissors size={14} aria-hidden="true" />
            Ditvi Crochet · Blog
          </span>
          <h2 className={styles.title}>Patterns, tutorials &amp; stories</h2>
          <p className={styles.subtitle}>
            Write and manage the guides your customers read: stitch tutorials, free patterns, yarn tips and care advice.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnSecondary} onClick={() => loadBlogs()} disabled={loading}>
            <RefreshCw size={16} className={loading ? styles.spin : undefined} aria-hidden="true" />
            <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          <button type="button" className={styles.btnPrimary} onClick={handleOpenCreate}>
            <Plus size={16} aria-hidden="true" />
            <span>Write article</span>
          </button>
        </div>
      </header>

      {loadError && (
        <div className={styles.alert} role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>Couldn’t load your articles. Check your connection and try again.</span>
          <button type="button" className={styles.alertBtn} onClick={() => loadBlogs()}>
            Try again
          </button>
        </div>
      )}

      {/* 2. Stats (real numbers from your data) */}
      <section className={styles.stats} aria-label="Article overview">
        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneBrand}`}>
            <BookOpen size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>All articles</span>
            <span className={styles.statValue}>{stats.total}</span>
          </div>
        </div>
        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneOk}`}>
            <Globe size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Published</span>
            <span className={styles.statValue}>{stats.published}</span>
          </div>
        </div>
        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneWarn}`}>
            <PenLine size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Drafts</span>
            <span className={styles.statValue}>{stats.drafts}</span>
          </div>
        </div>
        <div className={styles.stat}>
          <div className={`${styles.statIcon} ${styles.toneInfo}`}>
            <Tag size={22} aria-hidden="true" />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Categories in use</span>
            <span className={styles.statValue}>{stats.cats.length}</span>
          </div>
        </div>
      </section>

      {/* 3. Controls */}
      <section className={styles.controls} aria-label="Filter articles">
        <div className={styles.controlsTop}>
          <label className={styles.search}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by title, topic or summary"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              className={styles.searchInput}
              aria-label="Search articles"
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
            aria-label="Sort articles"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title (A–Z)</option>
          </select>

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

        {stats.cats.length > 0 && (
          <div className={styles.chips} role="group" aria-label="Filter by category">
            <button
              type="button"
              className={categoryFilter === ALL ? styles.chipActive : styles.chip}
              onClick={() => {
                setCategoryFilter(ALL);
                resetPage();
              }}
              aria-pressed={categoryFilter === ALL}
            >
              All <span className={styles.chipCount}>{stats.total}</span>
            </button>
            {stats.cats.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                className={categoryFilter === cat ? styles.chipActive : styles.chip}
                onClick={() => {
                  setCategoryFilter(cat);
                  resetPage();
                }}
                aria-pressed={categoryFilter === cat}
              >
                {cat} <span className={styles.chipCount}>{count}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. Articles */}
      {loading && articles.length === 0 ? (
        <div className={styles.grid} aria-busy="true" aria-label="Loading articles">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      ) : paginatedArticles.length === 0 ? (
        <div className={styles.empty}>
          <BookOpen size={36} aria-hidden="true" />
          <p className={styles.emptyTitle}>{articles.length ? 'No articles match your filters' : 'No articles yet'}</p>
          <p className={styles.emptyText}>
            {articles.length
              ? 'Try a different title, topic or category.'
              : 'Share your first pattern, stitch tutorial or yarn guide with your customers.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => {
                setSearch('');
                setCategoryFilter(ALL);
                resetPage();
              }}
            >
              Clear filters
            </button>
          ) : (
            <button type="button" className={styles.btnPrimary} onClick={handleOpenCreate}>
              <Plus size={16} aria-hidden="true" />
              <span>Write your first article</span>
            </button>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {paginatedArticles.map((art) => (
            <ArticleCard key={art.id} art={art} onEdit={handleOpenEdit} onDelete={requestDelete} />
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

      {/* 6. Article editor modal */}
      {showForm && (
        <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby={`${uid}-form-title`}>
          <button
            type="button"
            className={styles.backdrop}
            onClick={() => !busy && setShowForm(false)}
            aria-label="Close editor"
          />
          <form onSubmit={handleSubmitForm} className={styles.formPanel}>
            <div className={styles.formHeader}>
              <h3 id={`${uid}-form-title`} className={styles.formTitle}>
                {editingId ? 'Edit article' : 'Write a new article'}
              </h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowForm(false)}
                disabled={busy}
                aria-label="Close"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.formBody}>
              <div className={styles.formRow}>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-title`} className={styles.label}>
                    Title <span className={styles.req}>*</span>
                  </label>
                  <input
                    id={`${uid}-title`}
                    type="text"
                    required
                    className={styles.input}
                    placeholder="e.g. How to crochet your first granny square"
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-cat`} className={styles.label}>
                    Category
                  </label>
                  <select
                    id={`${uid}-cat`}
                    className={styles.input}
                    value={form.category}
                    onChange={(e) => setField('category', e.target.value)}
                  >
                    {!CATEGORIES.includes(form.category) && <option value={form.category}>{form.category}</option>}
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor={`${uid}-summary`} className={styles.label}>
                  Short summary <span className={styles.req}>*</span>
                </label>
                <textarea
                  id={`${uid}-summary`}
                  rows={3}
                  required
                  maxLength={SUMMARY_LIMIT}
                  className={styles.input}
                  placeholder="One or two lines that appear on the blog list, e.g. the yarn, hook size and skill level."
                  value={form.summary}
                  onChange={(e) => setField('summary', e.target.value)}
                />
                <span className={styles.hint}>
                  {form.summary.length}/{SUMMARY_LIMIT}
                </span>
              </div>

              <div className={styles.field}>
                <label htmlFor={`${uid}-content`} className={styles.label}>
                  Full article
                </label>
                <textarea
                  id={`${uid}-content`}
                  rows={7}
                  className={styles.input}
                  placeholder="Materials, stitch counts, step-by-step instructions… Leave empty to use the summary."
                  value={form.content}
                  onChange={(e) => setField('content', e.target.value)}
                />
                <span className={styles.hint}>About {readMinutes(form.content || form.summary)} min read</span>
              </div>

              <div className={styles.field}>
                <label htmlFor={`${uid}-author`} className={styles.label}>
                  Author
                </label>
                <input
                  id={`${uid}-author`}
                  type="text"
                  className={styles.input}
                  value={form.author}
                  onChange={(e) => setField('author', e.target.value)}
                />
              </div>

              <div className={styles.field}>
                <span className={styles.label}>Cover image</span>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  className={styles.hiddenInput}
                  onChange={handleFileChange}
                  tabIndex={-1}
                />
                <button
                  type="button"
                  className={dragging ? `${styles.upload} ${styles.uploadDrag}` : styles.upload}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  disabled={uploadingImage}
                >
                  {uploadingImage ? (
                    <>
                      <RefreshCw size={24} className={styles.spin} aria-hidden="true" />
                      <span className={styles.uploadTitle}>Optimising and uploading…</span>
                    </>
                  ) : form.imageUrl ? (
                    <>
                      <img src={form.imageUrl} alt="Cover preview" className={styles.preview} decoding="async" />
                      <span className={styles.uploadOk}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        Cover saved to Google Drive
                      </span>
                      <span className={styles.uploadSub}>Click or drop another image to replace it</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={28} aria-hidden="true" />
                      <span className={styles.uploadTitle}>Click or drop a photo of your finished piece</span>
                      <span className={styles.uploadSub}>Converted to lightweight WebP before upload</span>
                    </>
                  )}
                </button>
                {form.imageUrl && !uploadingImage && (
                  <button type="button" className={styles.linkBtn} onClick={() => setField('imageUrl', '')}>
                    <ImagePlus size={14} aria-hidden="true" />
                    Remove cover image
                  </button>
                )}
              </div>
            </div>

            <div className={styles.formFoot}>
              <button type="button" className={styles.btnSecondary} onClick={() => setShowForm(false)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className={styles.btnPrimary} disabled={busy}>
                <span>{savingArticle ? 'Saving…' : editingId ? 'Save changes' : 'Publish article'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 7. Delete confirmation */}
      {deleteTarget && (
        <div className={styles.modal} role="alertdialog" aria-modal="true" aria-labelledby={`${uid}-del-title`}>
          <button
            type="button"
            className={styles.backdrop}
            onClick={() => !deleting && setDeleteTarget(null)}
            aria-label="Cancel delete"
          />
          <div className={styles.confirmPanel}>
            <div className={styles.confirmIcon}>
              <Trash2 size={22} aria-hidden="true" />
            </div>
            <h3 id={`${uid}-del-title`} className={styles.confirmTitle}>
              Delete this article?
            </h3>
            <p className={styles.confirmText}>
              “{deleteTarget.title}” will be removed from your blog. This can’t be undone.
            </p>
            <div className={styles.confirmActions}>
              <button type="button" className={styles.btnSecondary} onClick={() => setDeleteTarget(null)} disabled={deleting}>
                Keep article
              </button>
              <button type="button" className={styles.btnDanger} onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete article'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Toast */}
      {toast && (
        <div className={toast.type === 'success' ? styles.toastOk : styles.toastErr} role="status" aria-live="polite">
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <AlertCircle size={18} aria-hidden="true" />
          )}
          <span>{toast.text}</span>
          <button type="button" className={styles.toastClose} onClick={() => setToast(null)} aria-label="Dismiss">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}