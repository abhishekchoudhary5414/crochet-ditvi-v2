'use client';

import React, { memo, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, Heart } from 'lucide-react';
import Sidebar, { DashboardSection } from './Sidebar';
import Header from './Header';
import styles from './AdminLayout.module.css';

interface AdminLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
  breadcrumb?: string;
  activeSection?: DashboardSection;
  onSelectSection?: (section: DashboardSection) => void;
  unreadCount?: number;
}

const NOOP = () => { };
const SESSION_CHECK_MS = 10000;
const SHOW_TOP_AFTER_PX = 400;

/**
 * Crochet-themed background.
 * - Each motif is defined ONCE as a <symbol> and reused with <use>, so the DOM stays tiny.
 * - Stroke colors come from CSS (currentColor), so only global.css variables are used.
 * - memo() with no props: it renders a single time and never again.
 */
const CrochetBackdrop = memo(function CrochetBackdrop() {
  return (
    <div className={styles.decor} aria-hidden="true">
      <svg width="0" height="0" className={styles.defs} focusable="false">
        <defs>
          {/* Ball of yarn with a trailing thread */}
          <symbol id="dc-yarn" viewBox="0 0 160 160">
            <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <circle cx="60" cy="60" r="48" />
              <path d="M14 48 Q60 78 106 48" />
              <path d="M14 72 Q60 102 106 72" />
              <path d="M32 24 Q72 56 96 30" />
              <path d="M22 96 Q50 70 84 104" />
              <path d="M94 94 C120 120 100 135 150 150" />
            </g>
          </symbol>

          {/* Granny square with stitched rows */}
          <symbol id="dc-granny" viewBox="0 0 120 120">
            <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <rect x="4" y="4" width="112" height="112" rx="12" />
              <rect x="24" y="24" width="72" height="72" rx="8" strokeDasharray="7 6" />
              <rect x="44" y="44" width="32" height="32" rx="5" />
              <circle cx="60" cy="60" r="5" />
            </g>
          </symbol>

          {/* Crochet hook */}
          <symbol id="dc-hook" viewBox="0 0 200 40">
            <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 28 L74 25" strokeWidth="8" />
              <path d="M74 25 L172 20" strokeWidth="4" />
              <path d="M172 20 C182 12 194 18 190 27 C188 31 182 29 183 25" strokeWidth="4" />
            </g>
          </symbol>

          {/* Chain stitches */}
          <symbol id="dc-chain" viewBox="0 0 240 40">
            <g fill="none" stroke="currentColor" strokeWidth="3">
              <ellipse cx="22" cy="20" rx="22" ry="12" />
              <ellipse cx="58" cy="20" rx="22" ry="12" />
              <ellipse cx="94" cy="20" rx="22" ry="12" />
              <ellipse cx="130" cy="20" rx="22" ry="12" />
              <ellipse cx="166" cy="20" rx="22" ry="12" />
              <ellipse cx="202" cy="20" rx="22" ry="12" />
            </g>
          </symbol>

          {/* Crochet flower motif */}
          <symbol id="dc-flower" viewBox="0 0 100 100">
            <g fill="none" stroke="currentColor" strokeWidth="3">
              <circle cx="50" cy="22" r="15" />
              <circle cx="74" cy="36" r="15" />
              <circle cx="74" cy="64" r="15" />
              <circle cx="50" cy="78" r="15" />
              <circle cx="26" cy="64" r="15" />
              <circle cx="26" cy="36" r="15" />
              <circle cx="50" cy="50" r="10" />
            </g>
          </symbol>
        </defs>
      </svg>

      <svg className={`${styles.motif} ${styles.mYarn}`} viewBox="0 0 160 160">
        <use href="#dc-yarn" />
      </svg>
      <svg className={`${styles.motif} ${styles.mGranny}`} viewBox="0 0 120 120">
        <use href="#dc-granny" />
      </svg>
      <svg className={`${styles.motif} ${styles.mHook}`} viewBox="0 0 200 40">
        <use href="#dc-hook" />
      </svg>
      <svg className={`${styles.motif} ${styles.mChain}`} viewBox="0 0 240 40">
        <use href="#dc-chain" />
      </svg>
      <svg className={`${styles.motif} ${styles.mFlower}`} viewBox="0 0 100 100">
        <use href="#dc-flower" />
      </svg>
    </div>
  );
});

export default function AdminLayout({
  children,
  pageTitle = 'Studio Overview',
  breadcrumb = 'Ditvi Crochet / Handmade Studio',
  activeSection = 'overview',
  onSelectSection = NOOP,
  unreadCount = 0,
}: AdminLayoutProps) {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  /* Stable callbacks so Sidebar and Header don't re-render needlessly. */
  const toggleCollapse = useCallback(() => setSidebarCollapsed((v) => !v), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const openNotifications = useCallback(
    () => onSelectSection('notifications'),
    [onSelectSection],
  );

  /* Session watchdog: signs out if this session was revoked remotely.
     Skips checks while the tab is hidden and never stacks requests. */
  useEffect(() => {
    let inFlight = false;
    const controller = new AbortController();

    async function verifySession() {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch('/api/admin/sessions', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (res.status === 401) {
          router.push('/admin/login');
          router.refresh();
        }
      } catch {
        // Ignore transient network errors and aborted requests
      } finally {
        inFlight = false;
      }
    }

    verifySession();
    const interval = setInterval(verifySession, SESSION_CHECK_MS);
    document.addEventListener('visibilitychange', verifySession);
    window.addEventListener('focus', verifySession);

    return () => {
      controller.abort(new DOMException('Admin layout unmounted', 'AbortError'));
      clearInterval(interval);
      document.removeEventListener('visibilitychange', verifySession);
      window.removeEventListener('focus', verifySession);
    };
  }, [router]);

  /* "Back to top" visibility: passive listener, one check per frame. */
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setShowTop(window.scrollY > SHOW_TOP_AFTER_PX);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  return (
    <div className={styles.wrapper}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to content
      </a>

      <CrochetBackdrop />

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobile}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
      />

      <div className={`${styles.mainArea} ${sidebarCollapsed ? styles.mainAreaCollapsed : ''}`}>
        <Header
          onOpenMobile={openMobile}
          pageTitle={pageTitle}
          breadcrumb={breadcrumb}
          unreadCount={unreadCount}
          onOpenNotifications={openNotifications}
        />

        <main id="main-content" className={styles.content}>
          <div className={styles.contentInner}>{children}</div>
        </main>

        <footer className={styles.footer}>
          <span className={styles.footerText}>
            Made with <Heart size={14} className={styles.footerHeart} aria-label="love" /> one stitch at a time
          </span>
          <span className={styles.footerBrand}>Ditvi Crochet Studio</span>
        </footer>
      </div>

      <button
        type="button"
        onClick={scrollToTop}
        className={`${styles.topBtn} ${showTop ? styles.topBtnVisible : ''}`}
        aria-label="Back to top"
        title="Back to top"
        tabIndex={showTop ? 0 : -1}
      >
        <ArrowUp size={20} />
      </button>
    </div>
  );
}