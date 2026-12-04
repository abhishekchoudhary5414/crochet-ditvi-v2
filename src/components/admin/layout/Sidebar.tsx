'use client';

import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  LayoutGrid,
  Warehouse,
  ShoppingBag,
  Undo2,
  Users,
  MessageCircleHeart,
  Ticket,
  Search,
  Images,
  BookOpen,
  TrendingUp,
  Bell,
  UserRound,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  PlaySquare,
  Camera,
  Pin,
  Heart,
  type LucideIcon,
} from 'lucide-react';

import siteConfig from '@/data/site-config.json';
import styles from './Sidebar.module.css';

export type DashboardSection =
  | 'overview'
  | 'products'
  | 'add-product'
  | 'categories'
  | 'add-category'
  | 'inventory'
  | 'orders'
  | 'returns'
  | 'customers'
  | 'inquiries'
  | 'coupons'
  | 'seo'
  | 'media'
  | 'blogs'
  | 'youtube'
  | 'instagram'
  | 'pinterest'
  | 'analytics'
  | 'notifications'
  | 'account'
  | 'settings';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
}

type Tone = 'youtube' | 'instagram' | 'pinterest';

interface NavItem {
  label: string;
  section: DashboardSection;
  icon: LucideIcon;
  tone?: Tone;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

/* Hoisted to module scope: created once, never re-allocated on render. */
const NAV: readonly NavGroup[] = [
  {
    title: 'Studio',
    items: [{ label: 'Overview', section: 'overview', icon: LayoutDashboard }],
  },
  {
    title: 'Crochet Catalog',
    items: [
      { label: 'Crochet Products', section: 'products', icon: Package },
      { label: 'Add Creation', section: 'add-product', icon: PlusCircle },
      { label: 'Collections', section: 'categories', icon: LayoutGrid },
      { label: 'Add Collection', section: 'add-category', icon: PlusCircle },
      { label: 'Yarn & Stock', section: 'inventory', icon: Warehouse },
    ],
  },
  {
    title: 'Orders',
    items: [
      { label: 'All Orders', section: 'orders', icon: ShoppingBag },
      { label: 'Returns & Refunds', section: 'returns', icon: Undo2 },
    ],
  },
  {
    title: 'Community',
    items: [
      { label: 'Crochet Lovers', section: 'customers', icon: Users },
      { label: 'Custom Requests', section: 'inquiries', icon: MessageCircleHeart },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { label: 'Offers & Coupons', section: 'coupons', icon: Ticket },
      { label: 'SEO Studio', section: 'seo', icon: Search },
      { label: 'Photo Gallery', section: 'media', icon: Images },
      { label: 'Patterns & Blogs', section: 'blogs', icon: BookOpen },
    ],
  },
  {
    title: 'Social Media',
    items: [
      { label: 'YouTube Posts', section: 'youtube', icon: PlaySquare, tone: 'youtube' },
      { label: 'Instagram Posts', section: 'instagram', icon: Camera, tone: 'instagram' },
      { label: 'Pinterest Posts', section: 'pinterest', icon: Pin, tone: 'pinterest' },
    ],
  },
  {
    title: 'Insights & Settings',
    items: [
      { label: 'Sales Analytics', section: 'analytics', icon: TrendingUp },
      { label: 'Notifications', section: 'notifications', icon: Bell },
      { label: 'Account', section: 'account', icon: UserRound },
      { label: 'Shop Settings', section: 'settings', icon: Settings },
    ],
  },
];

/* Memoized so only the items whose `active` flag changes re-render. */
const NavButton = memo(function NavButton({
  item,
  active,
  compact,
  onSelect,
}: {
  item: NavItem;
  active: boolean;
  compact: boolean;
  onSelect: (section: DashboardSection) => void;
}) {
  const Icon = item.icon;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(item.section)}
        className={`${styles.navBtn} ${active ? styles.navBtnActive : ''}`}
        data-tone={item.tone}
        title={compact ? item.label : undefined}
        aria-label={compact ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
      >
        <span className={styles.iconChip}>
          <Icon size={18} strokeWidth={2} aria-hidden="true" />
        </span>
        {!compact && <span className={styles.navLabel}>{item.label}</span>}
      </button>
    </li>
  );
});

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeSection,
  onSelectSection,
}: SidebarProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(new Set());

  /* The mobile drawer is always full width, so ignore `collapsed` while it is open. */
  const compact = collapsed && !mobileOpen;
  const searching = query.trim().length > 0;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV;
    return NAV.map((g) => ({
      ...g,
      items: g.items.filter((i) => i.label.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  /* Drawer: close on Escape and lock page scroll while open. */
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseMobile();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = useCallback(
    (section: DashboardSection) => {
      onSelectSection(section);
      onCloseMobile();
    },
    [onSelectSection, onCloseMobile],
  );

  const toggleGroup = useCallback((title: string) => {
    setClosedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch (e) {
      console.error(e);
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  }, [router]);

  return (
    <>
      {mobileOpen && <div className={styles.overlay} onClick={onCloseMobile} aria-hidden="true" />}

      <aside
        className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''} ${mobileOpen ? styles.sidebarOpenMobile : ''
          }`}
        aria-label="Admin navigation"
      >
        {/* Brand */}
        <div className={styles.logoArea}>
          <Link
            href="/admin/dashboard"
            className={styles.logoLink}
            onClick={(e) => {
              e.preventDefault();
              handleSelect('overview');
            }}
          >
            <div className={styles.logoWrap}>
              {siteConfig?.brand?.logo ? (
                <Image
                  src={siteConfig.brand.logo}
                  alt="Ditvi Crochet logo"
                  width={36}
                  height={36}
                  style={{ objectFit: 'contain' }}
                  priority
                />
              ) : (
                <Heart size={20} aria-hidden="true" />
              )}
            </div>
            {!compact && (
              <div className={styles.brandInfo}>
                <span className={styles.brandName}>Ditvi Crochet</span>
                <span className={styles.brandRole}>Handmade Studio Admin</span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onToggleCollapse}
            className={styles.collapseToggle}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className={styles.mobileCloseBtn}
            title="Close menu"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Quick find */}
        <div className={styles.searchArea}>
          {compact ? (
            <button
              type="button"
              className={styles.searchIconBtn}
              onClick={onToggleCollapse}
              title="Search menu"
              aria-label="Search menu"
            >
              <Search size={18} />
            </button>
          ) : (
            <label className={styles.searchBox}>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a section…"
                className={styles.searchInput}
                aria-label="Find a section"
              />
            </label>
          )}
        </div>

        {/* Navigation */}
        <nav className={styles.navContainer}>
          {groups.length === 0 && !compact && (
            <p className={styles.empty}>No section matches “{query.trim()}”. Try “orders” or “yarn”.</p>
          )}

          {groups.map((group) => {
            const open = compact || searching || !closedGroups.has(group.title);
            return (
              <div key={group.title} className={styles.group}>
                {!compact ? (
                  <button
                    type="button"
                    className={styles.sectionHeader}
                    onClick={() => toggleGroup(group.title)}
                    aria-expanded={open}
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      size={14}
                      className={`${styles.caret} ${open ? '' : styles.caretClosed}`}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <div className={styles.divider} />
                )}

                <div className={`${styles.groupBody} ${open ? styles.groupBodyOpen : ''}`}>
                  <ul className={styles.navList}>
                    {group.items.map((item) => (
                      <NavButton
                        key={item.section}
                        item={item}
                        active={activeSection === item.section}
                        compact={compact}
                        onSelect={handleSelect}
                      />
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Profile */}
        <div className={styles.profileArea}>
          <div className={styles.profileInfo}>
            <div className={styles.avatar}>D</div>
            {!compact && (
              <div className={styles.profileMeta}>
                <span className={styles.profileName}>Ditvi Admin</span>
                <span className={styles.profileEmail}>{siteConfig?.contact?.email}</span>
              </div>
            )}
          </div>
          {!compact && (
            <button
              type="button"
              onClick={handleLogout}
              className={styles.logoutBtn}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
        {compact && (
          <button
            type="button"
            onClick={handleLogout}
            className={`${styles.logoutBtn} ${styles.logoutCompact}`}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        )}
      </aside>
    </>
  );
}