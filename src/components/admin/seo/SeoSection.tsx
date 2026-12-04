'use client';

import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Globe,
  ImageOff,
  Monitor,
  RotateCcw,
  Search,
  Share2,
  Smartphone,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import styles from './SeoSection.module.css';

/* ───────────────────────── Types ───────────────────────── */

interface Product {
  id: string;
  name: string;
  slug?: string;
  sku?: string;
  price?: number | string;
  shortDescription?: string;
  primaryImage?: string;
  stockQuantity?: number;
}

interface SeoSectionProps {
  products: any[];
}

type Health = 'good' | 'warn' | 'bad';
type Device = 'desktop' | 'mobile';
type CardStyle = 'large' | 'compact';

interface HealthCheck {
  id: string;
  label: string;
  detail: string;
  status: Health;
}

/* ─────────────── Module-level constants ─────────────── */

const SITE_URL = 'https://crochet.ditvi.org';
const SITE_HOST = 'crochet.ditvi.org';
const BRAND = 'Ditvi Crochet';

const SITE_BADGES = [
  { label: 'Canonical URLs on', Icon: CheckCircle2 },
  { label: 'Product rich results active', Icon: CheckCircle2 },
  { label: 'Sitemap.xml auto-generated', Icon: Globe },
  { label: 'Open Graph & Twitter tags built in', Icon: Globe },
];

const TITLE_MAX = 60;
const DESC_MAX = 160;

const priceFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const STATUS_ICON = { good: CheckCircle2, warn: AlertTriangle, bad: XCircle } as const;
const STATUS_CLASS: Record<Health, string> = {
  good: 'toneGood',
  warn: 'toneWarn',
  bad: 'toneBad',
};

const METER_CLASS: Record<Health, string> = {
  good: 'meterGood',
  warn: 'meterWarn',
  bad: 'meterBad',
};

const RING_RADIUS = 34;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/* ───────────────────────── Helpers ───────────────────────── */

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function lengthHealth(len: number, goodMin: number, goodMax: number, warnMin: number, warnMax: number): Health {
  if (len >= goodMin && len <= goodMax) return 'good';
  if (len >= warnMin && len <= warnMax) return 'warn';
  return 'bad';
}

function defaultTitleFor(name: string) {
  const options = [`${name} | Handmade Crochet | ${BRAND}`, `${name} | ${BRAND}`, name];
  return options.find((t) => t.length <= TITLE_MAX) ?? options[options.length - 1];
}

function defaultDescriptionFor(p: Product) {
  return (
    p.shortDescription?.trim() ||
    `Handmade crochet ${p.name}, stitched slowly by hand with soft yarn. Order online from ${BRAND}.`
  );
}

function absoluteImage(src?: string) {
  if (!src) return null;
  if (/^https?:\/\//i.test(src)) return src;
  return `${SITE_URL}${src.startsWith('/') ? '' : '/'}${src}`;
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const copy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard unavailable – ignore */
    }
  }, []);

  return { copied, copy };
}

/* ───────────────────────── Small components ───────────────────────── */

