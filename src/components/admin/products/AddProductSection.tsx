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
  PlusCircle,
  RefreshCw,
  Ruler,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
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
 * NOTE: API field names (rootPrice, auraPrice, divinePrice, energyRitual*, zodiacSigns,
 * rulingPlanet, mulankNumber, beadType, spiritualSignificance) are kept so your backend and
 * storefront keep working. In the UI they are now crochet concepts:
 *   rootPrice/auraPrice/divinePrice -> Small / Medium / Large size
 *   energyRitualPrice/Desc          -> Gift wrap & personal note add-on
 *   zodiacSigns                     -> Colour options
 *   rulingPlanet                    -> Yarn type
 *   mulankNumber                    -> Making time
 *   beadType                        -> Stitch type
 *   spiritualSignificance           -> Story & gifting ideas
 */
interface FormState {
  name: string;
  sku: string;
  stockQuantity: string;
  categoryId: string;
  colorOptions: string;
  yarnType: string;
  makingTime: string;
  smallPrice: string;
  smallMrp: string;
  mediumPrice: string;
  mediumMrp: string;
  largePrice: string;
  largeMrp: string;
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
const UPLOAD_CONCURRENCY = 3;
const FALLBACK_IMAGE = '/images/ditvi-logo.png';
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

function initForm(p: any): FormState {
  const sc = p?.structuredContent || {};
  const spec = sc.specifications || {};
  const mrp = sc.tierOriginalPrices || {};
  return {
    name: p?.name || '',
    sku: p?.sku || generateSku(p?.name || ''),
    stockQuantity: p?.stockQuantity !== undefined ? String(p.stockQuantity) : '10',
    categoryId: p?.categoryId || '',
    colorOptions: p?.zodiacSigns || '',
    yarnType: p?.rulingPlanet || '',
    makingTime: p?.mulankNumber || '',
    smallPrice: p?.rootPrice ? String(p.rootPrice) : p?.price ? String(p.price) : '499',
    smallMrp: mrp.root ? String(mrp.root) : p?.compareAtPrice ? String(p.compareAtPrice) : '699',
    mediumPrice: p?.auraPrice ? String(p.auraPrice) : '799',
    mediumMrp: mrp.aura ? String(mrp.aura) : '1099',
    largePrice: p?.divinePrice ? String(p.divinePrice) : '1199',
    largeMrp: mrp.divine ? String(mrp.divine) : '1599',
    addOnPrice: p?.energyRitualPrice !== undefined ? String(p.energyRitualPrice) : '99',
    addOnDesc: p?.energyRitualDesc || DEFAULT_ADDON_DESC,
    summary: sc.productSummary || p?.description || '',
    hook: sc.emotionalHook || p?.shortDescription || '',
    bestFor: sc.bestFor || '',
    features: joinLines(sc.keyFeatures),
    benefits: joinLines(sc.benefits),
    care: joinLines(sc.careInstructions),
    howTo: joinLines(sc.howToUse),
    story: joinLines(sc.spiritualSignificance),
    badges: joinLines(sc.trustBadges, DEFAULT_BADGES),
    material: spec.material || p?.primaryCrystal || '',
    stitchType: spec.beadType || 'Single & Half Double Crochet',
    size: spec.size || 'Approx. 25 cm',
    weight: spec.weight || 'Light & Soft',
    origin: spec.origin || 'Handmade in India',
  };
}

const SAMPLE_FORM: Omit<FormState, 'sku'> = {
  name: 'Amigurumi Teddy Bear',
  stockQuantity: '10',
  categoryId: '',
  colorOptions: 'Cream, Caramel Brown, Dusty Pink, Sky Blue',
  yarnType: 'Soft Milk Cotton',
  makingTime: '3-5 days',
  smallPrice: '499',
  smallMrp: '699',
  mediumPrice: '799',
  mediumMrp: '1099',
  largePrice: '1199',
  largeMrp: '1599',
  addOnPrice: '99',
  addOnDesc: DEFAULT_ADDON_DESC,
  summary:
    'This Amigurumi Teddy Bear is lovingly crocheted by hand using ultra-soft milk cotton yarn. Every stitch is tight and even, so the bear holds its shape beautifully and stays safe for little hands. Stuffed with hypoallergenic fibre fill and finished with embroidered features, it makes a cuddly companion for kids and a charming decor piece for grown-ups.',
  hook: 'Handmade with love, stitch by stitch, to become your favourite cuddle buddy.',
  bestFor:
    'Baby showers, birthdays, newborn photoshoots, nursery decor and thoughtful gifts for someone special.',
  features:
    'Hand-crocheted with premium milk cotton yarn\nTight stitches that keep stuffing secure\nEmbroidered eyes and nose (no small parts)\nHypoallergenic polyfill stuffing\nAvailable in multiple colours and sizes\nOptional gift wrap with a handwritten note',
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
  size: 'Small 18 cm / Medium 25 cm / Large 35 cm',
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

interface SizeCardProps {
  title: string;
  hintText: string;
  priceName: keyof FormState;
  mrpName: keyof FormState;
  price: string;
  mrp: string;
  onChange: FieldChange;
}

const SizeCard = memo(function SizeCard({ title, hintText, priceName, mrpName, price, mrp, onChange }: SizeCardProps) {
  const off = discountPercent(price, mrp);
  return (
    <div className={styles.tierCard}>
      <div className={styles.tierHead}>
        <div>
          <strong className={styles.tierTitle}>{title}</strong>
          <span className={styles.hint}>{hintText}</span>
        </div>
        {off > 0 && <span className={styles.discountBadge}>{off}% OFF</span>}
      </div>
      <div className={styles.grid2Tight}>
        <TextField label="Selling Price (₹)" name={priceName} type="number" min={0} value={price} onChange={onChange} />
        <TextField label="Original MRP (₹)" name={mrpName} type="number" min={0} value={mrp} onChange={onChange} />
      </div>
    </div>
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
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(Boolean(initialProduct?.sku));
  const [categories, setCategories] = useState<Category[]>([]);
  const [faqList, setFaqList] = useState<FaqItem[]>(() => {
    const faqs = initialProduct?.structuredContent?.faqs;
    return Array.isArray(faqs) && faqs.length > 0 ? faqs : [{ ...EMPTY_FAQ }];
  });
  const [mediaList, setMediaList] = useState<MediaItem[]>(() => {
    const sc = initialProduct?.structuredContent;
    if (Array.isArray(sc?.media) && sc.media.length > 0) return sc.media;
    if (initialProduct?.primaryImage) {
      return [
        {
          id: 'existing-primary',
          url: initialProduct.primaryImage,
          type: 'image',
          name: initialProduct.name || 'Primary Image',
        },
      ];
    }
    return [];
  });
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

  // Load categories (abortable)
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch('/api/admin/categories', { signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        if (!data.categories) return;
        setCategories(data.categories);
        if (!initialProduct?.categoryId && data.categories.length > 0) {
          setForm((p) => (p.categoryId ? p : { ...p, categoryId: data.categories[0].id }));
        }
      } catch (e: any) {
        if (!controller.signal.aborted && e?.name !== 'AbortError') {
          console.error('Failed to load categories:', e);
        }
      }
    })();
    return () => controller.abort(new DOMException('AddProductSection category request cancelled', 'AbortError'));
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
      { label: 'Sizes priced', done: Number(form.smallPrice) > 0 && Number(form.mediumPrice) > 0 && Number(form.largePrice) > 0 },
      { label: 'Summary written', done: form.summary.trim().length > 30 },
      { label: 'Features listed', done: toLines(form.features).length > 0 },
    ];
    const percent = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
    return { checks, percent };
  }, [mediaList.length, form.name, form.sku, form.smallPrice, form.mediumPrice, form.largePrice, form.summary, form.features]);

