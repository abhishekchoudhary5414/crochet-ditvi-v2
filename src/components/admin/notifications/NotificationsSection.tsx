'use client';

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCheck,
  Check,
  FileSpreadsheet,
  FileText,
  KeyRound,
  LogIn,
  RefreshCw,
  Scissors,
  Search,
  ShoppingBag,
  UserPlus,
  X,
} from 'lucide-react';
import TablePagination from '@/components/admin/common/TablePagination';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import styles from './NotificationsSection.module.css';

export interface ActivityNotification {
  id: string;
  title: string;
  description: string;
  type: 'order' | 'security' | 'system' | 'user';
  timestamp: string;
  unread: boolean;
  category?: string;
  email?: string;
}

interface NotificationsSectionProps {
  notifications?: ActivityNotification[];
  onMarkAllRead?: () => void;
}

type FilterId = 'ALL' | 'LOGIN' | 'PASSWORD' | 'ORDER' | 'USER';

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'ALL', label: 'All activity' },
  { id: 'LOGIN', label: 'Logins' },
  { id: 'PASSWORD', label: 'Password resets' },
  { id: 'ORDER', label: 'Yarn orders' },
  { id: 'USER', label: 'Sign-ups' },
];

const EXPORT_HEADERS = ['Category', 'Event Title', 'Customer / Email', 'Description', 'Timestamp'];

/* Created once, reused for every row */
const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit' });
const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });

function matchesFilter(ev: ActivityNotification, filter: FilterId): boolean {
  const category = ev.category || '';
  switch (filter) {
    case 'LOGIN':
      return category === 'Login';
    case 'PASSWORD':
      return category.includes('Password') || category.includes('Forgot');
    case 'ORDER':
      return ev.type === 'order';
    case 'USER':
      return ev.type === 'user' || category === 'Registration';
    default:
      return true;
  }
}

type Kind = 'login' | 'password' | 'order' | 'user';

function getKind(category?: string, type?: string): Kind {
  if (category === 'Login') return 'login';
  if (category && (category.includes('Password') || category.includes('Forgot'))) return 'password';
  if (type === 'order') return 'order';
  return 'user';
}

const KIND_ICON = {
  login: LogIn,
  password: KeyRound,
  order: ShoppingBag,
  user: UserPlus,
} as const;

const KIND_CLASS: Record<Kind, string> = {
  login: styles.toneInfo,
  password: styles.toneWarn,
  order: styles.toneOk,
  user: styles.toneBrand,
};

function dayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return dayFormat.format(date);
}

/* ---------- Single event row ---------- */

const EventItem = memo(function EventItem({
  ev,
  onRead,
}: {
  ev: ActivityNotification;
  onRead: (id: string) => void;
}) {
  const kind = getKind(ev.category, ev.type);
  const Icon = KIND_ICON[kind];
  const parsed = Date.parse(ev.timestamp);

  return (
    <li className={ev.unread ? `${styles.item} ${styles.itemUnread}` : styles.item}>
      <div className={`${styles.iconWrap} ${KIND_CLASS[kind]}`}>
        <Icon size={20} aria-hidden="true" />
      </div>

      <div className={styles.content}>
        <div className={styles.itemTop}>
          <h3 className={styles.itemTitle}>
            {ev.unread && <span className={styles.dot} aria-label="Unread" />}
            {ev.title}
          </h3>
          <time className={styles.itemTime} dateTime={ev.timestamp}>
            {Number.isNaN(parsed) ? ev.timestamp : timeFormat.format(parsed)}
          </time>
        </div>

        <p className={styles.itemDesc}>{ev.description}</p>

        <div className={styles.itemFoot}>
          {ev.category && <span className={styles.tag}>{ev.category}</span>}
          {ev.email && <span className={styles.email}>{ev.email}</span>}
          {ev.unread && (
            <button type="button" className={styles.readBtn} onClick={() => onRead(ev.id)}>
              <Check size={14} aria-hidden="true" />
              <span>Mark as read</span>
            </button>
          )}
        </div>
      </div>
    </li>
  );
});

/* ---------- Main component ---------- */