const ScoreRing = memo(function ScoreRing({ score }: { score: number }) {
  const tone = score >= 80 ? styles.ringGood : score >= 50 ? styles.ringWarn : styles.ringBad;
  const filled = (score / 100) * RING_LENGTH;
  return (
    <div className={styles.ring}>
      <svg viewBox="0 0 80 80" className={styles.ringSvg} role="img" aria-label={`Search health score ${score} out of 100`}>
        <circle className={styles.ringTrack} cx="40" cy="40" r={RING_RADIUS} fill="none" strokeWidth="8" />
        <circle
          className={`${styles.ringValue} ${tone}`}
          cx="40"
          cy="40"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${RING_LENGTH}`}
          transform="rotate(-90 40 40)"
        />
      </svg>
      <span className={styles.ringText}>{score}</span>
    </div>
  );
});

const LengthMeter = memo(function LengthMeter({
  value,
  max,
  status,
}: {
  value: number;
  max: number;
  status: Health;
}) {
  const width = Math.min(100, (value / max) * 100);
  return (
    <svg className={styles.meter} viewBox="0 0 100 3" preserveAspectRatio="none" aria-hidden="true">
      <rect className={styles.meterTrack} x={0} y={0} width={100} height={3} />
      <rect className={styles[METER_CLASS[status]]} x={0} y={0} width={width} height={3} />
    </svg>
  );
});

function Segment<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { id: T; label: string; Icon: LucideIcon }[];
  label: string;
}) {
  return (
    <div className={styles.segment} role="group" aria-label={label}>
      {options.map(({ id, label: text, Icon }) => (
        <button
          key={id}
          type="button"
          className={`${styles.segBtn} ${value === id ? styles.segActive : ''}`}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          <Icon size={14} aria-hidden="true" />
          <span>{text}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── Per-product studio ───────────────────────── */
/* Keyed by product id in the parent, so edits reset automatically on change. */

const ProductStudio = memo(function ProductStudio({ product }: { product: Product }) {
  const uid = useId();
  const { copied, copy } = useCopy();
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [descDraft, setDescDraft] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [cardStyle, setCardStyle] = useState<CardStyle>('large');

  const defaultTitle = useMemo(() => defaultTitleFor(product.name), [product.name]);
  const defaultDescription = useMemo(() => defaultDescriptionFor(product), [product]);
  const title = titleDraft ?? defaultTitle;
  const description = descDraft ?? defaultDescription;
  const edited = titleDraft !== null || descDraft !== null;

  const slug = product.slug || '';
  const canonicalUrl = slug ? `${SITE_URL}/product/${slug}` : `${SITE_URL}/shop`;
  const price = Number(product.price) || 0;
  const inStock = (product.stockQuantity ?? 1) > 0;
  const image = product.primaryImage || '';

  const checks = useMemo<HealthCheck[]>(() => {
    const titleStatus = lengthHealth(title.length, 30, TITLE_MAX, 20, 70);
    const descStatus = lengthHealth(description.length, 70, DESC_MAX, 50, 180);
    return [
      {
        id: 'title',
        label: 'Page title',
        detail:
          titleStatus === 'good'
            ? `${title.length} characters – fits in search results`
            : title.length > TITLE_MAX
              ? `${title.length} characters – Google will cut it off`
              : `${title.length} characters – a little short`,
        status: titleStatus,
      },
      {
        id: 'description',
        label: 'Meta description',
        detail:
          descStatus === 'good'
            ? `${description.length} characters – fits in search results`
            : description.length > DESC_MAX
              ? `${description.length} characters – the ending will be cut off`
              : `${description.length} characters – add more detail about the piece`,
        status: descStatus,
      },
      {
        id: 'image',
        label: 'Share image',
        detail: image ? 'Photo found for WhatsApp and social cards' : 'Add a product photo so shared links show a picture',
        status: image ? 'good' : 'bad',
      },
      {
        id: 'slug',
        label: 'Page URL',
        detail: !slug
          ? 'No product slug yet'
          : SLUG_PATTERN.test(slug)
            ? 'Clean, lowercase and hyphenated'
            : 'Use lowercase words joined by hyphens',
        status: !slug ? 'bad' : SLUG_PATTERN.test(slug) ? 'good' : 'warn',
      },
      {
        id: 'price',
        label: 'Price in rich result',
        detail: price > 0 ? `${priceFormat.format(price)} appears beside the listing` : 'Set a price to show it in Google',
        status: price > 0 ? 'good' : 'warn',
      },
      {
        id: 'stock',
        label: 'Availability',
        detail: inStock ? 'Marked “In stock” for Google' : 'Marked “Out of stock” for Google',
        status: inStock ? 'good' : 'warn',
      },
    ];
  }, [title, description, image, slug, price, inStock]);

  const score = useMemo(() => {
    const points = checks.reduce((sum, c) => sum + (c.status === 'good' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
    return Math.round((points / checks.length) * 100);
  }, [checks]);

  const titleStatus = checks[0].status;
  const descStatus = checks[1].status;

  const jsonLd = useMemo(() => {
    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description,
      brand: { '@type': 'Brand', name: BRAND },
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'INR',
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@type': 'Organization', name: BRAND },
        ...(price > 0 ? { price } : {}),
      },
    };
    const img = absoluteImage(image);
    if (img) schema.image = [img];
    if (product.sku) schema.sku = product.sku;
    return JSON.stringify(schema, null, 2);
  }, [product.name, product.sku, description, canonicalUrl, inStock, price, image]);

  const serpTitleMax = TITLE_MAX;
  const serpDescMax = device === 'mobile' ? 120 : DESC_MAX;

  const resetDrafts = useCallback(() => {
    setTitleDraft(null);
    setDescDraft(null);
  }, []);

  return (
    <>
      {/* Health */}
      <section className={styles.card} aria-labelledby={`${uid}-health`}>
        <div className={styles.healthHead}>
          <ScoreRing score={score} />
          <div>
            <h3 id={`${uid}-health`} className={styles.cardTitle}>
              Search health
            </h3>
            <p className={styles.cardNote}>
              How well “{product.name}” is set up to be found and shared. It updates as you edit the wording below.
            </p>
          </div>
        </div>

        <ul className={styles.checks}>
          {checks.map((c) => {
            const Icon = STATUS_ICON[c.status];
            return (
              <li key={c.id} className={styles.check}>
                <span className={`${styles.checkIcon} ${styles[STATUS_CLASS[c.status]]}`}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div className={styles.checkText}>
                  <span className={styles.checkLabel}>{c.label}</span>
                  <span className={styles.checkDetail}>{c.detail}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Editor */}
      <section className={styles.card} aria-labelledby={`${uid}-editor`}>
        <div className={styles.cardHead}>
          <div>
            <h3 id={`${uid}-editor`} className={styles.cardTitle}>
              Try your own wording
            </h3>
            <p className={styles.cardNote}>Edits here are for testing only. Nothing is saved to your shop.</p>
          </div>
          {edited && (
            <button type="button" className={styles.ghostBtn} onClick={resetDrafts}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className={styles.editorGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${uid}-title`}>
              Page title
            </label>
            <input
              id={`${uid}-title`}
              type="text"
              className={styles.input}
              value={title}
              onChange={(e) => setTitleDraft(e.target.value)}
              autoComplete="off"
            />
            <LengthMeter value={title.length} max={TITLE_MAX} status={titleStatus} />
            <span className={styles.counter}>
              {title.length} / {TITLE_MAX}
            </span>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${uid}-desc`}>
              Meta description
            </label>
            <textarea
              id={`${uid}-desc`}
              className={`${styles.input} ${styles.textarea}`}
              rows={3}
              value={description}
              onChange={(e) => setDescDraft(e.target.value)}
            />
            <LengthMeter value={description.length} max={DESC_MAX} status={descStatus} />
            <span className={styles.counter}>
              {description.length} / {DESC_MAX}
            </span>
          </div>
        </div>
      </section>

      {/* Previews */}
      <div className={styles.previews}>
        <section className={styles.card} aria-labelledby={`${uid}-serp`}>
          <div className={styles.cardHead}>
            <h3 id={`${uid}-serp`} className={styles.cardTitle}>
              <Search size={18} className={styles.iconPrimary} aria-hidden="true" />
              <span>Google search</span>
            </h3>
            <Segment<Device>
              value={device}
              onChange={setDevice}
              label="Preview device"
              options={[
                { id: 'desktop', label: 'Desktop', Icon: Monitor },
                { id: 'mobile', label: 'Mobile', Icon: Smartphone },
              ]}
            />
          </div>

          <div className={`${styles.serp} ${device === 'mobile' ? styles.serpMobile : ''}`}>
            <div className={styles.serpSite}>
              <span className={styles.favicon} aria-hidden="true">
                D
              </span>
              <div className={styles.serpSiteText}>
                <span className={styles.serpName}>{BRAND}</span>
                <span className={styles.serpUrl}>
                  {SITE_HOST} › product › {slug || 'item'}
                </span>
              </div>
            </div>
            <div className={styles.serpTitle}>{truncate(title, serpTitleMax)}</div>
            <div className={styles.serpSnippet}>{truncate(description, serpDescMax)}</div>
            <div className={styles.serpMeta}>
              {price > 0 && <span className={styles.serpPrice}>{priceFormat.format(price)}</span>}
              <span className={inStock ? styles.serpStock : styles.serpOut}>{inStock ? 'In stock' : 'Out of stock'}</span>
            </div>
          </div>

          <div className={styles.urlRow}>
            <span className={styles.urlText} title={canonicalUrl}>
              {canonicalUrl}
            </span>
            <button type="button" className={styles.ghostBtn} onClick={() => copy('url', canonicalUrl)}>
              {copied === 'url' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied === 'url' ? 'Copied' : 'Copy link'}</span>
            </button>
          </div>
        </section>

        <section className={styles.card} aria-labelledby={`${uid}-social`}>
          <div className={styles.cardHead}>
            <h3 id={`${uid}-social`} className={styles.cardTitle}>
              <Share2 size={18} className={styles.iconYarn} aria-hidden="true" />
              <span>WhatsApp &amp; social share</span>
            </h3>
            <Segment<CardStyle>
              value={cardStyle}
              onChange={setCardStyle}
              label="Card style"
              options={[
                { id: 'large', label: 'Large', Icon: Monitor },
                { id: 'compact', label: 'Compact', Icon: Smartphone },
              ]}
            />
          </div>

          <div className={`${styles.social} ${cardStyle === 'compact' ? styles.socialCompact : ''}`}>
            {image ? (
              <img
                src={image}
                alt={product.name}
                className={styles.socialImg}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className={styles.socialImg} role="img" aria-label="No product photo">
                <span className={styles.noImage}>
                  <ImageOff size={28} aria-hidden="true" />
                  <span>No photo yet</span>
                </span>
              </div>
            )}
            <div className={styles.socialBody}>
              <span className={styles.socialDomain}>{SITE_HOST}</span>
              <span className={styles.socialTitle}>{title}</span>
              <span className={styles.socialDesc}>{description}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Structured data */}
      <section className={styles.card} aria-labelledby={`${uid}-schema`}>
        <div className={styles.cardHead}>
          <div>
            <h3 id={`${uid}-schema`} className={styles.cardTitle}>
              <Code2 size={18} className={styles.iconPrimary} aria-hidden="true" />
              <span>Product structured data (JSON-LD)</span>
            </h3>
            <p className={styles.cardNote}>Helps Google show price and availability next to your listing.</p>
          </div>
          <button type="button" className={styles.ghostBtn} onClick={() => copy('schema', jsonLd)}>
            {copied === 'schema' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied === 'schema' ? 'Copied' : 'Copy JSON'}</span>
          </button>
        </div>
        <pre className={styles.code} tabIndex={0}>
          <code>{jsonLd}</code>
        </pre>
      </section>
    </>
  );
});

/* ───────────────────────── Main component ───────────────────────── */

export default function SeoSection({ products }: SeoSectionProps) {
  const list = products as Product[];
  const [selectedId, setSelectedId] = useState<string>(list[0]?.id || '');
  const uid = useId();

  const index = useMemo(() => {
    const i = list.findIndex((p) => p.id === selectedId);
    return i >= 0 ? i : 0;
  }, [list, selectedId]);

  const active = list[index];

  const go = useCallback(
    (step: number) => {
      if (list.length === 0) return;
      setSelectedId(list[(index + step + list.length) % list.length].id);
    },
    [list, index]
  );

  return (
    <section className={styles.container} aria-labelledby={`${uid}-title`}>
      <header className={styles.banner}>
        <div className={styles.bannerTop}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}>
              <Search size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 id={`${uid}-title`} className={styles.title}>
                Search &amp; share preview
              </h2>
              <p className={styles.subtitle}>
                See how each Ditvi Crochet piece looks on Google and when shared on WhatsApp, then check its structured
                data.
              </p>
            </div>
          </div>
        </div>

        {list.length > 0 && (
          <div className={styles.picker}>
            <label className={styles.pickerLabel} htmlFor={`${uid}-product`}>
              Previewing
            </label>
            <div className={styles.pickerRow}>
              <button
                type="button"
                className={styles.navBtn}
                onClick={() => go(-1)}
                aria-label="Previous product"
                disabled={list.length < 2}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <select
                id={`${uid}-product`}
                className={styles.select}
                value={active?.id ?? ''}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.sku ? ` (${p.sku})` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.navBtn}
                onClick={() => go(1)}
                aria-label="Next product"
                disabled={list.length < 2}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      <ul className={styles.badges}>
        {SITE_BADGES.map(({ label, Icon }) => (
          <li key={label} className={styles.badge}>
            <Icon size={14} className={styles.badgeIcon} aria-hidden="true" />
            <span>{label}</span>
          </li>
        ))}
      </ul>

      {active ? (
        <ProductStudio key={active.id} product={active} />
      ) : (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>
            <Search size={26} aria-hidden="true" />
          </span>
          <h3 className={styles.emptyTitle}>No products to preview yet</h3>
          <p>Add your first crochet piece and its search and share previews will appear here.</p>
        </div>
      )}
    </section>
  );
}