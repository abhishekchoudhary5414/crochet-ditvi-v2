'use client';

import { memo, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ChevronRight,
  Heart,
  Loader2,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/india-localization';
import { getCart, getWishlist } from '@/lib/store-sync';
import styles from './Navbar.module.css';
import LogoImage from '../../../public/logo/logo.svg';

/* ---------- static data (allocated once) ---------- */

const BRAND_NAME = 'Ditvi Crochet';
const BRAND_TAGLINE = 'Handmade with love';

const NAV = [
  { href: '/', label: 'Home', match: (p: string) => p === '/' },
  { href: '/shop', label: 'Shop Crochet', match: (p: string) => p.startsWith('/shop') || p.startsWith('/product') },
  { href: '/#categories', label: 'Categories' },
  { href: '/about', label: 'About', match: (p: string) => p === '/about' },
  { href: '/blog', label: 'Blog', match: (p: string) => p.startsWith('/blog') },
  { href: '/contact', label: 'Contact', match: (p: string) => p === '/contact' },
] as const;

const POPULAR = ['Amigurumi', 'Crochet bags', 'Baby blankets', 'Flowers', 'Keychains'] as const;

interface Product {
  id: string | number;
  slug: string;
  name: string;
  primaryImage?: string;
  price?: number;
  rootPrice?: number;
}

/* ---------- small memoised pieces ---------- */

const Badge = memo(function Badge({ count, danger }: { count: number; danger?: boolean }) {
  if (count <= 0) return null;
  // key re-mounts the badge so the pop animation plays whenever the count changes
  return (
    <span key={count} className={`${styles.badge} ${danger ? styles.badgeDanger : ''}`}>
      {count > 99 ? '99+' : count}
    </span>
  );
});

const SearchResults = memo(function SearchResults({
  query,
  results,
  searching,
  compact,
  onNavigate,
}: {
  query: string;
  results: Product[];
  searching: boolean;
  compact?: boolean;
  onNavigate: () => void;
}) {
  const q = query.trim();
  return (
    <div className={compact ? styles.resultsCompact : styles.results}>
      {!compact && (
        <div className={styles.resultsHead}>
          <span>Matching crochet pieces</span>
          <span className={styles.resultsCount}>
            {searching ? 'Searching…' : `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
          </span>
        </div>
      )}

      {results.length > 0 ? (
        <>
          {results.map((p) => {
            const price = p.price ?? p.rootPrice;
            return (
              <Link key={p.id} href={`/product/${p.slug}`} className={styles.resultItem} onClick={onNavigate}>
                <span className={styles.thumb}>
                  {p.primaryImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.primaryImage} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <Package size={20} />
                  )}
                </span>
                <span className={styles.resultText}>
                  <span className={styles.resultName}>{p.name}</span>
                  <span className={styles.resultMeta}>Handmade crochet</span>
                </span>
                {price != null && <span className={styles.resultPrice}>{formatINR(price)}</span>}
                <ChevronRight size={16} className={styles.resultChevron} />
              </Link>
            );
          })}
          <Link href={`/shop?search=${encodeURIComponent(q)}`} className={styles.viewAll} onClick={onNavigate}>
            <span>See all results in the shop</span>
            <ArrowRight size={15} />
          </Link>
        </>
      ) : searching ? (
        <div className={styles.status}>
          <Loader2 size={22} className={styles.spin} />
          <p>Searching our collection…</p>
        </div>
      ) : (
        <div className={styles.status}>
          <p>
            No crochet pieces match “<strong>{q}</strong>”. Try “amigurumi” or “bag”.
          </p>
        </div>
      )}
    </div>
  );
});

/* ---------- navbar ---------- */

interface NavbarProps {
  cartCount?: number;
}

export default function Navbar({ cartCount = 0 }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [liveCart, setLiveCart] = useState(cartCount);
  const [liveWishlist, setLiveWishlist] = useState(0);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  /* Live search: debounced, cancels stale requests, keeps at most 6 results */
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = res.ok ? await res.json() : null;
        setResults((data?.products ?? []).slice(0, 6));
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setResults([]);
      }
      setSearching(false);
    }, 220);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  /* Cart + wishlist counters (event names kept so existing code keeps working) */
  useEffect(() => {
    const sync = () => {
      const total = getCart().reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
      setLiveCart(total || cartCount);
      setLiveWishlist(getWishlist().length);
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('ditvi-crochet_cart_updated', sync);
    window.addEventListener('ditvi-crochet_wishlist_updated', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('ditvi-crochet_cart_updated', sync);
      window.removeEventListener('ditvi-crochet_wishlist_updated', sync);
    };
  }, [cartCount]);

  /* Header shadow after scrolling (rAF-throttled, state only changes on threshold) */
  useEffect(() => {
    let ticking = false;
    let last = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const next = window.scrollY > 8;
        if (next !== last) {
          last = next;
          setScrolled(next);
        }
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Close everything on route change */
  useEffect(() => {
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  /* Focus search input when the bar opens */
  useEffect(() => {
    if (searchOpen) requestAnimationFrame(() => searchInputRef.current?.focus());
  }, [searchOpen]);

  /* Drawer: lock page scroll, focus close button */
  useEffect(() => {
    if (!drawerOpen) return;
    document.body.style.overflow = 'hidden';
    drawerCloseRef.current?.focus();
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  /* Escape closes search / drawer */
  useEffect(() => {
    if (!searchOpen && !drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, drawerOpen]);

  /* Auto-close drawer when resizing up to desktop */
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 993px)');
    const onChange = (e: MediaQueryListEvent) => e.matches && setDrawerOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const closeAll = useCallback(() => {
    setSearchOpen(false);
    setDrawerOpen(false);
    setQuery('');
  }, []);

  const submitSearch = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const q = query.trim();
      if (!q) return;
      setSearchOpen(false);
      setDrawerOpen(false);
      router.push(`/shop?search=${encodeURIComponent(q)}`);
    },
    [query, router]
  );

  const hasQuery = query.trim().length > 0;

  const drawerActions = [
    { href: '/account', label: 'My account', Icon: User, count: 0 },
    { href: '/wishlist', label: 'Wishlist', Icon: Heart, count: liveWishlist },
    { href: '/cart', label: 'Cart', Icon: ShoppingBag, count: liveCart },
    { href: '/track-order', label: 'Track order', Icon: Truck, count: 0 },
  ];

  return (
    <header className={styles.header} data-scrolled={scrolled || undefined}>
      <div className={styles.container}>
        <div className={styles.leftGroup}>
          <button
            type="button"
            className={styles.mobileToggle}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
          >
            <Menu size={26} />
          </button>

          <Link href="/" className={styles.logo} aria-label={`${BRAND_NAME} home`}>
            <span className={styles.logoMark}>
              <Image src={LogoImage} alt="" width={44} height={44} className={styles.logoImg} priority />
            </span>
            <span className={styles.logoText}>
              <span className={styles.logoMain}>{BRAND_NAME}</span>
              <span className={styles.logoSub}>
                <Sparkles size={11} />
                {BRAND_TAGLINE}
              </span>
            </span>
          </Link>
        </div>

        <nav className={styles.navDesktop} aria-label="Main">
          {NAV.map((item) => {
            const active = 'match' in item && item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search crochet products"
            aria-expanded={searchOpen}
          >
            {searchOpen ? <X size={21} /> : <Search size={21} />}
          </button>
          <Link href="/account" className={styles.iconBtn} aria-label="My account">
            <User size={21} />
          </Link>
          <Link href="/wishlist" className={`${styles.iconBtn} ${styles.wishBtn}`} aria-label="Wishlist">
            <Heart size={21} />
            <Badge count={liveWishlist} danger />
          </Link>
          <Link href="/cart" className={`${styles.iconBtn} ${styles.cartBtn}`} aria-label="Shopping cart">
            <ShoppingBag size={21} />
            <Badge count={liveCart} />
          </Link>
        </div>
      </div>

      {searchOpen && (
        <div className={styles.searchOverlay}>
          <div className={styles.searchContainer}>
            <form className={styles.searchForm} onSubmit={submitSearch} role="search">
              <div className={styles.searchField}>
                <Search size={19} className={styles.searchFieldIcon} />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search amigurumi, bags, blankets, flowers…"
                  className={styles.searchInput}
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Search crochet products"
                />
                {searching && <Loader2 size={16} className={`${styles.spin} ${styles.searchSpinner}`} />}
                {query && (
                  <button type="button" className={styles.clearBtn} onClick={() => setQuery('')} aria-label="Clear search">
                    <X size={15} />
                  </button>
                )}
              </div>
              <button type="submit" className={styles.searchSubmit}>
                <span className={styles.searchSubmitText}>View all</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>

          {hasQuery ? (
            <SearchResults query={query} results={results} searching={searching} onNavigate={closeAll} />
          ) : (
            <div className={styles.popular}>
              <span className={styles.popularLabel}>Popular searches</span>
              <div className={styles.chips}>
                {POPULAR.map((term) => (
                  <button key={term} type="button" className={styles.chip} onClick={() => setQuery(term)}>
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className={styles.backdrop} data-open={drawerOpen || undefined} onClick={() => setDrawerOpen(false)} aria-hidden="true" />

      <aside className={styles.drawer} data-open={drawerOpen || undefined} role="dialog" aria-modal="true" aria-label="Menu">
        <div className={styles.drawerHeader}>
          <div className={styles.drawerBrand}>
            <span className={styles.logoMark}>
              <Image src={LogoImage} alt="" width={40} height={40} className={styles.logoImg} />
            </span>
            <span>
              <span className={styles.drawerBrandName}>{BRAND_NAME}</span>
              <span className={styles.drawerBrandSub}>{BRAND_TAGLINE}</span>
            </span>
          </div>
          <button ref={drawerCloseRef} type="button" className={styles.drawerClose} onClick={() => setDrawerOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <div className={styles.drawerBody}>
          <form className={styles.drawerSearch} onSubmit={submitSearch} role="search">
            <div className={styles.searchField}>
              <Search size={18} className={styles.searchFieldIcon} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search crochet products…"
                className={styles.searchInput}
                autoComplete="off"
                aria-label="Search crochet products"
              />
              {searching && <Loader2 size={15} className={`${styles.spin} ${styles.searchSpinner}`} />}
            </div>
            {hasQuery && (
              <SearchResults query={query} results={results} searching={searching} compact onNavigate={closeAll} />
            )}
          </form>

          <nav className={styles.drawerNav} aria-label="Mobile">
            {NAV.map((item) => {
              const active = 'match' in item && item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`${styles.drawerLink} ${active ? styles.drawerLinkActive : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <span>{item.label}</span>
                  <ChevronRight size={18} />
                </Link>
              );
            })}
          </nav>

          <div className={styles.drawerActions}>
            {drawerActions.map(({ href, label, Icon, count }) => (
              <Link key={href} href={href} onClick={() => setDrawerOpen(false)} className={styles.drawerAction}>
                <Icon size={20} />
                <span>{label}</span>
                {count > 0 && <span className={styles.drawerCount}>{count}</span>}
              </Link>
            ))}
          </div>

          <p className={styles.drawerFoot}>
            <Heart size={14} />
            Every piece is crocheted by hand, one stitch at a time.
          </p>
        </div>
      </aside>
    </header>
  );
}