export default function NotificationsSection({
  notifications: initialNotifications = [],
  onMarkAllRead: initialOnMarkAllRead,
}: NotificationsSectionProps) {
  const [events, setEvents] = useState<ActivityNotification[]>(initialNotifications);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [filterType, setFilterType] = useState<FilterId>('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  const loadAuditLogs = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/admin/audit-logs', { signal });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      if (data.events && data.events.length > 0) setEvents(data.events);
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
    loadAuditLogs(controller.signal);
    return () => controller.abort();
  }, [loadAuditLogs]);

  /* ----- derived data ----- */

  const unreadCount = useMemo(() => events.reduce((n, ev) => n + (ev.unread ? 1 : 0), 0), [events]);

  const filterCounts = useMemo(() => {
    const counts: Record<FilterId, number> = { ALL: events.length, LOGIN: 0, PASSWORD: 0, ORDER: 0, USER: 0 };
    events.forEach((ev) => {
      (['LOGIN', 'PASSWORD', 'ORDER', 'USER'] as const).forEach((f) => {
        if (matchesFilter(ev, f)) counts[f] += 1;
      });
    });
    return counts;
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return events.filter(
      (ev) =>
        (!unreadOnly || ev.unread) &&
        matchesFilter(ev, filterType) &&
        (!q ||
          ev.title.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          (ev.email && ev.email.toLowerCase().includes(q)) ||
          (ev.category && ev.category.toLowerCase().includes(q)))
    );
  }, [events, deferredSearch, filterType, unreadOnly]);

  const totalItems = filteredEvents.length;
  const effectivePageSize = pageSize === 'all' ? totalItems || 1 : pageSize;
  const totalPages = Math.ceil(totalItems / effectivePageSize) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedEvents = useMemo(
    () =>
      pageSize === 'all'
        ? filteredEvents
        : filteredEvents.slice((validCurrentPage - 1) * effectivePageSize, validCurrentPage * effectivePageSize),
    [filteredEvents, pageSize, validCurrentPage, effectivePageSize]
  );

  /* Group the visible page by day */
  const groups = useMemo(() => {
    const map = new Map<string, ActivityNotification[]>();
    paginatedEvents.forEach((ev) => {
      const t = Date.parse(ev.timestamp);
      const label = Number.isNaN(t) ? 'Other' : dayLabel(new Date(t));
      const bucket = map.get(label);
      if (bucket) bucket.push(ev);
      else map.set(label, [ev]);
    });
    return Array.from(map.entries());
  }, [paginatedEvents]);

  /* ----- handlers ----- */

  const handleMarkAllRead = useCallback(() => {
    setEvents((prev) => prev.map((ev) => (ev.unread ? { ...ev, unread: false } : ev)));
    initialOnMarkAllRead?.();
  }, [initialOnMarkAllRead]);

  const handleRead = useCallback((id: string) => {
    setEvents((prev) => prev.map((ev) => (ev.id === id ? { ...ev, unread: false } : ev)));
  }, []);

  const toRows = useCallback(
    () =>
      filteredEvents.map((ev) => [ev.category || 'General', ev.title, ev.email || '—', ev.description, ev.timestamp]),
    [filteredEvents]
  );

  const handleExportCsv = useCallback(
    () => exportToCsv(EXPORT_HEADERS, toRows(), 'ditvi-crochet-activity-log.csv'),
    [toRows]
  );

  const handleExportExcel = useCallback(
    () => exportToExcel(EXPORT_HEADERS, toRows(), 'ditvi-crochet-activity-log.xls'),
    [toRows]
  );

  const resetPage = () => setCurrentPage(1);
  const hasFilters = Boolean(search) || filterType !== 'ALL' || unreadOnly;

  return (
    <div className={styles.container}>
      {/* 1. Header */}
      <header className={styles.header}>
        <div className={styles.headerText}>
          <span className={styles.tagline}>
            <Scissors size={14} aria-hidden="true" />
            Ditvi Crochet · Activity
          </span>
          <h2 className={styles.title}>
            Notifications
            {unreadCount > 0 && <span className={styles.unreadBadge}>{unreadCount} new</span>}
          </h2>
          <p className={styles.subtitle}>
            Customer logins, password resets, sign-ups and handmade orders, all in one timeline.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button type="button" className={styles.btnSecondary} onClick={() => loadAuditLogs()} disabled={loading}>
            <RefreshCw size={16} className={loading ? styles.spin : undefined} aria-hidden="true" />
            <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          <button type="button" className={styles.btnPrimary} onClick={handleMarkAllRead} disabled={unreadCount === 0}>
            <CheckCheck size={16} aria-hidden="true" />
            <span>Mark all as read</span>
          </button>
        </div>
      </header>

      {error && (
        <div className={styles.alert} role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>Couldn’t load the latest activity. Check your connection and try again.</span>
          <button type="button" className={styles.alertBtn} onClick={() => loadAuditLogs()}>
            Try again
          </button>
        </div>
      )}

      {/* 2. Controls */}
      <section className={styles.controls} aria-label="Filter activity">
        <div className={styles.controlsTop}>
          <label className={styles.search}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by customer email, login or order"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              className={styles.searchInput}
              aria-label="Search activity"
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

          <button
            type="button"
            className={unreadOnly ? styles.toggleActive : styles.toggle}
            onClick={() => {
              setUnreadOnly((v) => !v);
              resetPage();
            }}
            aria-pressed={unreadOnly}
          >
            <Bell size={16} aria-hidden="true" />
            <span>Unread only</span>
          </button>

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

        <div className={styles.chips} role="group" aria-label="Filter by activity type">
          {FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={filterType === tab.id ? styles.chipActive : styles.chip}
              onClick={() => {
                setFilterType(tab.id);
                resetPage();
              }}
              aria-pressed={filterType === tab.id}
            >
              {tab.label} <span className={styles.chipCount}>{filterCounts[tab.id]}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Timeline */}
      {loading && events.length === 0 ? (
        <div className={styles.skeletons} aria-busy="true" aria-label="Loading activity">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className={styles.empty}>
          <BellOff size={36} aria-hidden="true" />
          <p className={styles.emptyTitle}>{events.length ? 'No activity matches your filters' : 'No activity yet'}</p>
          <p className={styles.emptyText}>
            {events.length
              ? 'Try another search or activity type.'
              : 'New logins, sign-ups and crochet orders will show up here as they happen.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => {
                setSearch('');
                setFilterType('ALL');
                setUnreadOnly(false);
                resetPage();
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className={styles.timeline}>
          {groups.map(([label, items]) => (
            <section key={label} className={styles.group} aria-label={label}>
              <h3 className={styles.groupTitle}>{label}</h3>
              <ul className={styles.list}>
                {items.map((ev) => (
                  <EventItem key={ev.id} ev={ev} onRead={handleRead} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* 4. Pagination */}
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
    </div>
  );
}