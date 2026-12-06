'use client';

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Gift,
  ImageIcon,
  IndianRupee,
  Link2,
  Loader2,
  PackageOpen,
  Palette,
  Plus,
  PlusCircle,
  RefreshCw,
  Ruler,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from './AddProductSection.module.css';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface FaqItem {
  question: string;
  answer: string;
}

interface MediaItem {
  id: string;
  url: string;
  previewUrl?: string;
  type: 'image' | 'video';
  name: string;
  fileId?: string;
}

interface Category {
  id: string;
  name: string;
}

interface AddProductSectionProps {
  initialProduct?: any;
  onCancel: () => void;
  onSuccess: (product: any, isEdit: boolean) => void;
}

/**
 * Data model (matches the new Product + ProductMedia tables):
 *   Product:       price, compareAtPrice, colors (string[] of hex codes), yarnType,
 *                  makingTime, material, giftWrapPrice, giftWrapDesc, primaryImage ...
 *   ProductMedia:  one row per image / video (type, url, fileId, name, position)
 * The API receives `media` as an array and should replace the product's media rows with it.
 */
interface FormState {
  name: string;
  sku: string;
  stockQuantity: string;
  pieceCount: string;
  categoryId: string;
  yarnType: string;
  makingTime: string;
  price: string;
  mrp: string;
  addOnPrice: string;
  addOnDesc: string;
  summary: string;
  hook: string;
  bestFor: string;
  features: string;
  benefits: string;
  care: string;
  howTo: string;
  story: string;
  badges: string;
  material: string;
  stitchType: string;
  size: string;
  weight: string;
  origin: string;
}

type SectionKey = 'media' | 'basic' | 'pricing' | 'story' | 'details' | 'specs';

/* ------------------------------------------------------------------ */
/* Helpers (module scope = created once, no re-allocation per render)  */
/* ------------------------------------------------------------------ */

const EMPTY_FAQ: FaqItem = { question: '', answer: '' };
const MAX_DIM = 1600;
const MAX_COLORS = 12;
const UPLOAD_CONCURRENCY = 3;
const FALLBACK_IMAGE = '/images/ditvi-logo.png';
const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const DEFAULT_BADGES =
  '100% Handmade with Love\nSoft & Skin-Friendly Yarn\nMade to Order\nTrusted by 300+ Happy Customers';
const DEFAULT_ADDON_DESC =
  'Beautifully packed in an eco-friendly gift box with a handwritten note, ready to surprise someone special.';

const toLines = (value: string): string[] =>
  value
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

const joinLines = (value: unknown, fallback = ''): string =>
  Array.isArray(value) ? value.join('\n') : fallback;

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** "abc" | "#abc" | "aabbcc" -> "#AABBCC", or null when invalid. */
function normalizeHex(value: string): string | null {
  const match = HEX_PATTERN.exec(value.trim());
  if (!match) return null;
  let hex = match[1].toUpperCase();
  if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
  return `#${hex}`;
}

function initColors(p: any): string[] {
  const raw: unknown[] = Array.isArray(p?.colors) ? p.colors : [];
  const result: string[] = [];
  for (const c of raw) {
    const hex = normalizeHex(String(c));
    if (hex && !result.includes(hex)) result.push(hex);
  }
  return result;
}

function generateSku(productName: string): string {
  const words = productName
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  let prefix = 'CRO';
  if (words.length >= 2) {
    prefix = words
      .slice(0, 3)
      .map((w) => w[0])
      .join('');
  } else if (words.length === 1 && words[0].length >= 2) {
    prefix = words[0].slice(0, 3);
  }
  return `DC-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function discountPercent(price: string, mrp: string): number {
  const p = Number(price);
  const m = Number(mrp);
  if (!p || !m || m <= p) return 0;
  return Math.round((1 - p / m) * 100);
}

function formatINR(value: string): string {
  const n = Number(value);
  return n ? `₹${n.toLocaleString('en-IN')}` : '—';
}

/** Compresses an image client-side (max 1600px, WebP 82%) before uploading. */
async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > MAX_DIM || height > MAX_DIM) {
        if (width >= height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          // Release canvas memory immediately
          canvas.width = 0;
          canvas.height = 0;
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, '');
          const compressed = new File([blob], `${baseName}.webp`, {
            type: 'image/webp',
            lastModified: Date.now(),
          });
          resolve(compressed.size < file.size ? compressed : file);
        },
        'image/webp',
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

async function uploadMedia(file: File, folder: string): Promise<MediaItem> {
  const toSend = file.type.startsWith('image/') ? await compressImageFile(file) : file;
  const body = new FormData();
  body.append('file', toSend);
  body.append('category', folder);

  const res = await fetch('/api/admin/drive/upload', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Upload failed for ${toSend.name}`);

  return {
    id: uid(),
    url: data.url || data.thumbnail || '',
    previewUrl: URL.createObjectURL(toSend),
    type: toSend.type.startsWith('video/') ? 'video' : 'image',
    name: toSend.name,
    fileId: data.fileId,
  };
}

