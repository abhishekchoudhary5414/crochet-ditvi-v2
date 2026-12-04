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
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Heart,
  Inbox,
  Link2,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
  CalendarCheck,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCSV, exportToXLSX } from '@/lib/export-utils';
import styles from './InquiriesSection.module.css';

/* ───────────────────────── Types ───────────────────────── */

type Status = 'UNREAD' | 'CONTACTED' | 'INTERESTED' | 'REPLIED' | 'READ' | 'SPAM';
type StatusFilter = 'all' | Lowercase<Status>;
type Tab = 'contact' | 'whatsapp';

interface Submission {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
  message: string;
  status: Status;
  createdAt: string;
}

interface WhatsAppClick {
  id: string;
  source?: string | null;
  productId?: string | null;
  productTitle?: string | null;
  phoneNumber?: string | null;
  pageUrl?: string | null;
  referrer?: string | null;
  createdAt: string;
}

interface WhatsAppStats {
  total: number;
  today: number;
  sources: { source: string; count: number }[];
}

/* ─────────────── Module-level constants (created once) ─────────────── */

const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatDate(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : dateTimeFormat.format(d);
}

const STATUSES: Status[] = ['UNREAD', 'CONTACTED', 'INTERESTED', 'REPLIED', 'READ', 'SPAM'];

const STATUS_LABEL: Record<Status, string> = {
  UNREAD: 'Unread',
  CONTACTED: 'Contacted',
  INTERESTED: 'Interested',
  REPLIED: 'Replied',
  READ: 'Read',
  SPAM: 'Spam',
};

const STATUS_CLASS: Record<Status, string> = {
  UNREAD: 'stUnread',
  CONTACTED: 'stContacted',
  INTERESTED: 'stInterested',
  REPLIED: 'stReplied',
  READ: 'stRead',
  SPAM: 'stSpam',
};

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'interested', label: 'Interested' },
  { id: 'replied', label: 'Replied' },
  { id: 'read', label: 'Read' },
  { id: 'spam', label: 'Spam' },
];

const SUBJECT_FALLBACK = 'General inquiry';
const EMPTY_WA_STATS: WhatsAppStats = { total: 0, today: 0, sources: [] };
const SKELETON_ROWS = [0, 1, 2, 3];

const CONTACT_HEADERS = ['Date & Time', 'Sender Name', 'Email', 'Phone', 'Subject', 'Status', 'Message'];
const WA_HEADERS = ['Date & Time', 'Source', 'Product / Context', 'Target Number', 'Page URL', 'Referrer'];

/* ───────────────────────── Helpers ───────────────────────── */

function paginate<T>(items: T[], page: number, size: number | 'all') {
  const max = size === 'all' ? 1 : Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, max);
  return {
    page: current,
    items: size === 'all' ? items : items.slice((current - 1) * size, current * size),
  };
}

function mailLink(s: Submission) {
  const subject = `Re: ${s.subject || 'Your Ditvi Crochet inquiry'}`;
  return `mailto:${s.email}?subject=${encodeURIComponent(subject)}`;
}

