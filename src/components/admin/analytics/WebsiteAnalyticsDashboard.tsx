'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  Copy,
  Eye,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe2,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Tablet,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import TablePagination from '@/components/admin/common/TablePagination';
import styles from './WebsiteAnalyticsDashboard.module.css';

const COLORS = ['var(--primary)', 'var(--secondary)', 'var(--success)', 'var(--info)', 'var(--warning)', 'var(--danger)'];
type Range = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';

interface Summary {
  totalVisitors: number; uniqueVisitors: number; totalPageViews: number;
  pagesPerVisit: number; bounceRate: number; conversions: number; conversionRate: number;
}

function changeText(value: number | null | undefined) {
  if (value == null) return 'No prior data';
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

function MetricCard({ label, value, change, icon: Icon, hint }: { label: string; value: string; change?: number | null; icon: React.ElementType; hint: string }) {
  const positive = (change ?? 0) >= 0;
  return (
    <article className={styles.metricCard} title={hint}>
      <div className={styles.metricTop}><span className={styles.metricIcon}><Icon size={20} /></span>{change != null && <span className={positive ? styles.trendUp : styles.trendDown}>{positive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{changeText(change)}</span>}</div>
      <span className={styles.metricLabel}>{label}</span>
      <strong className={styles.metricValue}>{value}</strong>
      <span className={styles.metricHint}>{hint}</span>
    </article>
  );
}

export default function WebsiteAnalyticsDashboard() {
  const [range, setRange] = useState<Range>('30d');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [applied, setApplied] = useState({ range: '30d' as Range, start: '', end: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<Summary>({ totalVisitors: 0, uniqueVisitors: 0, totalPageViews: 0, pagesPerVisit: 0, bounceRate: 0, conversions: 0, conversionRate: 0 });
  const [comparison, setComparison] = useState<Record<string, number | null>>({});
  const [trend, setTrend] = useState<any[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [pages, setPages] = useState<any[]>([]);
  const [visitors, setVisitors] = useState<any[]>([]);
  const [conversions, setConversions] = useState<any>({ totalConversions: 0, conversionRate: 0, trend: [], events: [] });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);
  const [pageTotal, setPageTotal] = useState(0);
  const [visitorTotal, setVisitorTotal] = useState(0);
  const [sort, setSort] = useState('pageViews');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const [visitorPage, setVisitorPage] = useState(1);
  const [visitorPageSize, setVisitorPageSize] = useState<number | 'all'>(10);

  const rangeQuery = useMemo(() => {
    const params = new URLSearchParams({ range: applied.range });
    if (applied.range === 'custom') { params.set('start', applied.start); params.set('end', applied.end); }
    return params.toString();
  }, [applied]);

  const pageQuery = useMemo(() => {
    const params = new URLSearchParams(rangeQuery);
    params.set('pageSize', pageSize === 'all' ? '1000' : String(pageSize));
    params.set('page', String(page));
    params.set('search', search); params.set('sort', sort); params.set('direction', direction);
    return params.toString();
  }, [rangeQuery, pageSize, page, search, sort, direction]);

  const visitorQuery = useMemo(() => {
    const params = new URLSearchParams(rangeQuery);
    params.set('pageSize', visitorPageSize === 'all' ? '100' : String(visitorPageSize));
    params.set('page', String(visitorPage));
    return params.toString();
  }, [rangeQuery, visitorPageSize, visitorPage]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [overview, traffic, pageData, visitorData, conversionData] = await Promise.all([
        fetch(`/api/admin/analytics/overview?${rangeQuery}`, { cache: 'no-store' }),
        fetch(`/api/admin/analytics/traffic?${rangeQuery}`, { cache: 'no-store' }),
        fetch(`/api/admin/analytics/pages?${pageQuery}`, { cache: 'no-store' }),
        fetch(`/api/admin/analytics/visitors?${visitorQuery}`, { cache: 'no-store' }),
        fetch(`/api/admin/analytics/conversions?${rangeQuery}`, { cache: 'no-store' }),
      ]);
      const payloads = await Promise.all([overview.json(), traffic.json(), pageData.json(), visitorData.json(), conversionData.json()]);
      if ([overview, traffic, pageData, visitorData, conversionData].some((res) => res.status === 401)) throw new Error('Your admin session is unauthorized');
      if (payloads.some((payload) => payload.error)) throw new Error(payloads.find((payload) => payload.error)?.error);
      const [ov, tr, pg, vi, cv] = payloads;
      setSummary(ov.summary); setComparison(ov.comparison); setTrend(ov.trendSeries || []);
      setSources(tr.sources || []); setDevices(tr.devices || []); setPages(pg.items || []); setPageTotal(pg.total || 0);
      setVisitors(vi.items || []); setVisitorTotal(vi.total || 0); setConversions(cv);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load website analytics');
    } finally { setLoading(false); }
  }, [rangeQuery, pageQuery, visitorQuery]);

  useEffect(() => { void load(); }, [load]);

  const applyCustom = () => {
    if (!start || !end) { setError('Choose both a start and end date'); return; }
    if (start > end) { setError('Start date must be before or equal to end date'); return; }
    setApplied({ range: 'custom', start, end }); setPage(1);
  };

  const copyUrl = async (url: string) => { try { await navigator.clipboard.writeText(url); } catch {} };
  const exportPages = () => {
    const headers = ['Page URL','Page Title','Unique Visitors','Page Views','Conversions','Conversion Rate','Bounce Rate','Avg Time on Page'];
    const rows = pages.map((row) => [row.pageUrl,row.pageTitle,row.uniqueVisitors,row.pageViews,row.conversions,`${row.conversionRate.toFixed(2)}%`,`${row.bounceRate.toFixed(2)}%`,row.avgTimeOnPage.toFixed(0)]);
    const csv = [headers,...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'website-page-performance.csv'; link.click(); URL.revokeObjectURL(link.href);
  };

  const number = new Intl.NumberFormat('en-IN');
  const sortedPages = pages;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div><span className={styles.tagline}><Activity size={14} /> Website traffic report</span><h2 className={styles.title}>Website Analytics</h2><p className={styles.subtitle}>Privacy-conscious visitor, page and conversion performance.</p></div>
        <div className={styles.toolbar}>
          <div className={styles.rangeGroup}>
            {([['today','Today'],['7d','7 days'],['30d','30 days'],['90d','90 days'],['all','All time']] as [Range,string][]).map(([key,label]) => <button key={key} type="button" onClick={() => { setRange(key); setApplied({ range:key, start:'', end:'' }); setPage(1); }} className={range === key ? styles.rangeActive : styles.rangeButton}>{label}</button>)}
          </div>
          <button type="button" className={styles.refresh} onClick={load} disabled={loading}><RefreshCw size={15} className={loading ? styles.spin : ''}/>Refresh</button>
        </div>
      </header>

      <div className={styles.customRange}><CalendarDays size={16}/><label>From<input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label><label>To<input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label><button type="button" onClick={applyCustom}>Apply</button></div>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <section className={styles.metrics}>
        <MetricCard label="Total Visitors" value={number.format(summary.totalVisitors)} change={comparison.visitors} icon={Users} hint="Unique visitors in the selected period" />
        <MetricCard label="Total Page Views" value={number.format(summary.totalPageViews)} change={comparison.pageViews} icon={Eye} hint="Every eligible public page view" />
        <MetricCard label="Unique Visitors" value={number.format(summary.uniqueVisitors)} change={comparison.uniqueVisitors} icon={Globe2} hint="Distinct anonymous visitors" />
        <MetricCard label="Pages Per Visit" value={summary.pagesPerVisit.toFixed(2)} change={comparison.pagesPerVisit} icon={MousePointerClick} hint="Page views divided by sessions" />
        <MetricCard label="Bounce Rate" value={`${summary.bounceRate.toFixed(1)}%`} change={comparison.bounceRate} icon={TrendingDown} hint="Sessions with exactly one page view" />
        <MetricCard label="Conversion Rate" value={`${summary.conversionRate.toFixed(2)}%`} change={comparison.conversionRate} icon={Activity} hint="Converting visitors divided by unique visitors" />
      </section>

      <section className={styles.chartGrid}>
        <article className={`${styles.panel} ${styles.wide}`}><header className={styles.panelHeader}><div><h3>Visitors & Page Views</h3><p>Daily trend</p></div></header>{loading ? <div className={styles.skeleton}/> : trend.length ? <ResponsiveContainer width="100%" height={280}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date"/><YAxis/><Tooltip/><Line type="monotone" dataKey="visitors" stroke="var(--primary)" strokeWidth={2}/><Line type="monotone" dataKey="pageViews" stroke="var(--secondary)" strokeWidth={2}/></LineChart></ResponsiveContainer> : <div className={styles.empty}>No website activity in this period.</div>}</article>
        <article className={styles.panel}><header className={styles.panelHeader}><div><h3>Traffic Sources</h3><p>Session source distribution</p></div></header>{sources.length ? <div className={styles.sourceList}>{sources.map((row,i)=><div key={row.name} className={styles.sourceRow}><span><i className={styles.sourceDot}/> {row.name}</span><strong>{row.value}</strong></div>)}</div> : <div className={styles.empty}>No traffic sources.</div>}</article>
        <article className={styles.panel}><header className={styles.panelHeader}><div><h3>Device Distribution</h3><p>Mobile, tablet and desktop</p></div></header>{devices.length ? <ResponsiveContainer width="100%" height={230}><PieChart><Pie data={devices} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={3}>{devices.map((row,i)=><Cell key={row.name} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer> : <div className={styles.empty}>No device data.</div>}</article>
      </section>

      <section className={styles.panel}><header className={styles.panelHeader}><div><h3>Page Performance</h3><p>Search, sort and export public page activity</p></div><button type="button" className={styles.export} onClick={exportPages}><FileSpreadsheet size={15}/>Export CSV</button></header><div className={styles.tableTools}><input type="search" value={search} onChange={(event)=>{setSearch(event.target.value);setPage(1)}} placeholder="Search page URL or title"/><select value={`${sort}:${direction}`} onChange={(event)=>{const [s,d]=event.target.value.split(':');setSort(s);setDirection(d as 'asc'|'desc');setPage(1)}}><option value="pageViews:desc">Page views: High to low</option><option value="pageViews:asc">Page views: Low to high</option><option value="uniqueVisitors:desc">Unique visitors: High to low</option><option value="conversionRate:desc">Conversion rate: High to low</option><option value="bounceRate:asc">Bounce rate: Low to high</option></select></div><div className={styles.tableWrap}><table><thead><tr><th>Page URL</th><th>Page Title</th><th>Unique Visitors</th><th>Page Views</th><th>Conversions</th><th>Conversion Rate</th><th>Bounce Rate</th><th>Avg Time</th><th></th></tr></thead><tbody>{sortedPages.map((row)=><tr key={row.pagePath}><td data-label="Page URL" className={styles.urlCell}>{row.pagePath}</td><td data-label="Page Title">{row.pageTitle}</td><td data-label="Unique Visitors">{row.uniqueVisitors}</td><td data-label="Page Views">{row.pageViews}</td><td data-label="Conversions">{row.conversions}</td><td data-label="Conversion Rate">{row.conversionRate.toFixed(1)}%</td><td data-label="Bounce Rate">{row.bounceRate.toFixed(1)}%</td><td data-label="Avg Time">{Math.round(row.avgTimeOnPage)} sec</td><td><button type="button" className={styles.iconButton} onClick={()=>copyUrl(row.pageUrl)} title="Copy URL"><Copy size={14}/></button><a className={styles.iconButton} href={row.pageUrl} target="_blank" rel="noreferrer" title="Open page"><ExternalLink size={14}/></a></td></tr>)}</tbody></table>{sortedPages.length===0&&!loading&&<div className={styles.empty}>No matching pages.</div>}</div><TablePagination totalItems={pageTotal} currentPage={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} onExportCSV={exportPages}/></section>

      <section className={styles.chartGrid}><article className={styles.panel}><header className={styles.panelHeader}><div><h3>Conversion Analytics</h3><p>{conversions.totalConversions} conversions · {conversions.conversionRate.toFixed(2)}% visitor conversion rate</p></div></header><ResponsiveContainer width="100%" height={250}>{conversions.trend?.length?<BarChart data={conversions.trend}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date"/><YAxis/><Tooltip/><Bar dataKey="conversions" fill="var(--primary)" radius={[6,6,0,0]}/></BarChart>:<span/>}</ResponsiveContainer></article><article className={styles.panel}><header className={styles.panelHeader}><div><h3>Visitor Details</h3><p>Recent anonymous visitors</p></div></header><div className={styles.visitorList}>{visitors.map((visitor)=><div className={styles.visitorRow} key={visitor.id}><div><strong>{visitor.anonymousVisitorId.slice(-12)}</strong><span>{visitor.deviceType} · {visitor.browser} · {visitor.operatingSystem}</span></div><div className={styles.visitorStats}><span>{visitor.totalPageViews} views</span><span>{visitor.totalSessions} sessions</span></div></div>)}</div>{visitors.length===0&&!loading&&<div className={styles.empty}>No visitor activity.</div>}<TablePagination totalItems={visitorTotal} currentPage={visitorPage} pageSize={visitorPageSize} onPageChange={setVisitorPage} onPageSizeChange={setVisitorPageSize}/></article></section>
    </div>
  );
}