function folderFor(name: string): string {
  return (name.trim() || 'Product-Uploads').replace(/[^a-zA-Z0-9 _-]/g, '');
}

function initMedia(p: any): MediaItem[] {
  // Preferred: rows from the ProductMedia table
  if (Array.isArray(p?.media) && p.media.length > 0) {
    return [...p.media]
      .sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))
      .map((m: any) => ({
        id: m.id || uid(),
        url: m.url,
        type: m.type === 'video' ? 'video' : 'image',
        name: m.name || 'Media',
        fileId: m.fileId || undefined,
      }));
  }
  // Legacy: media stored inside structuredContent
  const legacy = p?.structuredContent?.media;
  if (Array.isArray(legacy) && legacy.length > 0) return legacy;
  if (p?.primaryImage) {
    return [{ id: 'existing-primary', url: p.primaryImage, type: 'image', name: p.name || 'Primary Image' }];
  }
  return [];
}

function initForm(p: any): FormState {
  const sc = p?.structuredContent || {};
  const spec = sc.specifications || {};
  return {
    name: p?.name || '',
    sku: p?.sku || generateSku(p?.name || ''),
    stockQuantity: p?.stockQuantity !== undefined ? String(p.stockQuantity) : '10',
    pieceCount: p?.pieceCount !== undefined ? String(p.pieceCount) : '1',
    categoryId: p?.categoryId || '',
    yarnType: p?.yarnType || '',
    makingTime: p?.makingTime || '',
    price: p?.price ? String(p.price) : '499',
    mrp: p?.compareAtPrice ? String(p.compareAtPrice) : '699',
    addOnPrice:
      p?.giftWrapPrice !== undefined && p?.giftWrapPrice !== null ? String(p.giftWrapPrice) : '99',
    addOnDesc: p?.giftWrapDesc || DEFAULT_ADDON_DESC,
    summary: sc.productSummary || p?.description || '',
    hook: sc.emotionalHook || p?.shortDescription || '',
    bestFor: sc.bestFor || '',
    features: joinLines(sc.keyFeatures),
    benefits: joinLines(sc.benefits),
    care: joinLines(sc.careInstructions),
    howTo: joinLines(sc.howToUse),
    story: joinLines(sc.giftingIdeas ?? sc.spiritualSignificance),
    badges: joinLines(sc.trustBadges, DEFAULT_BADGES),
    material: p?.material || spec.material || '',
    stitchType: spec.stitchType || spec.beadType || 'Single & Half Double Crochet',
    size: spec.size || 'Approx. 25 cm',
    weight: spec.weight || 'Light & Soft',
    origin: spec.origin || 'Handmade in India',
  };
}

const SAMPLE_COLORS = ['#F5E6D3', '#B5835A', '#E8B4B8', '#87CEEB'];

const SAMPLE_FORM: Omit<FormState, 'sku'> = {
  name: 'Amigurumi Teddy Bear',
  stockQuantity: '10',
  pieceCount: '1',
  categoryId: '',
  yarnType: 'Soft Milk Cotton',
  makingTime: '3-5 days',
  price: '799',
  mrp: '1099',
  addOnPrice: '99',
  addOnDesc: DEFAULT_ADDON_DESC,
  summary:
    'This Amigurumi Teddy Bear is lovingly crocheted by hand using ultra-soft milk cotton yarn. Every stitch is tight and even, so the bear holds its shape beautifully and stays safe for little hands. Stuffed with hypoallergenic fibre fill and finished with embroidered features, it makes a cuddly companion for kids and a charming decor piece for grown-ups.',
  hook: 'Handmade with love, stitch by stitch, to become your favourite cuddle buddy.',
  bestFor:
    'Baby showers, birthdays, newborn photoshoots, nursery decor and thoughtful gifts for someone special.',
  features:
    'Hand-crocheted with premium milk cotton yarn\nTight stitches that keep stuffing secure\nEmbroidered eyes and nose (no small parts)\nHypoallergenic polyfill stuffing\nMulti-colour design\nOptional gift wrap with a handwritten note',
  benefits:
    'Soft, gentle and safe for babies and kids\nLong-lasting and keeps its shape after cuddles\nUnique handmade charm, no two are exactly alike\nA personal gift that feels truly special\nAdds warmth and character to any room',
  care: 'Spot clean gently with mild soap and a damp cloth\nHand wash in cool water if needed\nReshape and air dry away from direct sunlight\nAvoid tumble drying or bleach',
  howTo:
    'Place on a shelf, crib-side or bed as decor\nUse as a cuddle toy for kids above 6 months\nGift it with a personalised note\nUse as a prop for baby photoshoots',
  story:
    'Perfect baby shower and newborn gift\nA keepsake that grows with your child\nGreat for birthdays and anniversaries\nCustom colours available on request',
  badges: DEFAULT_BADGES,
  material: 'Milk Cotton Yarn',
  stitchType: 'Single Crochet (Amigurumi)',
  size: 'Approx. 25 cm',
  weight: 'Light & Soft',
  origin: 'Handmade in India',
};

