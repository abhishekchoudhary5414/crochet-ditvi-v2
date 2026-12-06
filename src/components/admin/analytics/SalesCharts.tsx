'use client';

import React, { memo, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RevenuePoint } from '@/components/admin/dashboard/RevenueChart';
import { formatINR } from '@/lib/india-localization';
import styles from './AnalyticsSection.module.css';

/* Heavy chart code lives here so it only loads when the Shop sales tab is opened. */

const MAX_POINTS = 120;
const TICK = { fontSize: 11, fill: 'var(--text-secondary)' };
const CURSOR = { fill: 'var(--primary-light)', opacity: 0.6 };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONEY_KEYS = new Set(['revenue', 'aov', 'total', 'avg']);
const nf = new Intl.NumberFormat('en-IN');

const compact = (v: number) => {
  if (v >= 1e7) return `${(v / 1e7).toFixed(1).replace('.0', '')}Cr`;
  if (v >= 1e5) return `${(v / 1e5).toFixed(1).replace('.0', '')}L`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1).replace('.0', '')}k`;
  return String(Math.round(v));
};

interface Row {
  day: string;
  revenue: number;
  orders: number;
  aov: number;
  total: number;
}

/** Buckets long ranges so the chart never draws more than MAX_POINTS. */
function buildRows(series: RevenuePoint[]): Row[] {
  const step = Math.max(1, Math.ceil(series.length / MAX_POINTS));
  const rows: Row[] = [];
  let running = 0;
  for (let i = 0; i < series.length; i += step) {
    let revenue = 0;
    let orders = 0;
    const end = Math.min(i + step, series.length);
    for (let j = i; j < end; j++) {
      revenue += series[j].revenue ?? 0;
      orders += series[j].orders ?? 0;
    }
    running += revenue;
    rows.push({ day: String(series[end - 1].day), revenue, orders, aov: orders > 0 ? revenue / orders : 0, total: running });
  }
  return rows;
}

function buildWeekdays(series: RevenuePoint[]) {
  const sums = Array<number>(7).fill(0);
  const counts = Array<number>(7).fill(0);
  let valid = 0;
  for (const p of series) {
    const d = new Date(p.day);
    if (Number.isNaN(d.getTime())) continue;
    const idx = (d.getDay() + 6) % 7; // Monday first
    sums[idx] += p.revenue ?? 0;
    counts[idx] += 1;
    valid += 1;
  }
  if (valid < 7) return [];
  return WEEKDAYS.map((name, i) => ({ name, avg: counts[i] ? sums[i] / counts[i] : 0 }));
}

const ChartTip = memo(function ChartTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tip}>
      <strong className={styles.tipTitle}>{label ?? payload[0]?.payload?.name}</strong>
      {payload.map((p: any) => (
        <span key={p.dataKey} className={styles.tipRow}>
          <i className={styles.tipDot} data-tone={p.dataKey} />
          {p.name}
          <b>{MONEY_KEYS.has(p.dataKey) ? formatINR(p.value) : nf.format(p.value)}</b>
        </span>
      ))}
    </div>
  );
});

interface PanelProps {
  title: string;
  hint: string;
  span: string;
  empty: boolean;
  emptyText: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const Panel = memo(function Panel({ title, hint, span, empty, emptyText, actions, children }: PanelProps) {
  return (
    <section className={`${styles.panel} ${span}`}>
      <header className={styles.panelHeader}>
        <div className={styles.panelHead}>
          <h3 className={styles.panelTitle}>{title}</h3>
          <p className={styles.panelHint}>{hint}</p>
        </div>
        {actions}
      </header>
      {empty ? <p className={styles.empty}>{emptyText}</p> : <div className={styles.chartBox}>{children}</div>}
    </section>
  );
});

export default function SalesCharts({ series }: { series: RevenuePoint[] }) {
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const rows = useMemo(() => buildRows(series), [series]);
  const weekdays = useMemo(() => buildWeekdays(series), [series]);
  const bestWeekday = useMemo(() => weekdays.reduce((b, d, i, a) => (d.avg > a[b].avg ? i : b), 0), [weekdays]);
  const none = rows.length === 0;
  const noData = 'Sales will chart here once your first handmade piece sells.';

  return (
    <div className={styles.chartGrid}>
      <Panel
        title="Sales rhythm"
        hint="Daily earnings or orders from your crochet shop"
        span={styles.span12}
        empty={none}
        emptyText={noData}
        actions={
          <div className={styles.toggleGroup} role="group" aria-label="Chart metric">
            <button type="button" className={metric === 'revenue' ? styles.toggleOn : styles.toggleOff} aria-pressed={metric === 'revenue'} onClick={() => setMetric('revenue')}>
              Sales
            </button>
            <button type="button" className={metric === 'orders' ? styles.toggleOn : styles.toggleOff} aria-pressed={metric === 'orders'} onClick={() => setMetric('orders')}>
              Orders
            </button>
          </div>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" tick={TICK} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} width={48} allowDecimals={false} tickFormatter={metric === 'revenue' ? compact : undefined} />
            <Tooltip content={<ChartTip />} />
            <Area
              type="monotone"
              dataKey={metric}
              name={metric === 'revenue' ? 'Sales' : 'Orders'}
              stroke="var(--primary)"
              strokeWidth={2}
              fill="url(#gradSales)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Sales and orders together" hint="Bars show orders, the line shows sales" span={styles.span6} empty={none} emptyText={noData}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 0, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" tick={TICK} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis yAxisId="o" tick={TICK} tickLine={false} axisLine={false} width={34} allowDecimals={false} />
            <YAxis yAxisId="r" orientation="right" tick={TICK} tickLine={false} axisLine={false} width={44} tickFormatter={compact} />
            <Tooltip content={<ChartTip />} cursor={CURSOR} />
            <Bar yAxisId="o" dataKey="orders" name="Orders" fill="var(--secondary)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
            <Line yAxisId="r" type="monotone" dataKey="revenue" name="Sales" stroke="var(--primary)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Average order value" hint="What a typical basket is worth" span={styles.span6} empty={none} emptyText={noData}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" tick={TICK} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} width={48} tickFormatter={compact} />
            <Tooltip content={<ChartTip />} />
            <Line type="monotone" dataKey="aov" name="Average order" stroke="var(--info)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Growing total" hint="Sales added up across the period" span={styles.span6} empty={none} emptyText={noData}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--success)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--success)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" tick={TICK} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} width={48} tickFormatter={compact} />
            <Tooltip content={<ChartTip />} />
            <Area type="monotone" dataKey="total" name="Total sales" stroke="var(--success)" strokeWidth={2} fill="url(#gradTotal)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Best days to sell" hint="Average sales by day of the week" span={styles.span6} empty={weekdays.length === 0} emptyText="Needs at least a week of sales to spot your busiest days.">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weekdays} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="name" tick={TICK} tickLine={false} axisLine={false} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} width={48} tickFormatter={compact} />
            <Tooltip content={<ChartTip />} cursor={CURSOR} />
            <Bar dataKey="avg" name="Average sales" radius={[6, 6, 0, 0]} isAnimationActive={false}>
              {weekdays.map((d, i) => (
                <Cell key={d.name} fill={i === bestWeekday ? 'var(--primary)' : 'var(--secondary)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  );
}