function whatsAppLink(s: Submission) {
  let digits = (s.phone || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) digits = `91${digits}`; // wa.me needs a country code
  const text = `Hi ${s.name}! This is Ditvi Crochet. Thank you for your message about "${s.subject || 'our handmade crochet pieces'
    }". How can we help?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function telLink(s: Submission) {
  const num = (s.phone || '').replace(/[^\d+]/g, '');
  return num ? `tel:${num}` : null;
}

function sourceLabel(source?: string | null) {
  if (!source) return 'Unknown';
  if (source === 'floating_button') return 'Floating chat button';
  if (source === 'footer_link') return 'Footer link';
  return source.replace(/_/g, ' ');
}

/* ───────────────────────── Small components ───────────────────────── */

function StatusSelect({
  value,
  onChange,
  label,
}: {
  value: Status;
  onChange: (next: Status) => void;
  label: string;
}) {
  return (
    <select
      className={`${styles.statusSelect} ${styles[STATUS_CLASS[value]] ?? ''}`}
      value={value}
      onChange={(e) => onChange(e.target.value as Status)}
      aria-label={label}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABEL[s]}
        </option>
      ))}
    </select>
  );
}

interface RowProps {
  sub: Submission;
  onView: (sub: Submission) => void;
  onStatus: (id: string, status: Status) => void;
  onDelete: (sub: Submission) => void;
}

const SubmissionRow = memo(function SubmissionRow({ sub, onView, onStatus, onDelete }: RowProps) {
  const wa = whatsAppLink(sub);
  const tel = telLink(sub);
  const unread = sub.status === 'UNREAD';

  return (
    <li className={`${styles.msgRow} ${unread ? styles.rowUnread : ''}`}>
      <div className={styles.cellSender}>
        <span className={styles.senderName}>{sub.name}</span>
        <span className={styles.senderEmail}>{sub.email}</span>
        {tel && (
          <a className={styles.phoneLink} href={tel}>
            <Phone size={12} aria-hidden="true" />
            {sub.phone}
          </a>
        )}
      </div>

      <button
        type="button"
        className={styles.cellMessage}
        onClick={() => onView(sub)}
        aria-label={`Open message from ${sub.name}`}
      >
        <span className={styles.subject}>{sub.subject || SUBJECT_FALLBACK}</span>
        <span className={styles.snippet}>{sub.message}</span>
        <span className={styles.time}>
          <Clock size={12} aria-hidden="true" />
          {formatDate(sub.createdAt)}
        </span>
      </button>

      <div className={styles.cellStatus}>
        <StatusSelect
          value={sub.status}
          onChange={(next) => onStatus(sub.id, next)}
          label={`Status for ${sub.name}`}
        />
      </div>

      <div className={styles.cellActions}>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={() => onView(sub)}
          title="View message"
          aria-label="View message"
        >
          <Eye size={17} aria-hidden="true" />
        </button>
        <a
          className={`${styles.iconBtn} ${styles.iconMail}`}
          href={mailLink(sub)}
          title="Reply by email"
          aria-label="Reply by email"
        >
          <Mail size={17} aria-hidden="true" />
        </a>
        {wa ? (
          <a
            className={`${styles.iconBtn} ${styles.iconChat}`}
            href={wa}
            target="_blank"
            rel="noreferrer"
            title="Reply on WhatsApp"
            aria-label="Reply on WhatsApp"
          >
            <MessageCircle size={17} aria-hidden="true" />
          </a>
        ) : (
          <span className={`${styles.iconBtn} ${styles.iconOff}`} aria-hidden="true">
            <MessageCircle size={17} />
          </span>
        )}
        {tel ? (
          <a
            className={`${styles.iconBtn} ${styles.iconCall}`}
            href={tel}
            title={`Call ${sub.name}`}
            aria-label={`Call ${sub.name}`}
          >
            <Phone size={17} aria-hidden="true" />
          </a>
        ) : (
          <span className={`${styles.iconBtn} ${styles.iconOff}`} aria-hidden="true">
            <Phone size={17} />
          </span>
        )}
        <button
          type="button"
          className={`${styles.iconBtn} ${styles.iconDanger}`}
          onClick={() => onDelete(sub)}
          title="Delete message"
          aria-label="Delete message"
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
});

const ClickRow = memo(function ClickRow({ click }: { click: WhatsAppClick }) {
  return (
    <li className={styles.waRow}>
      <div className={styles.waCell} data-label="When">
        <span className={styles.time}>
          <Clock size={12} aria-hidden="true" />
          {formatDate(click.createdAt)}
        </span>
      </div>
      <div className={styles.waCell} data-label="Started from">
        <span className={styles.sourceTag}>
          <MessageCircle size={13} aria-hidden="true" />
          {sourceLabel(click.source)}
        </span>
      </div>
      <div className={styles.waCell} data-label="Page">
        {click.pageUrl ? (
          <a
            className={styles.urlLink}
            href={click.pageUrl}
            target="_blank"
            rel="noreferrer"
            title={click.pageUrl}
          >
            <ExternalLink size={13} aria-hidden="true" />
            <span className={styles.urlText}>{click.pageUrl}</span>
          </a>
        ) : (
          <span className={styles.dimText}>Not recorded</span>
        )}
        {(click.productTitle || click.productId) && (
          <span className={styles.productNote}>{click.productTitle || click.productId}</span>
        )}
      </div>
      <div className={styles.waCell} data-label="Came from">
        {click.referrer ? (
          <span className={styles.urlText} title={click.referrer}>
            {click.referrer}
          </span>
        ) : (
          <span className={styles.dimText}>Direct visit</span>
        )}
      </div>
    </li>
  );
});

function MessageSkeleton() {
  return (
    <>
      {SKELETON_ROWS.map((n) => (
        <li key={n} className={styles.msgRow} aria-hidden="true">
          <div className={styles.skelStack}>
            <div className={`${styles.skelLine} ${styles.skelMid} ${styles.skel}`} />
            <div className={`${styles.skelLine} ${styles.skelLong} ${styles.skel}`} />
          </div>
          <div className={styles.skelStack}>
            <div className={`${styles.skelLine} ${styles.skelShort} ${styles.skel}`} />
            <div className={`${styles.skelLine} ${styles.skelLong} ${styles.skel}`} />
          </div>
          <div className={`${styles.skelPill} ${styles.skel}`} />
          <div className={`${styles.skelPill} ${styles.skelWide} ${styles.skel}`} />
        </li>
      ))}
    </>
  );
}

function ClickSkeleton() {
  return (
    <>
      {SKELETON_ROWS.map((n) => (
        <li key={n} className={styles.waRow} aria-hidden="true">
          <div className={`${styles.skelLine} ${styles.skelMid} ${styles.skel}`} />
          <div className={`${styles.skelPill} ${styles.skel}`} />
          <div className={`${styles.skelLine} ${styles.skelLong} ${styles.skel}`} />
          <div className={`${styles.skelLine} ${styles.skelMid} ${styles.skel}`} />
        </li>
      ))}
    </>
  );
}

/* ───────────────────────── Main component ───────────────────────── */

export default function InquiriesSection() {
  const [activeTab, setActiveTab] = useState<Tab>('contact');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [clicks, setClicks] = useState<WhatsAppClick[]>([]);
  const [waStats, setWaStats] = useState<WhatsAppStats>(EMPTY_WA_STATS);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingWa, setLoadingWa] = useState(true);

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);

  const [toast, setToast] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Submission | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [contactPage, setContactPage] = useState(1);
  const [contactPageSize, setContactPageSize] = useState<number | 'all'>(10);
  const [waPage, setWaPage] = useState(1);
  const [waPageSize, setWaPageSize] = useState<number | 'all'>(10);

  const contactsAbort = useRef<AbortController | null>(null);
  const waAbort = useRef<AbortController | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  /* ── Feedback toast ── */
  const showFeedback = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  /* ── Data loading (contacts re-fetch on filter; WhatsApp only on mount/refresh) ── */
  const fetchContacts = useCallback(
    async (f: StatusFilter) => {
      contactsAbort.current?.abort();
      const ctrl = new AbortController();
      contactsAbort.current = ctrl;
      setLoadingContacts(true);
      try {
        const res = await fetch(`/api/admin/contact-submissions?filter=${f}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        setSubmissions(data.submissions || []);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        console.error(err);
        showFeedback('Could not load messages. Please refresh.');
      } finally {
        if (contactsAbort.current === ctrl) setLoadingContacts(false);
      }
    },
    [showFeedback]
  );

  const fetchWhatsApp = useCallback(async () => {
    waAbort.current?.abort();
    const ctrl = new AbortController();
    waAbort.current = ctrl;
    setLoadingWa(true);
    try {
      const res = await fetch('/api/admin/whatsapp-analytics', { signal: ctrl.signal });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setClicks(data.clicks || []);
      setWaStats(data.stats || EMPTY_WA_STATS);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      console.error(err);
      showFeedback('Could not load WhatsApp chats. Please refresh.');
    } finally {
      if (waAbort.current === ctrl) setLoadingWa(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    fetchContacts(filter);
  }, [filter, fetchContacts]);

  useEffect(() => {
    fetchWhatsApp();
  }, [fetchWhatsApp]);

  useEffect(
    () => () => {
      contactsAbort.current?.abort();
      waAbort.current?.abort();
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const handleRefresh = useCallback(() => {
    fetchContacts(filter);
    fetchWhatsApp();
  }, [fetchContacts, fetchWhatsApp, filter]);

  /* ── Mutations ── */
  const handleStatusChange = useCallback(
    async (id: string, status: Status, silent = false) => {
      try {
        const res = await fetch('/api/admin/contact-submissions', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, status }),
        });
        if (!res.ok) throw new Error(String(res.status));
        setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
        if (!silent) showFeedback(`Marked as ${STATUS_LABEL[status].toLowerCase()}`);
      } catch {
        showFeedback('Could not update the status');
      }
    },
    [showFeedback]
  );

  const handleView = useCallback(
    (sub: Submission) => {
      setSelectedId(sub.id);
      if (sub.status === 'UNREAD') handleStatusChange(sub.id, 'READ', true);
    },
    [handleStatusChange]
  );

  const requestDelete = useCallback((sub: Submission) => setDeleteTarget(sub), []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/contact-submissions?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(String(res.status));
      const removed = deleteTarget.id;
      setSubmissions((prev) => prev.filter((s) => s.id !== removed));
      setSelectedId((cur) => (cur === removed ? null : cur));
      showFeedback('Message deleted');
    } catch {
      showFeedback('Could not delete the message');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }, [deleteTarget, showFeedback]);

  /* ── Derived data ── */
  const indexed = useMemo(
    () =>
      submissions.map((s) => ({
        s,
        hay: `${s.name} ${s.email} ${s.phone ?? ''} ${s.subject ?? ''} ${s.message}`.toLowerCase(),
      })),
    [submissions]
  );

  const filteredSubmissions = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return submissions;
    return indexed.filter(({ hay }) => hay.includes(q)).map(({ s }) => s);
  }, [indexed, submissions, deferredQuery]);

  const unreadCount = useMemo(
    () => submissions.reduce((n, s) => (s.status === 'UNREAD' ? n + 1 : n), 0),
    [submissions]
  );

  const selected = useMemo(
    () => (selectedId ? submissions.find((s) => s.id === selectedId) ?? null : null),
    [selectedId, submissions]
  );

  const contactPaged = useMemo(
    () => paginate(filteredSubmissions, contactPage, contactPageSize),
    [filteredSubmissions, contactPage, contactPageSize]
  );
  const waPaged = useMemo(() => paginate(clicks, waPage, waPageSize), [clicks, waPage, waPageSize]);

  /* ── Modal keyboard + focus ── */
  const modalOpen = Boolean(selected || deleteTarget);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget) setDeleteTarget(null);
      else setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, deleteTarget]);

  useEffect(() => {
    if (selectedId) closeRef.current?.focus();
  }, [selectedId]);

  /* ── Exports ── */
  const contactRows = useCallback(
    () =>
      filteredSubmissions.map((s) => [
        formatDate(s.createdAt),
        s.name || '',
        s.email || '',
        s.phone || '',
        s.subject || '',
        STATUS_LABEL[s.status] || s.status || '',
        s.message || '',
      ]),
    [filteredSubmissions]
  );

  const waRows = useCallback(
    () =>
      clicks.map((c) => [
        formatDate(c.createdAt),
        sourceLabel(c.source),
        c.productTitle || c.productId || 'General inquiry',
        c.phoneNumber || '',
        c.pageUrl || '',
        c.referrer || 'Direct visit',
      ]),
    [clicks]
  );

  const contactName = `Ditvi_Crochet_Inquiries_${filter.toUpperCase()}`;
  const waName = 'Ditvi_Crochet_WhatsApp_Chats';

  const exportContactCSV = useCallback(
    () => exportToCSV(contactName, CONTACT_HEADERS, contactRows()),
    [contactName, contactRows]
  );
  const exportContactXLSX = useCallback(
    () => exportToXLSX(contactName, CONTACT_HEADERS, contactRows()),
    [contactName, contactRows]
  );
  const exportWaCSV = useCallback(() => exportToCSV(waName, WA_HEADERS, waRows()), [waRows]);
  const exportWaXLSX = useCallback(() => exportToXLSX(waName, WA_HEADERS, waRows()), [waRows]);

  const onContact = activeTab === 'contact';
  const loading = loadingContacts || loadingWa;
  const showContactSkeleton = loadingContacts && submissions.length === 0;
  const showWaSkeleton = loadingWa && clicks.length === 0;
  const selectedWa = selected ? whatsAppLink(selected) : null;
  const selectedTel = selected ? telLink(selected) : null;

  return (
    <section className={styles.container} aria-labelledby="inquiries-title">
      {/* Banner */}
      <header className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>
              <Heart size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 id="inquiries-title" className={styles.title}>
                Customer inquiries
              </h2>
              <p className={styles.subtitle}>
                Messages and WhatsApp chats from people who love Ditvi Crochet pieces.
              </p>
            </div>
          </div>

          <div className={styles.bannerActions}>
            <button
              type="button"
              className={styles.bannerBtn}
              onClick={onContact ? exportContactCSV : exportWaCSV}
              title="Download as CSV"
            >
              <Download size={14} aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              className={styles.bannerBtn}
              onClick={onContact ? exportContactXLSX : exportWaXLSX}
              title="Download as Excel"
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              className={styles.bannerBtn}
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh"
            >
              <RefreshCw size={14} className={loading ? styles.spin : ''} aria-hidden="true" />
              <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className={styles.tabBar} role="tablist" aria-label="Inquiry type">
        <button
          type="button"
          role="tab"
          aria-selected={onContact}
          className={`${styles.tab} ${onContact ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('contact')}
        >
          <Mail size={17} aria-hidden="true" />
          <span>Messages</span>
          {unreadCount > 0 && <span className={styles.badgeNew}>{unreadCount} new</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!onContact}
          className={`${styles.tab} ${!onContact ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('whatsapp')}
        >
          <MessageCircle size={17} aria-hidden="true" />
          <span>WhatsApp chats</span>
          <span className={styles.badgeTotal}>{waStats.total}</span>
        </button>
      </div>

      {onContact ? (
        <div className={styles.panel} role="tabpanel">
          <div className={styles.toolbar}>
            <label className={styles.search}>
              <Search size={16} className={styles.iconPrimary} aria-hidden="true" />
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Search by name, email, phone or message"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setContactPage(1);
                }}
                aria-label="Search messages"
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => {
                    setSearchQuery('');
                    setContactPage(1);
                  }}
                  aria-label="Clear search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          <div className={styles.chips} role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`${styles.chip} ${filter === f.id ? styles.chipActive : ''}`}
                aria-pressed={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  setContactPage(1);
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <p className={styles.meta} aria-live="polite">
            {showContactSkeleton
              ? 'Loading messages…'
              : `${filteredSubmissions.length} ${filteredSubmissions.length === 1 ? 'message' : 'messages'}`}
          </p>

          <div className={styles.listCard}>
            <div className={styles.msgHead} aria-hidden="true">
              <span>Sender</span>
              <span>Message</span>
              <span>Status</span>
              <span className={styles.headRight}>Reply</span>
            </div>

            {showContactSkeleton ? (
              <ul className={styles.list}>
                <MessageSkeleton />
              </ul>
            ) : filteredSubmissions.length === 0 ? (
              <div className={styles.empty}>
                <span className={styles.emptyIcon}>
                  <Inbox size={26} aria-hidden="true" />
                </span>
                <h3 className={styles.emptyTitle}>
                  {searchQuery ? 'No matching messages' : 'No messages here yet'}
                </h3>
                <p>
                  {searchQuery
                    ? 'Try another name, email or word.'
                    : 'Questions about custom orders, yarn and patterns will show up here.'}
                </p>
              </div>
            ) : (
              <ul className={`${styles.list} ${loadingContacts ? styles.dim : ''}`} aria-busy={loadingContacts}>
                {contactPaged.items.map((s) => (
                  <SubmissionRow
                    key={s.id}
                    sub={s}
                    onView={handleView}
                    onStatus={handleStatusChange}
                    onDelete={requestDelete}
                  />
                ))}
              </ul>
            )}

            <TablePagination
              totalItems={filteredSubmissions.length}
              currentPage={contactPaged.page}
              pageSize={contactPageSize}
              onPageChange={setContactPage}
              onPageSizeChange={(size: number | 'all') => {
                setContactPageSize(size);
                setContactPage(1);
              }}
              onExportCSV={exportContactCSV}
              onExportXLSX={exportContactXLSX}
            />
          </div>
        </div>
      ) : (
        <div className={styles.panel} role="tabpanel">
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={`${styles.statIcon} ${styles.toneBrand}`}>
                <MessageCircle size={20} aria-hidden="true" />
              </span>
              <div className={styles.statText}>
                <span className={styles.statLabel}>Total chats started</span>
                <span className={styles.statValue}>{waStats.total}</span>
              </div>
            </div>
            <div className={styles.stat}>
              <span className={`${styles.statIcon} ${styles.toneSuccess}`}>
                <CalendarCheck size={20} aria-hidden="true" />
              </span>
              <div className={styles.statText}>
                <span className={styles.statLabel}>Today</span>
                <span className={styles.statValue}>{waStats.today}</span>
              </div>
            </div>
            {waStats.sources?.map((s) => (
              <div key={s.source} className={styles.stat}>
                <span className={`${styles.statIcon} ${styles.toneInfo}`}>
                  <Link2 size={20} aria-hidden="true" />
                </span>
                <div className={styles.statText}>
                  <span className={styles.statLabel}>{sourceLabel(s.source)}</span>
                  <span className={styles.statValue}>{s.count}</span>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.listCard}>
            <div className={styles.cardTitleRow}>
              <h3 className={styles.cardTitle}>WhatsApp chat log</h3>
              <span className={styles.countPill}>
                {clicks.length} {clicks.length === 1 ? 'chat' : 'chats'}
              </span>
            </div>

            <div className={styles.waHead} aria-hidden="true">
              <span>When</span>
              <span>Started from</span>
              <span>Page</span>
              <span>Came from</span>
            </div>

            {showWaSkeleton ? (
              <ul className={styles.list}>
                <ClickSkeleton />
              </ul>
            ) : clicks.length === 0 ? (
              <div className={styles.empty}>
                <span className={styles.emptyIcon}>
                  <MessageCircle size={26} aria-hidden="true" />
                </span>
                <h3 className={styles.emptyTitle}>No WhatsApp chats yet</h3>
                <p>Taps on the chat button or footer link will be logged here.</p>
              </div>
            ) : (
              <ul className={`${styles.list} ${loadingWa ? styles.dim : ''}`} aria-busy={loadingWa}>
                {waPaged.items.map((c) => (
                  <ClickRow key={c.id} click={c} />
                ))}
              </ul>
            )}

            <TablePagination
              totalItems={clicks.length}
              currentPage={waPaged.page}
              pageSize={waPageSize}
              onPageChange={setWaPage}
              onPageSizeChange={(size: number | 'all') => {
                setWaPageSize(size);
                setWaPage(1);
              }}
              onExportCSV={exportWaCSV}
              onExportXLSX={exportWaXLSX}
            />
          </div>
        </div>
      )}

      {/* Message detail */}
      {selected && (
        <div className={styles.overlay} onClick={() => setSelectedId(null)}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 id="inquiry-modal-title" className={styles.modalTitle}>
                  Message from {selected.name}
                </h3>
                <span className={styles.time}>
                  <Clock size={12} aria-hidden="true" />
                  {formatDate(selected.createdAt)}
                </span>
              </div>
              <button
                ref={closeRef}
                type="button"
                className={styles.closeBtn}
                onClick={() => setSelectedId(null)}
                aria-label="Close"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.detailGrid}>
                <div className={styles.field}>
                  <span className={styles.fieldLabel}>Name</span>
                  <span className={styles.fieldValue}>{selected.name}</span>
                </div>
                <div className={styles.field}>
                  <span className={styles.fieldLabel}>Email</span>
                  <a className={styles.fieldLink} href={`mailto:${selected.email}`}>
                    {selected.email}
                  </a>
                </div>
                <div className={styles.field}>
                  <span className={styles.fieldLabel}>Phone</span>
                  {selectedTel ? (
                    <a className={styles.fieldLink} href={selectedTel}>
                      {selected.phone}
                    </a>
                  ) : (
                    <span className={styles.dimText}>Not provided</span>
                  )}
                </div>
                <div className={styles.field}>
                  <span className={styles.fieldLabel}>Status</span>
                  <StatusSelect
                    value={selected.status}
                    onChange={(next) => handleStatusChange(selected.id, next)}
                    label="Message status"
                  />
                </div>
              </div>

              <div className={styles.field}>
                <span className={styles.fieldLabel}>Subject</span>
                <span className={styles.fieldValue}>{selected.subject || SUBJECT_FALLBACK}</span>
              </div>

              <div className={styles.field}>
                <span className={styles.fieldLabel}>Message</span>
                <div className={styles.messageBox}>{selected.message}</div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <div className={styles.footerGroup}>
                <a className={`${styles.pillBtn} ${styles.pillPrimary}`} href={mailLink(selected)}>
                  <Mail size={15} aria-hidden="true" />
                  <span>Email</span>
                </a>
                {selectedWa && (
                  <a
                    className={`${styles.pillBtn} ${styles.pillSuccess}`}
                    href={selectedWa}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={15} aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {selectedTel && (
                  <a className={`${styles.pillBtn} ${styles.pillInfo}`} href={selectedTel}>
                    <Phone size={15} aria-hidden="true" />
                    <span>Call</span>
                  </a>
                )}
              </div>
              <button
                type="button"
                className={`${styles.pillBtn} ${styles.pillDanger}`}
                onClick={() => requestDelete(selected)}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className={styles.overlay} onClick={() => !deleting && setDeleteTarget(null)}>
          <div
            className={`${styles.modal} ${styles.confirm}`}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            onClick={(e) => e.stopPropagation()}
          >
            <span className={`${styles.emptyIcon} ${styles.confirmIcon}`}>
              <AlertTriangle size={26} aria-hidden="true" />
            </span>
            <h3 id="delete-title" className={styles.emptyTitle}>
              Delete this message?
            </h3>
            <p className={styles.confirmText}>
              The message from {deleteTarget.name} will be removed for good.
            </p>
            <div className={styles.confirmActions}>
              <button
                type="button"
                className={`${styles.pillBtn} ${styles.pillGhost}`}
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Keep message
              </button>
              <button
                type="button"
                className={`${styles.pillBtn} ${styles.pillSolidDanger}`}
                onClick={confirmDelete}
                disabled={deleting}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>{deleting ? 'Deleting…' : 'Delete message'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={styles.toast} role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </section>
  );
}