const SAMPLE_FAQS: FaqItem[] = [
  {
    question: 'Is it safe for babies?',
    answer: 'Yes. Features are embroidered (no plastic parts) and the yarn is soft, skin-friendly cotton.',
  },
  {
    question: 'Can I choose a custom colour?',
    answer: 'Absolutely! Message us your preferred colours and we will crochet it to order.',
  },
  {
    question: 'How long does it take to make?',
    answer: 'Each piece is made to order and usually ships in 3-5 working days.',
  },
  {
    question: 'How do I wash it?',
    answer: 'Spot clean with mild soap, or hand wash gently in cool water and air dry.',
  },
];

/* ------------------------------------------------------------------ */
/* Small memoised building blocks                                      */
/* ------------------------------------------------------------------ */

type FieldChange = React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

interface TextFieldProps {
  label: string;
  name: keyof FormState;
  value: string;
  onChange: FieldChange;
  type?: 'text' | 'number';
  placeholder?: string;
  hint?: string;
  mono?: boolean;
  min?: number;
}

const TextField = memo(function TextField({
  label,
  name,
  value,
  onChange,
  type = 'text',
  placeholder,
  hint,
  mono,
  min,
}: TextFieldProps) {
  return (
    <div className={styles.inputGroup}>
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        inputMode={type === 'number' ? 'numeric' : undefined}
        min={min}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={mono ? `${styles.input} ${styles.monoInput}` : styles.input}
      />
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
});

interface AreaFieldProps {
  label: string;
  name: keyof FormState;
  value: string;
  onChange: FieldChange;
  rows?: number;
  placeholder?: string;
  hint?: string;
}

const AreaField = memo(function AreaField({ label, name, value, onChange, rows = 4, placeholder, hint }: AreaFieldProps) {
  return (
    <div className={styles.inputGroup}>
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={styles.textarea}
      />
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
});

/** Colour dot drawn with SVG attributes, so no inline CSS is needed for dynamic colours. */
const Swatch = memo(function Swatch({ hex, size = 18 }: { hex: string; size?: number }) {
  return (
    <svg className={styles.swatch} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill={hex} stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
});

interface ColorPickerProps {
  colors: string[];
  onChange: (next: string[]) => void;
}

const ColorPicker = memo(function ColorPicker({ colors, onChange }: ColorPickerProps) {
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');

  // The native picker needs a valid #rrggbb value at all times
  const nativeValue = (normalizeHex(draft) ?? '#000000').toLowerCase();

  const addColors = useCallback(() => {
    const tokens = draft.split(/[\s,;]+/).filter(Boolean);
    if (tokens.length === 0) return;

    const next = [...colors];
    const invalid: string[] = [];
    for (const token of tokens) {
      const hex = normalizeHex(token);
      if (!hex) invalid.push(token);
      else if (!next.includes(hex)) next.push(hex);
    }

    if (next.length > MAX_COLORS) {
      setMessage(`You can add up to ${MAX_COLORS} colours.`);
      return;
    }

    onChange(next);
    setDraft(invalid.join(' '));
    setMessage(invalid.length > 0 ? `Not a valid hex code: ${invalid.join(', ')}` : '');
  }, [draft, colors, onChange]);

  const removeColor = useCallback(
    (hex: string) => onChange(colors.filter((c) => c !== hex)),
    [colors, onChange]
  );

  return (
    <div className={`${styles.inputGroup} ${styles.fullRow}`}>
      <label htmlFor="colorHex" className={styles.label}>
        Colour Options (hex codes)
      </label>

      <div className={styles.colorControls}>
        <input
          type="color"
          aria-label="Pick a colour"
          value={nativeValue}
          onChange={(e) => setDraft(e.target.value.toUpperCase())}
          className={styles.colorNative}
        />
        <input
          id="colorHex"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addColors();
            }
          }}
          placeholder="#RRGGBB (paste several, separated by commas)"
          autoComplete="off"
          spellCheck={false}
          className={`${styles.input} ${styles.monoInput} ${styles.colorHex}`}
        />
        <button type="button" onClick={addColors} className={styles.secondaryBtn}>
          <Plus size={16} />
          <span>Add colour</span>
        </button>
      </div>

      <span className={styles.hint}>
        An item can use several colours. Add each hex code, up to {MAX_COLORS}. Short codes like #FFF also work.
      </span>
      {message && (
        <span className={styles.colorError} role="alert">
          {message}
        </span>
      )}

      {colors.length > 0 && (
        <ul className={styles.colorChips}>
          {colors.map((hex) => (
            <li key={hex} className={styles.colorChip}>
              <Swatch hex={hex} />
              <span>{hex}</span>
              <button
                type="button"
                className={styles.chipRemove}
                onClick={() => removeColor(hex)}
                aria-label={`Remove colour ${hex}`}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

interface SectionProps {
  id: SectionKey;
  title: string;
  icon: LucideIcon;
  open: boolean;
  onToggle: (id: SectionKey) => void;
  done?: boolean;
  children: React.ReactNode;
}

const Section = memo(function Section({ id, title, icon: Icon, open, onToggle, done, children }: SectionProps) {
  return (
    <section className={open ? `${styles.section} ${styles.sectionOpen}` : styles.section}>
      <button
        type="button"
        className={styles.sectionHeader}
        onClick={() => onToggle(id)}
        aria-expanded={open}
        aria-controls={`section-${id}`}
      >
        <span className={styles.sectionTitle}>
          <span className={styles.sectionIconWrap}>
            <Icon size={18} />
          </span>
          {title}
        </span>
        <span className={styles.sectionMeta}>
          {done && (
            <span className={styles.sectionBadge}>
              <Check size={12} /> Done
            </span>
          )}
          <ChevronDown size={18} className={styles.chevron} />
        </span>
      </button>
      <div id={`section-${id}`} className={styles.sectionBody}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionContent}>{children}</div>
        </div>
      </div>
    </section>
  );
});

interface MediaCardProps {
  item: MediaItem;
  index: number;
  total: number;
  onMove: (index: number, dir: -1 | 1) => void;
  onReplace: (index: number) => void;
  onRemove: (index: number) => void;
}

const MediaCard = memo(function MediaCard({ item, index, total, onMove, onReplace, onRemove }: MediaCardProps) {
  const videoSrc =
    item.previewUrl || (item.fileId && !item.fileId.startsWith('mock_') ? `/api/media/${item.fileId}` : item.url);

  return (
    <div className={styles.mediaCard}>
      <div className={styles.mediaThumbWrap}>
        {item.type === 'video' ? (
          <video src={videoSrc} className={styles.mediaThumb} controls muted playsInline preload="metadata" />
        ) : (
          <img
            src={item.previewUrl || item.url}
            alt={item.name}
            className={styles.mediaThumb}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const target = e.currentTarget;
              if (item.fileId && !target.src.includes('drive.google.com/thumbnail')) {
                target.src = `https://drive.google.com/thumbnail?id=${item.fileId}&sz=w800`;
              }
            }}
          />
        )}
        <span className={styles.posBadge}>{index === 0 ? 'Cover' : `#${index + 1}`}</span>
        {item.type === 'video' && (
          <span className={styles.videoBadge}>
            <Video size={12} />
          </span>
        )}
      </div>
      <div className={styles.mediaActions}>
        <div className={styles.actionGroup}>
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            className={styles.iconActionBtn}
            title="Move left"
            aria-label="Move left"
          >
            <ArrowLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1}
            className={styles.iconActionBtn}
            title="Move right"
            aria-label="Move right"
          >
            <ArrowRight size={14} />
          </button>
          <button
            type="button"
            onClick={() => onReplace(index)}
            className={styles.iconActionBtn}
            title="Replace media"
            aria-label="Replace media"
          >
            <RefreshCw size={14} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => onRemove(index)}
          className={`${styles.iconActionBtn} ${styles.deleteActionBtn}`}
          title="Remove"
          aria-label="Remove media"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function AddProductSection({ initialProduct, onCancel, onSuccess }: AddProductSectionProps) {
  const isEdit = Boolean(initialProduct?.id);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceIndexRef = useRef<number | null>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  const [form, setForm] = useState<FormState>(() => initForm(initialProduct));
  const [colors, setColors] = useState<string[]>(() => initColors(initialProduct));
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(Boolean(initialProduct?.sku));
  const [categories, setCategories] = useState<Category[]>([]);
  const [faqList, setFaqList] = useState<FaqItem[]>(() => {
    const faqs = initialProduct?.structuredContent?.faqs;
    return Array.isArray(faqs) && faqs.length > 0 ? faqs : [{ ...EMPTY_FAQ }];
  });
  const [mediaList, setMediaList] = useState<MediaItem[]>(() => initMedia(initialProduct));
  const [manualUrl, setManualUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    media: true,
    basic: true,
    pricing: true,
    story: false,
    details: false,
    specs: false,
  });

  /* ---------- effects ---------- */

  // Load categories
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await fetch('/api/admin/categories');
        if (!res.ok || !mounted) return;
        const data = await res.json();
        if (!mounted || !data.categories) return;
        setCategories(data.categories);
        if (!initialProduct?.categoryId && data.categories.length > 0) {
          setForm((p) => (p.categoryId ? p : { ...p, categoryId: data.categories[0].id }));
        }
      } catch (e: any) {
        if (mounted) {
          console.error('Failed to load categories:', e);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [initialProduct?.categoryId]);

  // Free every blob URL on unmount
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  /* ---------- field handlers ---------- */

  const onField = useCallback<FieldChange>((e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  }, []);

  const onNameChange = useCallback<FieldChange>(
    (e) => {
      const value = e.target.value;
      setForm((p) => ({
        ...p,
        name: value,
        sku: !isEdit && !skuManuallyEdited ? generateSku(value) : p.sku,
      }));
    },
    [isEdit, skuManuallyEdited]
  );

  const onSkuChange = useCallback<FieldChange>((e) => {
    const value = e.target.value;
    setSkuManuallyEdited(true);
    setForm((p) => ({ ...p, sku: value }));
  }, []);

  const regenerateSku = useCallback(() => {
    setSkuManuallyEdited(false);
    setForm((p) => ({ ...p, sku: generateSku(p.name) }));
  }, []);

  const toggleSection = useCallback((id: SectionKey) => {
    setOpen((p) => ({ ...p, [id]: !p[id] }));
  }, []);

  const loadSample = useCallback(() => {
    setForm((p) => ({ ...SAMPLE_FORM, categoryId: p.categoryId, sku: generateSku(SAMPLE_FORM.name) }));
    setColors(SAMPLE_COLORS);
    setSkuManuallyEdited(false);
    setFaqList(SAMPLE_FAQS);
    setOpen({ media: true, basic: true, pricing: true, story: true, details: true, specs: true });
  }, []);

  /* ---------- media handlers ---------- */

  const trackPreview = useCallback((items: MediaItem[]) => {
    items.forEach((i) => i.previewUrl && previewUrlsRef.current.add(i.previewUrl));
  }, []);

  const releasePreview = useCallback((item?: MediaItem) => {
    if (item?.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
      previewUrlsRef.current.delete(item.previewUrl);
    }
  }, []);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const valid = files.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
      if (valid.length === 0) return;

      const folder = folderFor(form.name);
      setUploading(true);
      setError(null);

      try {
        const uploaded: MediaItem[] = [];
        // Limited concurrency keeps memory and network usage under control
        for (let i = 0; i < valid.length; i += UPLOAD_CONCURRENCY) {
          const batch = valid.slice(i, i + UPLOAD_CONCURRENCY);
          const results = await Promise.all(batch.map((f) => uploadMedia(f, folder)));
          uploaded.push(...results);
        }
        trackPreview(uploaded);
        setMediaList((prev) => [...prev, ...uploaded]);
      } catch (err: any) {
        setError(err.message || 'Media upload failed');
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [form.name, trackPreview]
  );

  const onFilesPicked = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) uploadFiles(Array.from(e.target.files));
    },
    [uploadFiles]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      uploadFiles(Array.from(e.dataTransfer.files));
    },
    [uploadFiles]
  );

  const moveMedia = useCallback((index: number, direction: -1 | 1) => {
    setMediaList((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }, []);

  const removeMedia = useCallback(
    (index: number) => {
      setMediaList((prev) => {
        releasePreview(prev[index]);
        return prev.filter((_, i) => i !== index);
      });
    },
    [releasePreview]
  );

  const startReplace = useCallback((index: number) => {
    replaceIndexRef.current = index;
    replaceInputRef.current?.click();
  }, []);

  const onReplacePicked = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      const index = replaceIndexRef.current;
      if (!file || index === null) return;

      setUploading(true);
      setError(null);

      try {
        const next = await uploadMedia(file, folderFor(form.name));
        trackPreview([next]);

        const oldItem = mediaList[index];
        // A not-yet-saved upload is deleted from Drive right away
        if (oldItem?.fileId && !isEdit) {
          fetch('/api/admin/drive/upload', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileId: oldItem.fileId }),
          }).catch(() => { });
        }
        releasePreview(oldItem);
        setMediaList((prev) => prev.map((item, i) => (i === index ? next : item)));
      } catch (err: any) {
        setError(err.message || 'Replace media failed');
      } finally {
        setUploading(false);
        replaceIndexRef.current = null;
        if (replaceInputRef.current) replaceInputRef.current.value = '';
      }
    },
    [form.name, isEdit, mediaList, releasePreview, trackPreview]
  );

  const addManualMediaUrl = useCallback(() => {
    const url = manualUrl.trim();
    if (!url) return;
    const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(url);
    setMediaList((prev) => [
      ...prev,
      { id: `manual-${uid()}`, url, type: isVideo ? 'video' : 'image', name: 'External Media' },
    ]);
    setManualUrl('');
  }, [manualUrl]);

  /* ---------- FAQ handlers ---------- */

  const updateFaq = useCallback((idx: number, key: keyof FaqItem, value: string) => {
    setFaqList((prev) => prev.map((item, i) => (i === idx ? { ...item, [key]: value } : item)));
  }, []);

  const removeFaq = useCallback((idx: number) => {
    setFaqList((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ ...EMPTY_FAQ }]));
  }, []);

  const addFaq = useCallback(() => setFaqList((prev) => [...prev, { ...EMPTY_FAQ }]), []);

  /* ---------- derived values ---------- */

  const coverImage = useMemo(() => {
    const img = mediaList.find((m) => m.type === 'image');
    return img ? img.previewUrl || img.url : '';
  }, [mediaList]);

  const progress = useMemo(() => {
    const checks = [
      { label: 'Photos added', done: mediaList.length > 0 },
      { label: 'Name & SKU', done: Boolean(form.name.trim() && form.sku.trim()) },
      { label: 'Price set', done: Number(form.price) > 0 },
      { label: 'Colours added', done: colors.length > 0 },
      { label: 'Summary written', done: form.summary.trim().length > 30 },
      { label: 'Features listed', done: toLines(form.features).length > 0 },
    ];
    const percent = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
    return { checks, percent };
  }, [mediaList.length, colors.length, form.name, form.sku, form.price, form.summary, form.features]);

  const off = discountPercent(form.price, form.mrp);
  const sectionDone = {
    media: mediaList.length > 0,
    basic: Boolean(form.name.trim() && form.sku.trim()),
    pricing: Number(form.price) > 0,
    story: form.summary.trim().length > 30,
  };

  /* ---------- submit ---------- */

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);

      if (!form.name.trim() || !form.sku.trim()) {
        setOpen((p) => ({ ...p, basic: true }));
        setError('Product Name and SKU are required.');
        return;
      }
      if (!form.categoryId) {
        setOpen((p) => ({ ...p, basic: true }));
        setError('Please choose a product category.');
        return;
      }
      const price = Number(form.price);
      const mrp = Number(form.mrp);
      if (!price || price < 0) {
        setOpen((p) => ({ ...p, pricing: true }));
        setError('Please enter a selling price.');
        return;
      }
      if (mrp && mrp < price) {
        setOpen((p) => ({ ...p, pricing: true }));
        setError('Original MRP must be equal to or higher than the selling price.');
        return;
      }

      setSubmitting(true);
      try {
        const structuredContent = {
          productSummary: form.summary,
          keyFeatures: toLines(form.features),
          benefits: toLines(form.benefits),
          bestFor: form.bestFor,
          emotionalHook: form.hook,
          careInstructions: toLines(form.care),
          howToUse: toLines(form.howTo),
          specifications: {
            material: form.material,
            stitchType: form.stitchType,
            size: form.size,
            weight: form.weight,
            origin: form.origin,
          },
          trustBadges: toLines(form.badges),
          giftingIdeas: toLines(form.story),
          faqs: faqList
            .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
            .filter((f) => f.question && f.answer),
        };

        const firstImage = mediaList.find((m) => m.type === 'image')?.url || mediaList[0]?.url || FALLBACK_IMAGE;
        const endpoint = isEdit ? `/api/admin/products/${initialProduct.id}` : '/api/admin/products';

        const res = await fetch(endpoint, {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name.trim(),
            sku: form.sku.trim(),
            categoryId: form.categoryId || undefined,
            shortDescription: form.hook || form.summary.slice(0, 140),
            description: form.summary,
            price,
            compareAtPrice: mrp || null,
            giftWrapPrice: Number(form.addOnPrice) || 0,
            giftWrapDesc: form.addOnDesc,
            colors,
            yarnType: form.yarnType.trim() || null,
            makingTime: form.makingTime.trim() || null,
            material: form.material.trim() || null,
            stockQuantity: Number(form.stockQuantity) || 0,
            pieceCount: Math.max(1, Number(form.pieceCount) || 1),
            primaryImage: firstImage,
            // Replaces the rows of the ProductMedia table for this product
            media: mediaList.map((m, idx) => ({
              type: m.type,
              url: m.url,
              fileId: m.fileId || null,
              name: m.name,
              position: idx + 1,
            })),
            structuredContent,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save product');
        onSuccess(data.product, isEdit);
      } catch (err: any) {
        setError(err.message || 'Could not save product.');
      } finally {
        setSubmitting(false);
      }
    },
    [form, colors, faqList, mediaList, isEdit, initialProduct?.id, onSuccess]
  );

  /* ---------- render ---------- */

  return (
    <div className={styles.wrapper}>
      <header className={styles.topBar}>
        <div className={styles.titleGroup}>
          <button type="button" onClick={onCancel} className={styles.backBtn}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          <div>
            <p className={styles.eyebrow}>Ditvi Crochet · Handmade catalogue</p>
            <h2 className={styles.title}>{isEdit ? `Edit: ${initialProduct.name}` : 'Add New Crochet Product'}</h2>
            <div className={styles.heroChips}>
              <span className={styles.chip}>{mediaList.length} media</span>
              <span className={styles.chip}>{colors.length} colours</span>
              <span className={styles.chip}>{toLines(form.features).length} features</span>
              <span className={styles.chip}>{faqList.filter((f) => f.question.trim()).length} FAQs</span>
            </div>
          </div>
        </div>

        <button type="button" onClick={loadSample} className={styles.templateBtn}>
          <Sparkles size={16} />
          <span>Load Teddy Bear Sample</span>
        </button>
      </header>

      <div className={styles.progressWrap}>
        <progress className={styles.progressBar} value={progress.percent} max={100} aria-label="Form completion" />
        <span className={styles.progressText}>{progress.percent}% complete</span>
      </div>

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.layout} noValidate>
        <div className={styles.form}>
          {/* 1. Media */}
          <Section id="media" title="Photos & Videos" icon={ImageIcon} open={open.media} onToggle={toggleSection} done={sectionDone.media}>
            <input ref={fileInputRef} type="file" accept="image/*,video/*" multiple onChange={onFilesPicked} className={styles.hiddenInput} />
            <input ref={replaceInputRef} type="file" accept="image/*,video/*" onChange={onReplacePicked} className={styles.hiddenInput} />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={dragging ? `${styles.dropzone} ${styles.dropzoneActive}` : styles.dropzone}
            >
              {uploading ? <Loader2 size={28} className={styles.spin} /> : <UploadCloud size={28} />}
              <span className={styles.dropzoneText}>
                {uploading ? 'Compressing & uploading…' : 'Tap to upload or drag & drop'}
              </span>
              <span className={styles.dropzoneSub}>
                Multiple photos and videos allowed · Saved to Drive folder “{folderFor(form.name)}” · images auto-compressed to WebP
              </span>
            </button>

            <div className={styles.urlRow}>
              <div className={styles.urlInputWrap}>
                <Link2 size={16} className={styles.urlIcon} />
                <input
                  type="text"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addManualMediaUrl();
                    }
                  }}
                  placeholder="Or paste an image / video URL"
                  className={`${styles.input} ${styles.urlInput}`}
                  aria-label="Media URL"
                />
              </div>
              <button type="button" onClick={addManualMediaUrl} className={styles.secondaryBtn}>
                Add URL
              </button>
            </div>

            {mediaList.length > 0 && (
              <div className={styles.mediaGrid}>
                {mediaList.map((item, index) => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    index={index}
                    total={mediaList.length}
                    onMove={moveMedia}
                    onReplace={startReplace}
                    onRemove={removeMedia}
                  />
                ))}
              </div>
            )}
          </Section>

          {/* 2. Basic info */}
          <Section id="basic" title="Basic Info, Colours & Yarn" icon={PackageOpen} open={open.basic} onToggle={toggleSection} done={sectionDone.basic}>
            <div className={styles.grid3}>
              <div className={styles.inputGroup}>
                <label htmlFor="name" className={styles.label}>
                  Product Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={onNameChange}
                  placeholder="e.g. Amigurumi Teddy Bear"
                  className={styles.input}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="sku" className={styles.label}>
                  SKU * (auto-generated)
                </label>
                <div className={styles.skuRow}>
                  <input
                    id="sku"
                    name="sku"
                    type="text"
                    value={form.sku}
                    onChange={onSkuChange}
                    placeholder="DC-PRD-1234"
                    className={`${styles.input} ${styles.monoInput}`}
                  />
                  <button type="button" onClick={regenerateSku} className={styles.iconBtn} title="Regenerate SKU" aria-label="Regenerate SKU">
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>

              <TextField label="Stock Quantity" name="stockQuantity" type="number" min={0} value={form.stockQuantity} onChange={onField} />
              <TextField label="Pieces per Product" name="pieceCount" type="number" min={1} value={form.pieceCount} onChange={onField} />

              <div className={`${styles.inputGroup} ${styles.fullRow}`}>
                <label htmlFor="categoryId" className={styles.label}>
                  Product Category *
                </label>
                <select id="categoryId" name="categoryId" value={form.categoryId} onChange={onField} className={styles.input}>
                  {categories.length === 0 && <option value="">Loading categories…</option>}
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <ColorPicker colors={colors} onChange={setColors} />

              <TextField label="Yarn Type" name="yarnType" value={form.yarnType} onChange={onField} placeholder="e.g. Soft Milk Cotton" />
              <TextField label="Making Time" name="makingTime" value={form.makingTime} onChange={onField} placeholder="e.g. 3-5 days" />
            </div>
          </Section>

          {/* 3. Pricing */}
          <Section id="pricing" title="Price & Gift Add-on" icon={IndianRupee} open={open.pricing} onToggle={toggleSection} done={sectionDone.pricing}>
            <p className={styles.sectionNote}>One price for this product. The discount is calculated from the original MRP.</p>

            <div className={styles.grid2}>
              <TextField label="Selling Price (₹) *" name="price" type="number" min={0} value={form.price} onChange={onField} />
              <TextField
                label="Original MRP (₹)"
                name="mrp"
                type="number"
                min={0}
                value={form.mrp}
                onChange={onField}
                hint={off > 0 ? `Customers save ${off}%` : 'Leave empty for no discount'}
              />
            </div>

            <div className={styles.addOnBox}>
              <div className={styles.addOnTitle}>
                <Gift size={18} />
                <strong>Gift Wrap &amp; Personal Note (optional add-on)</strong>
              </div>
              <div className={styles.grid2}>
                <TextField label="Add-on Price (+ ₹)" name="addOnPrice" type="number" min={0} value={form.addOnPrice} onChange={onField} />
                <TextField label="Add-on Description" name="addOnDesc" value={form.addOnDesc} onChange={onField} />
              </div>
            </div>
          </Section>

          {/* 4. Story */}
          <Section id="story" title="Product Story & Highlights" icon={Palette} open={open.story} onToggle={toggleSection} done={sectionDone.story}>
            <div className={styles.stack}>
              <div className={styles.inputGroup}>
                <label htmlFor="summary" className={styles.label}>
                  Product Summary
                </label>
                <textarea
                  id="summary"
                  name="summary"
                  rows={5}
                  value={form.summary}
                  onChange={onField}
                  placeholder="Describe the yarn, stitches, finishing and who it is perfect for…"
                  className={styles.textarea}
                />
                <span className={styles.hint}>{form.summary.length} characters</span>
              </div>
              <div className={styles.grid2}>
                <TextField label="Emotional Hook" name="hook" value={form.hook} onChange={onField} placeholder="Handmade with love, stitch by stitch…" />
                <TextField label="Best For" name="bestFor" value={form.bestFor} onChange={onField} placeholder="Baby showers, birthdays, decor…" />
              </div>
            </div>
          </Section>

          {/* 5. Lists */}
          <Section id="details" title="Features, Care & Gifting (one per line)" icon={Gift} open={open.details} onToggle={toggleSection}>
            <div className={styles.grid2}>
              <AreaField label="Key Features" name="features" value={form.features} onChange={onField} />
              <AreaField label="Benefits" name="benefits" value={form.benefits} onChange={onField} />
              <AreaField label="Care Instructions" name="care" rows={3} value={form.care} onChange={onField} />
              <AreaField label="How to Use / Display" name="howTo" rows={3} value={form.howTo} onChange={onField} />
              <AreaField label="Gifting Ideas" name="story" rows={3} value={form.story} onChange={onField} />
              <AreaField label="Trust Badges" name="badges" rows={3} value={form.badges} onChange={onField} />
            </div>
          </Section>

          {/* 6. Specs & FAQ */}
          <Section id="specs" title="Specifications & FAQs" icon={Ruler} open={open.specs} onToggle={toggleSection}>
            <div className={`${styles.grid3} ${styles.specGrid}`}>
              <TextField label="Material" name="material" value={form.material} onChange={onField} />
              <TextField label="Stitch Type" name="stitchType" value={form.stitchType} onChange={onField} />
              <TextField label="Size" name="size" value={form.size} onChange={onField} />
              <TextField label="Feel / Weight" name="weight" value={form.weight} onChange={onField} />
              <TextField label="Origin" name="origin" value={form.origin} onChange={onField} />
            </div>

            <div className={styles.faqHeading}>
              <CircleHelp size={16} />
              <span>Frequently Asked Questions</span>
            </div>

            <div className={styles.faqList}>
              {faqList.map((faq, idx) => (
                <div key={idx} className={styles.faqRow}>
                  <div className={styles.faqFields}>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                      placeholder={`Question ${idx + 1}`}
                      className={styles.input}
                      aria-label={`FAQ question ${idx + 1}`}
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                      placeholder="Enter answer…"
                      className={styles.textarea}
                      aria-label={`FAQ answer ${idx + 1}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFaq(idx)}
                    className={`${styles.iconBtn} ${styles.deleteActionBtn}`}
                    title="Remove FAQ"
                    aria-label="Remove FAQ"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              <button type="button" onClick={addFaq} className={styles.addFaqBtn}>
                <PlusCircle size={16} />
                <span>Add FAQ</span>
              </button>
            </div>
          </Section>

          <div className={styles.footerActions}>
            <button type="button" onClick={onCancel} className={styles.secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={submitting || uploading} className={styles.submitBtn}>
              {submitting ? <Loader2 size={18} className={styles.spin} /> : <Save size={18} />}
              <span>{submitting ? 'Saving…' : isEdit ? 'Update Product' : 'Save Product'}</span>
            </button>
          </div>
        </div>

        {/* Live preview (desktop / large tablet) */}
        <aside className={styles.aside} aria-label="Live product preview">
          <div className={styles.previewCard}>
            <div className={styles.previewImgWrap}>
              {coverImage ? (
                <img src={coverImage} alt="" className={styles.previewImg} decoding="async" referrerPolicy="no-referrer" />
              ) : (
                <div className={styles.previewEmpty}>
                  <ImageIcon size={32} />
                  <span>Cover photo appears here</span>
                </div>
              )}
              {off > 0 && <span className={styles.previewOff}>{off}% OFF</span>}
            </div>
            <div className={styles.previewBody}>
              <h3 className={styles.previewName}>{form.name.trim() || 'Your crochet product'}</h3>
              {form.hook && <p className={styles.previewHook}>{form.hook}</p>}
              <div className={styles.previewPriceRow}>
                <span className={styles.previewPrice}>{formatINR(form.price)}</span>
                {off > 0 && <span className={styles.previewMrp}>{formatINR(form.mrp)}</span>}
              </div>
              {colors.length > 0 && (
                <ul className={styles.previewColors} aria-label="Available colours">
                  {colors.map((hex) => (
                    <li key={hex} title={hex}>
                      <Swatch hex={hex} size={22} />
                    </li>
                  ))}
                </ul>
              )}
              <ul className={styles.checklist}>
                {progress.checks.map((c) => (
                  <li key={c.label} className={c.done ? `${styles.checkItem} ${styles.checkDone}` : styles.checkItem}>
                    <Check size={14} />
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}