  const smallOff = discountPercent(form.smallPrice, form.smallMrp);
  const sectionDone = {
    media: mediaList.length > 0,
    basic: Boolean(form.name.trim() && form.sku.trim()),
    pricing: Number(form.smallPrice) > 0,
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
      if (!Number(form.smallPrice)) {
        setOpen((p) => ({ ...p, pricing: true }));
        setError('Please enter a selling price for at least the Small size.');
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
            beadType: form.stitchType,
            size: form.size,
            weight: form.weight,
            origin: form.origin,
          },
          trustBadges: toLines(form.badges),
          spiritualSignificance: toLines(form.story),
          faqs: faqList
            .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
            .filter((f) => f.question && f.answer),
          tierOriginalPrices: {
            root: Number(form.smallMrp) || 0,
            aura: Number(form.mediumMrp) || 0,
            divine: Number(form.largeMrp) || 0,
          },
          tierDiscountPrices: {
            root: Number(form.smallPrice) || 0,
            aura: Number(form.mediumPrice) || 0,
            divine: Number(form.largePrice) || 0,
          },
          media: mediaList.map((m, idx) => ({
            id: m.id,
            url: m.url,
            type: m.type,
            name: m.name,
            fileId: m.fileId,
            position: idx + 1,
          })),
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
            price: Number(form.smallPrice) || 499,
            compareAtPrice: Number(form.smallMrp) || null,
            rootPrice: Number(form.smallPrice) || 499,
            auraPrice: Number(form.mediumPrice) || 799,
            divinePrice: Number(form.largePrice) || 1199,
            energyRitualPrice: Number(form.addOnPrice) || 0,
            energyRitualDesc: form.addOnDesc,
            zodiacSigns: form.colorOptions,
            rulingPlanet: form.yarnType,
            mulankNumber: form.makingTime,
            primaryCrystal: form.material,
            stockQuantity: Number(form.stockQuantity) || 0,
            primaryImage: firstImage,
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
    [form, faqList, mediaList, isEdit, initialProduct?.id, onSuccess]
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
                Saved to Drive folder “{folderFor(form.name)}” · images auto-compressed to WebP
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
          <Section id="basic" title="Basic Info & Yarn Details" icon={PackageOpen} open={open.basic} onToggle={toggleSection} done={sectionDone.basic}>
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

              <TextField label="Colour Options" name="colorOptions" value={form.colorOptions} onChange={onField} placeholder="e.g. Cream, Pink, Sky Blue" />
              <TextField label="Yarn Type" name="yarnType" value={form.yarnType} onChange={onField} placeholder="e.g. Soft Milk Cotton" />
              <TextField label="Making Time" name="makingTime" value={form.makingTime} onChange={onField} placeholder="e.g. 3-5 days" />
            </div>
          </Section>

          {/* 3. Pricing */}
          <Section id="pricing" title="Size Pricing & Gift Add-on" icon={IndianRupee} open={open.pricing} onToggle={toggleSection} done={sectionDone.pricing}>
            <p className={styles.sectionNote}>Set the selling price and the original MRP for each size. The discount badge is calculated for you.</p>

            <div className={styles.tierGrid}>
              <SizeCard title="Small" hintText="Mini / keychain size" priceName="smallPrice" mrpName="smallMrp" price={form.smallPrice} mrp={form.smallMrp} onChange={onField} />
              <SizeCard title="Medium" hintText="Most popular size" priceName="mediumPrice" mrpName="mediumMrp" price={form.mediumPrice} mrp={form.mediumMrp} onChange={onField} />
              <SizeCard title="Large" hintText="Statement / decor size" priceName="largePrice" mrpName="largeMrp" price={form.largePrice} mrp={form.largeMrp} onChange={onField} />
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
              <AreaField label="Story & Gifting Ideas" name="story" rows={3} value={form.story} onChange={onField} />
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
              {smallOff > 0 && <span className={styles.previewOff}>{smallOff}% OFF</span>}
            </div>
            <div className={styles.previewBody}>
              <h3 className={styles.previewName}>{form.name.trim() || 'Your crochet product'}</h3>
              {form.hook && <p className={styles.previewHook}>{form.hook}</p>}
              <div className={styles.previewPriceRow}>
                <span className={styles.previewPrice}>{formatINR(form.smallPrice)}</span>
                {smallOff > 0 && <span className={styles.previewMrp}>{formatINR(form.smallMrp)}</span>}
                <span className={styles.previewFrom}>onwards</span>
              </div>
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