'use client';

import { memo, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, ExternalLink, Menu, Search, Store, X } from 'lucide-react';
import styles from './Header.module.css';

interface HeaderProps {
  onOpenMobile: () => void;
  pageTitle?: string;
  breadcrumb?: string;
  unreadCount?: number;
  onOpenNotifications?: () => void;
  /** Called with the query when the search is submitted. If omitted, the header navigates to `${searchPath}?search=…` */
  onSearch?: (query: string) => void;
  searchPath?: string;
}

/* Decorative SVG (built once): a dotted yarn thread, a granny square and a yarn ball */
const Decor = memo(function Decor() {
  return (
    <svg
      className={styles.deco}
      viewBox="0 0 420 80"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <symbol id="hd-yarn" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" />
          <path d="M14 38c22 8 50 8 72 0M10 54c24 10 56 10 80 0M22 74c18 6 38 6 56 0M34 14c-8 24-8 48 0 72M62 12c8 26 8 50 0 74" />
          <path d="M84 72c8 6 10 14 4 20" />
        </symbol>
        <symbol id="hd-granny" viewBox="0 0 100 100">
          <rect x="6" y="6" width="88" height="88" rx="10" />
          <rect x="24" y="24" width="52" height="52" rx="6" />
          <circle cx="50" cy="50" r="10" />
          <path d="M6 50h18M76 50h18M50 6v18M50 76v18" />
        </symbol>
      </defs>
      <path className={styles.thread} d="M-10 60C70 10 130 80 210 40S330 10 430 50" />
      <use href="#hd-yarn" x="300" y="8" width="52" height="52" className={styles.decoA} />
      <use href="#hd-granny" x="362" y="26" width="40" height="40" className={styles.decoB} />
    </svg>
  );
});

export default function Header({
  onOpenMobile,
  pageTitle = 'Shop Overview',
  breadcrumb = 'Ditvi Crochet / Admin',
  unreadCount = 0,
  onOpenNotifications,
  onSearch,
  searchPath = '/admin/orders',
}: HeaderProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  /* "/" or Ctrl/Cmd+K focuses search (opens the mobile bar if the input is hidden) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const shortcut = (e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k');
      if (!shortcut) return;
      e.preventDefault();
      const el = inputRef.current;
      if (el && el.offsetParent !== null) el.focus();
      else setSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (searchOpen) requestAnimationFrame(() => inputRef.current?.focus());
  }, [searchOpen]);

  const submit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const q = query.trim();
      if (!q) return;
      if (onSearch) onSearch(q);
      else router.push(`${searchPath}?search=${encodeURIComponent(q)}`);
      setSearchOpen(false);
      inputRef.current?.blur();
    },
    [query, onSearch, router, searchPath]
  );

  const onInputKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Escape') return;
    setQuery('');
    setSearchOpen(false);
    e.currentTarget.blur();
  }, []);

  return (
    <header className={styles.header}>
      <Decor />

      <div className={styles.left}>
        <button type="button" onClick={onOpenMobile} className={styles.menuBtn} aria-label="Open menu">
          <Menu size={22} />
        </button>

        <div className={styles.titleArea}>
          <span className={styles.breadcrumb}>{breadcrumb}</span>
          <h1 className={styles.pageTitle}>{pageTitle}</h1>
        </div>
      </div>

      <div className={styles.right}>
        <form className={styles.search} data-open={searchOpen || undefined} onSubmit={submit} role="search">
          <Search size={17} className={styles.searchIcon} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search orders, yarn products, customers…"
            className={styles.searchInput}
            autoComplete="off"
            spellCheck={false}
            aria-label="Search orders, products and customers"
          />
          {query ? (
            <button type="button" className={styles.clearBtn} onClick={() => setQuery('')} aria-label="Clear search">
              <X size={15} />
            </button>
          ) : (
            <kbd className={styles.kbd} aria-hidden="true">
              /
            </kbd>
          )}
        </form>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.mobileSearchBtn}`}
          onClick={() => setSearchOpen((v) => !v)}
          aria-label={searchOpen ? 'Close search' : 'Open search'}
          aria-expanded={searchOpen}
        >
          {searchOpen ? <X size={19} /> : <Search size={19} />}
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          className={styles.actionBtn}
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          title="Notifications & activity"
        >
          <Bell size={19} />
          {unreadCount > 0 && (
            // key re-mounts the badge so it pops whenever the count changes
            <span key={unreadCount} className={styles.badge}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <Link href="/" target="_blank" rel="noopener noreferrer" className={styles.storeLink} title="Open your shop in a new tab">
          <Store size={17} />
          <span>View shop</span>
          <ExternalLink size={13} className={styles.external} />
        </Link>
      </div>
    </header>
  );
}