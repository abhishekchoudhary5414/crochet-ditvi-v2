'use client';

import React, { memo, useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  BarChart3,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Package,
  ShoppingBag,
  Trophy,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { RevenuePoint } from '@/components/admin/dashboard/RevenueChart';
import type { OrderStatusPoint } from '@/components/admin/dashboard/OrderChart';
import type { CategoryPoint } from '@/components/admin/dashboard/CategoryChart';
import type { PaymentPoint } from '@/components/admin/dashboard/PaymentChart';
import { exportToCsv, exportToExcel } from '@/lib/export-utils';
import { formatINR } from '@/lib/india-localization';
import styles from './AnalyticsSection.module.css';

/* Heavy chart bundles load only when this section is opened, and never on the server. */
const chartLoading = () => <div className={styles.skeleton} aria-hidden="true" />;
const RevenueChart = dynamic(() => import('@/components/admin/dashboard/RevenueChart'), { ssr: false, loading: chartLoading });
const OrderChart = dynamic(() => import('@/components/admin/dashboard/OrderChart'), { ssr: false, loading: chartLoading });
const CategoryChart = dynamic(() => import('@/components/admin/dashboard/CategoryChart'), { ssr: false, loading: chartLoading });
const PaymentChart = dynamic(() => import('@/components/admin/dashboard/PaymentChart'), { ssr: false, loading: chartLoading });

/* ---------- types & constants ---------- */

interface AnalyticsSectionProps {
  overviewData: {
    kpis: {
      totalRevenue: number;
      totalOrders: number;
      totalCustomers: number;
      totalProducts: number;
      avgOrderValue: number;
      lowStockCount: number;
    };
    revenueSeries: RevenuePoint[];
    orderStatusSeries: OrderStatusPoint[];
    paymentMethodSeries: PaymentPoint[];
    categorySeries: CategoryPoint[];
  } | null;
}

type Tone = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'danger';

interface Slice {
  label: string;
  value: number;
  pct: number;
  tone: Tone;
}

const TONE_CLASS: Record<Tone, string> = {
  primary: styles.tonePrimary,
  secondary: styles.toneSecondary,
  success: styles.toneSuccess,
  info: styles.toneInfo,
  warning: styles.toneWarning,
  danger: styles.toneDanger,
};

const SLICE_TONES: Tone[] = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'];

const RANGES = [
  { key: '7D', label: '7 days', days: 7 },
  { key: '30D', label: '30 days', days: 30 },
  { key: 'ALL', label: 'All time', days: 0 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const EMPTY_KPIS = {
  totalRevenue: 0,
  totalOrders: 0,
  totalCustomers: 0,
  totalProducts: 0,
  avgOrderValue: 0,
  lowStockCount: 0,
};

const nf = new Intl.NumberFormat('en-IN');

/* ---------- helpers ---------- */

const LABEL_KEYS = ['name', 'label', 'status', 'category', 'method', 'x'];
const VALUE_KEYS = ['value', 'count', 'total', 'revenue', 'amount', 'orders'];

/**
 * Turns any {label, number} style series into ranked slices.
 * If your Point types use different field names, add them to LABEL_KEYS / VALUE_KEYS above.
 */
function toSlices(series: readonly unknown[] | undefined, limit = 6): Slice[] {
  if (!series?.length) return [];
  const rows = series
    .map((item) => {
      const r = item as Record<string, unknown>;
      const label = LABEL_KEYS.map((k) => r[k]).find((v) => typeof v === 'string') as string | undefined;
      const value = VALUE_KEYS.map((k) => r[k]).find((v) => typeof v === 'number') as number | undefined;
      return { label: (label ?? 'Other').replace(/_/g, ' '), value: value ?? 0 };
    })
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  return rows.map((r, i) => ({ ...r, pct: (r.value / total) * 100, tone: SLICE_TONES[i % SLICE_TONES.length] }));
}

function pctChange(current: number, previous: number): number | null {
  return previous > 0 ? ((current - previous) / previous) * 100 : null;
}

const sum = (arr: number[]) => arr.reduce((s, v) => s + v, 0);

/* ---------- small visual building blocks ---------- */

const Sparkline = memo(function Sparkline({ values }: { values: number[] }) {
  const d = useMemo(() => {
    if (values.length < 2) return null;
    const step = Math.ceil(values.length / 40);
    const pts = values.filter((_, i) => i % step === 0 || i === values.length - 1);
    const min = Math.min(...pts);
    const range = Math.max(...pts) - min || 1;
    const coords = pts.map((v, i) => `${((i / (pts.length - 1)) * 100).toFixed(1)} ${(30 - ((v - min) / range) * 26).toFixed(1)}`);
    const line = `M${coords.join(' L')}`;
    return { line, area: `${line} L100 32 L0 32 Z` };
  }, [values]);

  if (!d) return <div className={styles.sparkEmpty} aria-hidden="true" />;
  return (
    <svg className={styles.spark} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.sparkArea} d={d.area} />
      <path className={styles.sparkLine} d={d.line} />
    </svg>
  );
});

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  tone: Tone;
  spark?: number[];
  trend?: number | null;
}

const StatCard = memo(function StatCard({ label, value, sub, icon: Icon, tone, spark, trend }: StatCardProps) {
  return (
    <article className={`${styles.statCard} ${TONE_CLASS[tone]}`}>
      <div className={styles.statTop}>
        <span className={styles.statIcon}>
          <Icon size={22} aria-hidden="true" />
        </span>
        {trend != null && (
          <span className={`${styles.trend} ${trend >= 0 ? styles.trendUp : styles.trendDown}`}>
            {trend >= 0 ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statSub}>{sub}</span>
      {spark && <Sparkline values={spark} />}
    </article>
  );
});

interface DistributionProps {
  title: string;
  hint: string;
  slices: Slice[];
  variant: 'donut' | 'bar';
  centerValue?: string;
  centerLabel?: string;
  format?: (v: number) => string;
}

/** Donut or stacked bar, pure SVG. Hovering a legend row or segment highlights it. */
const Distribution = memo(function Distribution({
  title,
  hint,
  slices,
  variant,
  centerValue,
  centerLabel,
  format = (v) => nf.format(v),
}: DistributionProps) {
  const [active, setActive] = useState<number | null>(null);
  const clear = useCallback(() => setActive(null), []);

  let offset = 0;
  const segments = slices.map((s, i) => {
    const seg = { s, i, start: offset };
    offset += s.pct;
    return seg;
  });
  const segClass = (i: number, tone: Tone) =>
    `${TONE_CLASS[tone]} ${styles.segment} ${active !== null && active !== i ? styles.dim : ''}`;

  return (
    <section className={styles.panel}>
      <header className={styles.panelHead}>
        <h3 className={styles.panelTitle}>{title}</h3>
        <p className={styles.panelHint}>{hint}</p>
      </header>

      {slices.length === 0 ? (
        <p className={styles.empty}>Nothing to show yet. This fills in as orders arrive.</p>
      ) : (
        <div className={variant === 'donut' ? styles.distRow : styles.distCol}>
          {variant === 'donut' ? (
            <div className={styles.donutBox}>
              <svg className={styles.donut} viewBox="0 0 36 36" role="img" aria-label={title}>
                <circle className={styles.donutTrack} cx="18" cy="18" r="15.9155" />
                {segments.map(({ s, i, start }) => (
                  <circle
                    key={s.label}
                    className={`${segClass(i, s.tone)} ${styles.donutArc}`}
                    cx="18"
                    cy="18"
                    r="15.9155"
                    strokeDasharray={`${Math.max(s.pct - 0.6, 0.1)} ${100 - Math.max(s.pct - 0.6, 0.1)}`}
                    strokeDashoffset={25 - start}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={clear}
                  />
                ))}
              </svg>
              <div className={styles.donutCenter}>
                <span className={styles.donutValue}>{centerValue}</span>
                <span className={styles.donutLabel}>{centerLabel}</span>
              </div>
            </div>
          ) : (
            <svg className={styles.stackBar} viewBox="0 0 100 1" preserveAspectRatio="none" role="img" aria-label={title}>
              {segments.map(({ s, i, start }) => (
                <rect
                  key={s.label}
                  className={segClass(i, s.tone)}
                  x={start}
                  y={0}
                  width={s.pct}
                  height={1}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={clear}
                />
              ))}
            </svg>
          )}

          <ul className={styles.legend}>
            {slices.map((s, i) => (
              <li
                key={s.label}
                className={`${styles.legendItem} ${TONE_CLASS[s.tone]} ${active === i ? styles.legendActive : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={clear}
              >
                <span className={styles.dot} />
                <span className={styles.legendName}>{s.label}</span>
                <span className={styles.legendValue}>{format(s.value)}</span>
                <span className={styles.legendPct}>{s.pct.toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
});

const RankBars = memo(function RankBars({ slices }: { slices: Slice[] }) {
  return (
    <section className={styles.panel}>
      <header className={styles.panelHead}>
        <h3 className={styles.panelTitle}>Top crochet categories</h3>
        <p className={styles.panelHint}>Ranked by sales share</p>
      </header>
      {slices.length === 0 ? (
        <p className={styles.empty}>Add products to categories like amigurumi, bags or home decor to see them ranked here.</p>
      ) : (
        <ol className={styles.rankList}>
          {slices.map((s) => (
            <li key={s.label} className={`${styles.rankItem} ${TONE_CLASS[s.tone]}`}>
              <div className={styles.rankMeta}>
                <span className={styles.rankName}>{s.label}</span>
                <span className={styles.rankPct}>{s.pct.toFixed(0)}%</span>
              </div>
              <svg className={styles.rankBar} viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
                <rect className={styles.rankTrack} x={0} y={0} width={100} height={2} />
                <rect className={styles.rankFill} x={0} y={0} width={s.pct} height={2} />
              </svg>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
});

interface HighlightProps {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: string;
  sub: string;
}

const Highlight = memo(function Highlight({ icon: Icon, tone, label, value, sub }: HighlightProps) {
  return (
    <div className={`${styles.highlight} ${TONE_CLASS[tone]}`}>
      <span className={styles.highlightIcon}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className={styles.highlightText}>
        <span className={styles.highlightLabel}>{label}</span>
        <span className={styles.highlightValue}>{value}</span>
        <span className={styles.highlightSub}>{sub}</span>
      </div>
    </div>
  );
});

/* ---------- main component ---------- */

export default function AnalyticsSection({ overviewData }: AnalyticsSectionProps) {
  const [range, setRange] = useState<RangeKey>('30D');

  const kpis = overviewData?.kpis ?? EMPTY_KPIS;
  const fullSeries = overviewData?.revenueSeries;

  const { ranged, stats } = useMemo(() => {
    const all = fullSeries ?? [];
    const days = RANGES.find((r) => r.key === range)?.days ?? 0;
    const current = days ? all.slice(-days) : all;
    const previous = days ? all.slice(Math.max(0, all.length - days * 2), all.length - days) : [];

    const rev = current.map((r) => r.revenue ?? 0);
    const ord = current.map((r) => r.orders ?? 0);
    const aov = current.map((r) => ((r.orders ?? 0) > 0 ? (r.revenue ?? 0) / (r.orders ?? 1) : 0));
    const hasPrev = days > 0 && previous.length === current.length && current.length > 0;
    const best = rev.length ? rev.indexOf(Math.max(...rev)) : -1;

    return {
      ranged: current,
      stats: {
        rev,
        ord,
        aov,
        total: sum(rev),
        avgRev: rev.length ? sum(rev) / rev.length : 0,
        avgOrd: ord.length ? sum(ord) / ord.length : 0,
        bestDay: best >= 0 ? current[best].day : '-',
        bestValue: best >= 0 ? rev[best] : 0,
        revTrend: hasPrev ? pctChange(sum(rev), sum(previous.map((r) => r.revenue ?? 0))) : null,
        ordTrend: hasPrev ? pctChange(sum(ord), sum(previous.map((r) => r.orders ?? 0))) : null,
      },
    };
  }, [fullSeries, range]);

  const orderSlices = useMemo(() => toSlices(overviewData?.orderStatusSeries), [overviewData?.orderStatusSeries]);
  const paymentSlices = useMemo(() => toSlices(overviewData?.paymentMethodSeries), [overviewData?.paymentMethodSeries]);
  const categorySlices = useMemo(() => toSlices(overviewData?.categorySeries, 5), [overviewData?.categorySeries]);

  const exportRows = useCallback(
    () => ranged.map((r) => [r.day, r.revenue ?? 0, r.orders ?? 0] as (string | number)[]),
    [ranged]
  );
  const exportHeaders = ['Date', 'Sales (INR)', 'Orders'];

  const handleExportCsv = useCallback(
    () => exportToCsv(exportHeaders, exportRows(), 'ditvi-crochet-sales-analytics.csv'),
    [exportRows]
  );
  const handleExportExcel = useCallback(
    () => exportToExcel(exportHeaders, exportRows(), 'ditvi-crochet-sales-analytics.xls'),
    [exportRows]
  );

  const rangeLabel = RANGES.find((r) => r.key === range)?.label.toLowerCase() ?? '';
  const orderTotal = orderSlices.reduce((s, x) => s + x.value, 0);

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.banner}>
        <div className={styles.bannerText}>
          <span className={styles.tagline}>
            <BarChart3 size={16} aria-hidden="true" />
            Ditvi Crochet studio report
          </span>
          <h2 className={styles.title}>Sales analytics</h2>
          <p className={styles.subtitle}>
            See what your handmade pieces earn, how orders move from yarn to doorstep, and how customers pay.
          </p>
        </div>

        <div className={styles.controls}>
          <div className={styles.rangeTabs} role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                className={`${styles.rangeBtn} ${range === r.key ? styles.rangeActive : ''}`}
                aria-pressed={range === r.key}
                onClick={() => setRange(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className={styles.exportGroup}>
            <button type="button" className={styles.exportBtn} onClick={handleExportCsv}>
              <FileText size={16} aria-hidden="true" />
              Export CSV
            </button>
            <button type="button" className={styles.exportBtn} onClick={handleExportExcel}>
              <FileSpreadsheet size={16} aria-hidden="true" />
              Export Excel
            </button>
          </div>
        </div>
      </header>

      {/* KPI cards */}
      <section className={styles.statsGrid} aria-label="Key numbers">
        <StatCard
          label="Total crochet sales"
          value={formatINR(kpis.totalRevenue)}
          sub="From confirmed paid orders"
          icon={IndianRupee}
          tone="primary"
          spark={stats.rev}
          trend={stats.revTrend}
        />
        <StatCard
          label="Average basket"
          value={formatINR(kpis.avgOrderValue)}
          sub="Spent per completed checkout"
          icon={TrendingUp}
          tone="secondary"
          spark={stats.aov}
        />
        <StatCard
          label="Orders placed"
          value={nf.format(kpis.totalOrders)}
          sub="Across every order stage"
          icon={ShoppingBag}
          tone="success"
          spark={stats.ord}
          trend={stats.ordTrend}
        />
        <StatCard
          label="Happy customers"
          value={nf.format(kpis.totalCustomers)}
          sub="Registered shoppers"
          icon={Users}
          tone="info"
        />
        <StatCard
          label="Crochet products"
          value={nf.format(kpis.totalProducts)}
          sub="Listed in your store"
          icon={Package}
          tone="secondary"
        />
        <StatCard
          label="Low stock items"
          value={nf.format(kpis.lowStockCount)}
          sub={kpis.lowStockCount > 0 ? 'Restock yarn or finished pieces soon' : 'Everything is well stocked'}
          icon={AlertTriangle}
          tone={kpis.lowStockCount > 0 ? 'warning' : 'success'}
        />
      </section>

      {/* Highlights for the selected range */}
      <section className={styles.highlights} aria-label={`Highlights for ${rangeLabel}`}>
        <Highlight icon={Trophy} tone="warning" label="Best selling day" value={String(stats.bestDay)} sub={formatINR(stats.bestValue)} />
        <Highlight icon={IndianRupee} tone="primary" label={`Sales in ${rangeLabel}`} value={formatINR(stats.total)} sub={`${formatINR(stats.avgRev)} per day`} />
        <Highlight icon={ShoppingBag} tone="success" label="Orders per day" value={stats.avgOrd.toFixed(1)} sub={`Average over ${rangeLabel}`} />
      </section>

      {/* At a glance */}
      <section className={styles.glanceGrid} aria-label="At a glance">
        <Distribution
          title="Order journey"
          hint="Where orders are right now"
          variant="donut"
          slices={orderSlices}
          centerValue={nf.format(orderTotal)}
          centerLabel="orders"
        />
        <Distribution
          title="How customers pay"
          hint="Share of orders by payment method"
          variant="bar"
          slices={paymentSlices}
        />
        <RankBars slices={categorySlices} />
      </section>

      {/* Detailed charts */}
      <section className={styles.chartsGrid} aria-label="Detailed charts">
        <div className={`${styles.chartSlot} ${styles.chartWide}`}>
          <RevenueChart data={ranged} />
        </div>
        <div className={styles.chartSlot}>
          <OrderChart data={overviewData?.orderStatusSeries ?? []} />
        </div>
        <div className={styles.chartSlot}>
          <CategoryChart data={overviewData?.categorySeries ?? []} />
        </div>
        <div className={styles.chartSlot}>
          <PaymentChart data={overviewData?.paymentMethodSeries ?? []} />
        </div>
      </section>
    </div>
  );
}