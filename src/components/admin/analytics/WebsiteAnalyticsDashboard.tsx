'use client';

import React, { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownUp,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Globe2,
  Layers,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Search,
  ShoppingBag,
  Smartphone,
  Tablet,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import TablePagination from '@/components/admin/common/TablePagination';
import styles from './WebsiteAnalyticsDashboard.module.css';

/* ---------- constants & types ---------- */

const SITE_URL = 'https://crochet.ditvi.org';
const COLORS = ['var(--primary)', 'var(--secondary)', 'var(--success)', 'var(--info)', 'var(--warning)', 'var(--danger)'];
const TICK = { fontSize: 11, fill: 'var(--text-secondary)' };
const CURSOR = { fill: 'var(--primary-light)', opacity: 0.6 };

type Range = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';
type Tone = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'danger';
type SortDir = 'asc' | 'desc';

interface Summary {
  totalVisitors: number;
  uniqueVisitors: number;
  totalPageViews: number;
  pagesPerVisit: number;
  bounceRate: number;
  conversions: number;
  conversionRate: number;
}

const EMPTY_SUMMARY: Summary = {
  totalVisitors: 0,
  uniqueVisitors: 0,
  totalPageViews: 0,
  pagesPerVisit: 0,
  bounceRate: 0,
  conversions: 0,
  conversionRate: 0,
};

const RANGES: [Range, string][] = [
  ['today', 'Today'],
  ['7d', '7 days'],
  ['30d', '30 days'],
  ['90d', '90 days'],
  ['all', 'All time'],
];

const TONE_CLASS: Record<Tone, string> = {
  primary: styles.tonePrimary,
  secondary: styles.toneSecondary,
  success: styles.toneSuccess,
  info: styles.toneInfo,
  warning: styles.toneWarning,
  danger: styles.toneDanger,
};

const DEVICE_ICON: Record<string, LucideIcon> = { mobile: Smartphone, tablet: Tablet, desktop: Monitor };

const SORT_COLUMNS: { key: string; label: string }[] = [
  { key: 'uniqueVisitors', label: 'Crafters' },
  { key: 'pageViews', label: 'Views' },
  { key: 'conversions', label: 'Orders' },
  { key: 'conversionRate', label: 'Order rate' },
  { key: 'bounceRate', label: 'Bounce' },
];

const nf = new Intl.NumberFormat('en-IN');

/* ---------- helpers ---------- */

function changeText(value: number | null | undefined) {
  if (value == null) return 'No prior data';
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

const shortDate = (v: string) => (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v).slice(5, 10) : String(v));
const clip = (v: string, n = 18) => (v && v.length > n ? `${v.slice(0, n - 1)}…` : v);

async function getJson(url: string, signal: AbortSignal) {
  const res = await fetch(url, { cache: 'no-store', signal });
  if (res.status === 401) throw new Error('Your admin session has expired. Please sign in again.');
  const data = await res.json();
  if (data?.error) throw new Error(data.error);
  return data;
}

/* ---------- small building blocks ---------- */

const ChartTip = memo(function ChartTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tip}>
      <strong className={styles.tipTitle}>{shortDate(label ?? payload[0]?.payload?.name ?? '')}</strong>
      {payload.map((p: any) => (
        <span key={p.dataKey ?? p.name} className={styles.tipRow}>
          <i className={styles.tipDot} data-tone={p.dataKey} />
          {p.name ?? p.dataKey}
          <b>{typeof p.value === 'number' ? nf.format(Math.round(p.value * 10) / 10) : p.value}</b>
        </span>
      ))}
    </div>
  );
});

const Sparkline = memo(function Sparkline({ values }: { values: number[] }) {
  const d = useMemo(() => {
    if (values.length < 2) return null;
    const step = Math.ceil(values.length / 36);
    const pts = values.filter((_, i) => i % step === 0 || i === values.length - 1);
    const min = Math.min(...pts);
    const range = Math.max(...pts) - min || 1;
    const line = `M${pts
      .map((v, i) => `${((i / (pts.length - 1)) * 100).toFixed(1)} ${(26 - ((v - min) / range) * 22).toFixed(1)}`)
      .join(' L')}`;
    return { line, area: `${line} L100 28 L0 28 Z` };
  }, [values]);

  if (!d) return <div className={styles.sparkEmpty} aria-hidden="true" />;
  return (
    <svg className={styles.spark} viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.sparkArea} d={d.area} />
      <path className={styles.sparkLine} d={d.line} />
    </svg>
  );
});

interface MetricProps {
  label: string;
  value: string;
  change?: number | null;
  icon: LucideIcon;
  hint: string;
  tone: Tone;
  spark?: number[];
  invert?: boolean;
}

const MetricCard = memo(function MetricCard({ label, value, change, icon: Icon, hint, tone, spark, invert }: MetricProps) {
  const good = invert ? (change ?? 0) <= 0 : (change ?? 0) >= 0;
  const up = (change ?? 0) >= 0;
  return (
    <article className={`${styles.metricCard} ${TONE_CLASS[tone]}`}>
      <div className={styles.metricTop}>
        <span className={styles.metricIcon}>
          <Icon size={20} aria-hidden="true" />
        </span>
        {change != null && (
          <span className={`${styles.trend} ${good ? styles.trendUp : styles.trendDown}`}>
            {up ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
            {changeText(change)}
          </span>
        )}
      </div>
      <span className={styles.metricLabel}>{label}</span>
      <strong className={styles.metricValue}>{value}</strong>
      <span className={styles.metricHint}>{hint}</span>
      <Sparkline values={spark ?? []} />
    </article>
  );
});

interface PanelProps {
  title: string;
  hint: string;
  span: string;
  loading?: boolean;
  empty?: boolean;
  emptyText: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const Panel = memo(function Panel({ title, hint, span, loading, empty, emptyText, actions, children }: PanelProps) {
  return (
    <section className={`${styles.panel} ${span}`}>
      <header className={styles.panelHeader}>
        <div>
          <h3>{title}</h3>
          <p>{hint}</p>
        </div>
        {actions}
      </header>
      {loading ? <div className={styles.skeleton} aria-hidden="true" /> : empty ? <div className={styles.empty}>{emptyText}</div> : children}
    </section>
  );
});

/* ---------- main component ---------- */

export default function WebsiteAnalyticsDashboard() {
  const [range, setRange] = useState<Range>('30d');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [applied, setApplied] = useState({ range: '30d' as Range, start: '', end: '' });
  const [refreshKey, setRefreshKey] = useState(0);

  const [loadingMain, setLoadingMain] = useState(true);
  const [loadingPages, setLoadingPages] = useState(true);
  const [loadingVisitors, setLoadingVisitors] = useState(true);
  const [error, setError] = useState('');

  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [comparison, setComparison] = useState<Record<string, number | null>>({});
  const [trend, setTrend] = useState<any[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [conversions, setConversions] = useState<any>({ totalConversions: 0, conversionRate: 0, trend: [], events: [] });

  const [pages, setPages] = useState<any[]>([]);
  const [pageTotal, setPageTotal] = useState(0);
  const [visitors, setVisitors] = useState<any[]>([]);
  const [visitorTotal, setVisitorTotal] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);
  const [sort, setSort] = useState('pageViews');
  const [direction, setDirection] = useState<SortDir>('desc');
  const [visitorPage, setVisitorPage] = useState(1);
  const [visitorPageSize, setVisitorPageSize] = useState<number | 'all'>(10);

  const [show, setShow] = useState({ visitors: true, pageViews: true });
  const [copied, setCopied] = useState('');

  const deferredPages = useDeferredValue(pages);

  /* query strings */
  const rangeQuery = useMemo(() => {
    const params = new URLSearchParams({ range: applied.range });
    if (applied.range === 'custom') {
      params.set('start', applied.start);
      params.set('end', applied.end);
    }
    return params.toString();
  }, [applied]);

  const pageQuery = useMemo(() => {
    const params = new URLSearchParams(rangeQuery);
    params.set('pageSize', pageSize === 'all' ? '1000' : String(pageSize));
    params.set('page', String(page));
    params.set('search', search);
    params.set('sort', sort);
    params.set('direction', direction);
    return params.toString();
  }, [rangeQuery, pageSize, page, search, sort, direction]);

  const visitorQuery = useMemo(() => {
    const params = new URLSearchParams(rangeQuery);
    params.set('pageSize', visitorPageSize === 'all' ? '100' : String(visitorPageSize));
    params.set('page', String(visitorPage));
    return params.toString();
  }, [rangeQuery, visitorPageSize, visitorPage]);

  /* debounce search so typing does not hammer the API */
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch((prev) => {
        if (prev !== searchInput) setPage(1);
        return searchInput;
      });
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  /* overview + traffic + conversions: only when the date range changes */
  useEffect(() => {
    const ctrl = new AbortController();
    setLoadingMain(true);
    setError('');
    Promise.all([
      getJson(`/api/admin/analytics/overview?${rangeQuery}`, ctrl.signal),
      getJson(`/api/admin/analytics/traffic?${rangeQuery}`, ctrl.signal),
      getJson(`/api/admin/analytics/conversions?${rangeQuery}`, ctrl.signal),
    ])
      .then(([ov, tr, cv]) => {
        setSummary(ov.summary ?? EMPTY_SUMMARY);
        setComparison(ov.comparison ?? {});
        setTrend(ov.trendSeries || []);
        setSources(tr.sources || []);
        setDevices(tr.devices || []);
        setConversions(cv ?? {});
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err instanceof Error ? err.message : 'Could not load website analytics');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingMain(false);
      });
    return () => ctrl.abort();
  }, [rangeQuery, refreshKey]);

  /* page table: refetch only itself on search, sort, or paging */
  useEffect(() => {
    const ctrl = new AbortController();
    setLoadingPages(true);
    getJson(`/api/admin/analytics/pages?${pageQuery}`, ctrl.signal)
      .then((pg) => {
        setPages(pg.items || []);
        setPageTotal(pg.total || 0);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err instanceof Error ? err.message : 'Could not load page performance');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingPages(false);
      });
    return () => ctrl.abort();
  }, [pageQuery, refreshKey]);

  /* recent visitors */
  useEffect(() => {
    const ctrl = new AbortController();
    setLoadingVisitors(true);
    getJson(`/api/admin/analytics/visitors?${visitorQuery}`, ctrl.signal)
      .then((vi) => {
        setVisitors(vi.items || []);
        setVisitorTotal(vi.total || 0);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err instanceof Error ? err.message : 'Could not load visitors');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingVisitors(false);
      });
    return () => ctrl.abort();
  }, [visitorQuery, refreshKey]);

  /* handlers */
  const pickRange = useCallback((key: Range) => {
    setRange(key);
    setApplied({ range: key, start: '', end: '' });
    setPage(1);
    setVisitorPage(1);
  }, []);

  const applyCustom = useCallback(() => {
    if (!start || !end) return setError('Choose both a start and an end date.');
    if (start > end) return setError('The start date must be on or before the end date.');
    setError('');
    setRange('custom');
    setApplied({ range: 'custom', start, end });
    setPage(1);
    setVisitorPage(1);
  }, [start, end]);

  const changeSort = useCallback(
    (key: string) => {
      if (key === sort) setDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
      else {
        setSort(key);
        setDirection('desc');
      }
      setPage(1);
    },
    [sort]
  );

  const copyUrl = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      /* clipboard may be blocked */
    }
  }, []);

  const exportPages = useCallback(() => {
    const headers = ['Page URL', 'Page Title', 'Unique Crafters', 'Page Views', 'Orders', 'Order Rate', 'Bounce Rate', 'Avg Time on Page (sec)'];
    const rows = pages.map((r) => [
      r.pageUrl,
      r.pageTitle,
      r.uniqueVisitors,
      r.pageViews,
      r.conversions,
      `${r.conversionRate.toFixed(2)}%`,
      `${r.bounceRate.toFixed(2)}%`,
      r.avgTimeOnPage.toFixed(0),
    ]);
    const csv = [headers, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ditvi-crochet-page-performance.csv';
    link.click();
    URL.revokeObjectURL(url);
  }, [pages]);

  /* derived chart data */
  const sparks = useMemo(
    () => ({
      visitors: trend.map((t) => t.visitors ?? 0),
      pageViews: trend.map((t) => t.pageViews ?? 0),
      ppv: trend.map((t) => ((t.visitors ?? 0) > 0 ? (t.pageViews ?? 0) / t.visitors : 0)),
    }),
    [trend]
  );

  const topPages = useMemo(
    () =>
      [...deferredPages]
        .sort((a, b) => b.pageViews - a.pageViews)
        .slice(0, 6)
        .map((p) => ({
          key: p.pagePath || p.pageUrl || p.pageTitle || 'unknown-page',
          name: clip(p.pageTitle || p.pagePath, 20),
          views: p.pageViews,
          bounce: Number(p.bounceRate.toFixed(1)),
          orderRate: Number(p.conversionRate.toFixed(1)),
        })),
    [deferredPages]
  );

  const journey = useMemo(() => {
    const crafters = summary.uniqueVisitors;
    const browsed = Math.round(crafters * Math.max(0, 1 - summary.bounceRate / 100));
    const ordered = Math.round((crafters * summary.conversionRate) / 100);
    return [
      { name: 'Visited the shop', value: crafters },
      { name: 'Browsed more pages', value: browsed },
      { name: 'Placed an order', value: ordered },
    ];
  }, [summary]);

  const events = useMemo(
    () =>
      (conversions.events || [])
        .map((e: any) => ({
          name: clip(String(e.name ?? e.event ?? e.type ?? 'Event').replace(/_/g, ' '), 20),
          value: Number(e.value ?? e.count ?? e.conversions ?? 0),
        }))
        .filter((e: any) => e.value > 0)
        .slice(0, 6),
    [conversions.events]
  );

  const deviceTotal = useMemo(() => devices.reduce((s, d) => s + (d.value || 0), 0), [devices]);
  const conversionTrend = conversions.trend || [];
  const sourceTotal = useMemo(() => sources.reduce((s, d) => s + (d.value || 0), 0), [sources]);

  return (
    <div className={styles.container}>
      {/* ---------- banner ---------- */}
      <header className={styles.header}>
        <div className={styles.headerText}>
          <span className={styles.tagline}>
            <Activity size={14} aria-hidden="true" /> Yarn and hook insights
          </span>
          <h2 className={styles.title}>Ditvi Crochet Analytics</h2>
          <p className={styles.subtitle}>See how crafters find your handmade pieces, what they browse, and what they take home.</p>
          <a className={styles.siteLink} href={SITE_URL} target="_blank" rel="noreferrer">
            <Globe2 size={14} aria-hidden="true" /> crochet.ditvi.org
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.rangeGroup} role="group" aria-label="Date range">
            {RANGES.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => pickRange(key)}
                className={range === key ? styles.rangeActive : styles.rangeButton}
                aria-pressed={range === key}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className={styles.refresh} onClick={() => setRefreshKey((k) => k + 1)} disabled={loadingMain}>
            <RefreshCw size={15} className={loadingMain ? styles.spin : ''} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      <div className={`${styles.customRange} ${range === 'custom' ? styles.customActive : ''}`}>
        <CalendarDays size={16} aria-hidden="true" />
        <label>
          From
          <input type="date" value={start} max={end || undefined} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button type="button" onClick={applyCustom}>
          Apply dates
        </button>
      </div>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {/* ---------- KPI cards ---------- */}
      <section className={styles.metrics} aria-label="Key numbers">
        <MetricCard tone="primary" label="Total visitors" value={nf.format(summary.totalVisitors)} change={comparison.visitors} icon={Users} hint="Crafters who stopped by" spark={sparks.visitors} />
        <MetricCard tone="secondary" label="Product page views" value={nf.format(summary.totalPageViews)} change={comparison.pageViews} icon={Eye} hint="Every public page opened" spark={sparks.pageViews} />
        <MetricCard tone="info" label="Unique crafters" value={nf.format(summary.uniqueVisitors)} change={comparison.uniqueVisitors} icon={Globe2} hint="Distinct anonymous visitors" />
        <MetricCard tone="success" label="Pages per visit" value={summary.pagesPerVisit.toFixed(2)} change={comparison.pagesPerVisit} icon={MousePointerClick} hint="How far they browse" spark={sparks.ppv} />
        <MetricCard tone="warning" label="Bounce rate" value={`${summary.bounceRate.toFixed(1)}%`} change={comparison.bounceRate} icon={TrendingDown} hint="Left after a single page" invert />
        <MetricCard tone="danger" label="Order conversion" value={`${summary.conversionRate.toFixed(2)}%`} change={comparison.conversionRate} icon={ShoppingBag} hint="Visitors who placed an order" />
      </section>

      {/* ---------- charts ---------- */}
      <div className={styles.chartGrid}>
        <Panel
          title="Visitors and page views"
          hint="Daily footfall in the shop"
          span={styles.span8}
          loading={loadingMain}
          empty={!trend.length}
          emptyText="No visits yet for this period. Share a new amigurumi or bag on social media to bring crafters in."
          actions={
            <div className={styles.legendToggle}>
              <button type="button" className={show.visitors ? styles.togglePrimary : styles.toggleOff} aria-pressed={show.visitors} onClick={() => setShow((s) => ({ ...s, visitors: !s.visitors }))}>
                <i className={styles.legendDotPrimary} /> Visitors
              </button>
              <button type="button" className={show.pageViews ? styles.toggleSecondary : styles.toggleOff} aria-pressed={show.pageViews} onClick={() => setShow((s) => ({ ...s, pageViews: !s.pageViews }))}>
                <i className={styles.legendDotSecondary} /> Page views
              </button>
            </div>
          }
        >
          <div className={styles.chartBox}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--secondary)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--secondary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={TICK} tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} width={44} />
                <Tooltip content={<ChartTip />} />
                {show.pageViews && <Area type="monotone" name="Page views" dataKey="pageViews" stroke="var(--secondary)" strokeWidth={2} fill="url(#gradViews)" isAnimationActive={false} />}
                {show.visitors && <Area type="monotone" name="Visitors" dataKey="visitors" stroke="var(--primary)" strokeWidth={2} fill="url(#gradVisitors)" isAnimationActive={false} />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="How crafters browse" hint="Phone, tablet or desktop" span={styles.span4} loading={loadingMain} empty={!devices.length} emptyText="Device data appears once visitors arrive.">
          <div className={styles.donutWrap}>
            <div className={styles.donutBox}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={devices} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={3} stroke="none" isAnimationActive={false}>
                    {devices.map((row, i) => (
                      <Cell key={`${row.name}-${i}`} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className={styles.donutCenter}>
                <strong>{nf.format(deviceTotal)}</strong>
                <span>sessions</span>
              </div>
            </div>
            <ul className={styles.legendList}>
              {devices.map((row, i) => {
                const Icon = DEVICE_ICON[String(row.name).toLowerCase()] ?? Monitor;
                return (
                  <li key={`${row.name}-${i}`}>
                    <span className={styles.legendName}>
                      <Icon size={14} aria-hidden="true" /> {row.name}
                    </span>
                    <b>{deviceTotal ? Math.round((row.value / deviceTotal) * 100) : 0}%</b>
                  </li>
                );
              })}
            </ul>
          </div>
        </Panel>

        <Panel title="Where crafters come from" hint={`${nf.format(sourceTotal)} sessions by source`} span={styles.span4} loading={loadingMain} empty={!sources.length} emptyText="No traffic sources yet.">
          <div className={styles.chartBoxSm}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sources} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" tick={TICK} tickLine={false} axisLine={false} width={84} tickFormatter={(v) => clip(String(v), 12)} />
                <Tooltip content={<ChartTip />} cursor={CURSOR} />
                <Bar dataKey="value" name="Sessions" radius={[0, 8, 8, 0]} barSize={16} isAnimationActive={false}>
                  {sources.map((row, i) => (
                    <Cell key={`${row.name}-${i}`} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Shopper journey" hint="From first visit to finished order" span={styles.span4} loading={loadingMain} empty={!summary.uniqueVisitors} emptyText="The journey fills in as visitors arrive.">
          <div className={styles.chartBoxSm}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={journey} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" tick={TICK} tickLine={false} axisLine={false} width={104} />
                <Tooltip content={<ChartTip />} cursor={CURSOR} />
                <Bar dataKey="value" name="Crafters" radius={[0, 8, 8, 0]} barSize={22} isAnimationActive={false}>
                  <Cell fill="var(--secondary)" />
                  <Cell fill="var(--info)" />
                  <Cell fill="var(--success)" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Orders over time"
          hint={`${nf.format(conversions.totalConversions || 0)} orders at ${(conversions.conversionRate || 0).toFixed(2)}% conversion`}
          span={styles.span4}
          loading={loadingMain}
          empty={!conversionTrend.length}
          emptyText="No orders in this period yet."
        >
          <div className={styles.chartBoxSm}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conversionTrend} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={TICK} tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTip />} cursor={CURSOR} />
                <Bar dataKey="conversions" name="Orders" fill="var(--primary)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Most loved pages" hint="Top pieces by views on this page of results" span={styles.span6} loading={loadingPages} empty={!topPages.length} emptyText="Page views will rank your best sellers here.">
          <div className={styles.chartBox}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topPages} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={TICK} tickLine={false} axisLine={false} width={110} />
                <Tooltip content={<ChartTip />} cursor={CURSOR} />
                <Bar dataKey="views" name="Views" radius={[0, 8, 8, 0]} barSize={16} isAnimationActive={false}>
                  {topPages.map((row, i) => (
                    <Cell key={`${row.key}-${i}`} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Stay or leave" hint="Bounce rate against order rate for top pages" span={styles.span6} loading={loadingPages} empty={!topPages.length} emptyText="Compare how pages hold attention once views arrive.">
          <div className={styles.chartBox}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topPages} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={TICK} tickLine={false} axisLine={false} interval={0} tickFormatter={(v) => clip(String(v), 8)} />
                <YAxis tick={TICK} tickLine={false} axisLine={false} unit="%" />
                <Tooltip content={<ChartTip />} cursor={CURSOR} />
                <Bar dataKey="bounce" name="Bounce %" fill="var(--warning)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="orderRate" name="Order rate %" fill="var(--success)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {events.length > 0 && (
          <Panel title="What crafters do" hint="Order and engagement events" span={styles.span12} emptyText="" loading={loadingMain}>
            <div className={styles.chartBoxSm}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={events} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={TICK} tickLine={false} axisLine={false} interval={0} />
                  <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTip />} cursor={CURSOR} />
                  <Bar dataKey="value" name="Events" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                    {events.map((row: any, i: number) => (
                      <Cell key={`${row.name}-${i}`} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        )}
      </div>

      {/* ---------- page table ---------- */}
      <section className={styles.panel}>
        <header className={styles.panelHeader}>
          <div>
            <h3>Crochet page performance</h3>
            <p>Find a pattern, bag or amigurumi page, sort it, and export the numbers.</p>
          </div>
          <button type="button" className={styles.export} onClick={exportPages} disabled={!pages.length}>
            <FileSpreadsheet size={15} aria-hidden="true" /> Export CSV
          </button>
        </header>

        <div className={styles.tableTools}>
          <label className={styles.searchBox}>
            <Search size={15} aria-hidden="true" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search by page URL or title" aria-label="Search pages" />
          </label>
          <label className={styles.sortSelect}>
            <ArrowDownUp size={15} aria-hidden="true" />
            <select
              value={`${sort}:${direction}`}
              aria-label="Sort pages"
              onChange={(e) => {
                const [s, d] = e.target.value.split(':');
                setSort(s);
                setDirection(d as SortDir);
                setPage(1);
              }}
            >
              {SORT_COLUMNS.flatMap((c) => [
                <option key={`${c.key}:desc`} value={`${c.key}:desc`}>{`${c.label}: high to low`}</option>,
                <option key={`${c.key}:asc`} value={`${c.key}:asc`}>{`${c.label}: low to high`}</option>,
              ])}
            </select>
          </label>
        </div>

        <div className={`${styles.tableWrap} ${loadingPages ? styles.tableBusy : ''}`}>
          <table>
            <thead>
              <tr>
                <th>Page</th>
                {SORT_COLUMNS.map((c) => (
                  <th key={c.key} aria-sort={sort === c.key ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className={styles.thButton} onClick={() => changeSort(c.key)}>
                      {c.label}
                      {sort === c.key ? direction === 'asc' ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" /> : <ArrowDownUp size={12} className={styles.thIdle} aria-hidden="true" />}
                    </button>
                  </th>
                ))}
                <th>Avg time</th>
                <th>
                  <span className={styles.srOnly}>Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {deferredPages.map((row) => (
                <tr key={row.pagePath}>
                  <td data-label="Page" className={styles.pageCell}>
                    <strong>{row.pageTitle || 'Untitled page'}</strong>
                    <span>{row.pagePath}</span>
                  </td>
                  <td data-label="Crafters">{nf.format(row.uniqueVisitors)}</td>
                  <td data-label="Views">{nf.format(row.pageViews)}</td>
                  <td data-label="Orders">{nf.format(row.conversions)}</td>
                  <td data-label="Order rate">{row.conversionRate.toFixed(1)}%</td>
                  <td data-label="Bounce">{row.bounceRate.toFixed(1)}%</td>
                  <td data-label="Avg time">{Math.round(row.avgTimeOnPage)} sec</td>
                  <td data-label="Actions" className={styles.actionCell}>
                    <button type="button" className={styles.iconButton} onClick={() => copyUrl(row.pageUrl)} title="Copy page link" aria-label="Copy page link">
                      {copied === row.pageUrl ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    </button>
                    <a className={styles.iconButton} href={row.pageUrl} target="_blank" rel="noreferrer" title="Open page" aria-label="Open page">
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {deferredPages.length === 0 && !loadingPages && <div className={styles.empty}>No pages match your search. Try a product name like “amigurumi” or “tote”.</div>}
        </div>

        <TablePagination totalItems={pageTotal} currentPage={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} onExportCSV={exportPages} />
      </section>

      {/* ---------- recent visitors ---------- */}
      <section className={styles.panel}>
        <header className={styles.panelHeader}>
          <div>
            <h3>Recent crafters</h3>
            <p>Anonymous visitors, no names or emails stored.</p>
          </div>
          <span className={styles.badge}>
            <Layers size={13} aria-hidden="true" /> {nf.format(visitorTotal)} total
          </span>
        </header>

        <div className={styles.visitorGrid}>
          {visitors.map((v) => {
            const Icon = DEVICE_ICON[String(v.deviceType).toLowerCase()] ?? Monitor;
            return (
              <article className={styles.visitorCard} key={v.id}>
                <span className={styles.visitorIcon}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div className={styles.visitorInfo}>
                  <strong>Crafter {String(v.anonymousVisitorId).slice(-6)}</strong>
                  <span>
                    {v.browser} on {v.operatingSystem}
                  </span>
                </div>
                <div className={styles.visitorStats}>
                  <b>{nf.format(v.totalPageViews)} views</b>
                  <span>{nf.format(v.totalSessions)} visits</span>
                </div>
              </article>
            );
          })}
        </div>
        {loadingVisitors && !visitors.length && <div className={styles.skeleton} aria-hidden="true" />}
        {visitors.length === 0 && !loadingVisitors && <div className={styles.empty}>No crafters yet. They will show up here after their first visit.</div>}

        <TablePagination totalItems={visitorTotal} currentPage={visitorPage} pageSize={visitorPageSize} onPageChange={setVisitorPage} onPageSizeChange={setVisitorPageSize} />
      </section>
    </div>
  );
}