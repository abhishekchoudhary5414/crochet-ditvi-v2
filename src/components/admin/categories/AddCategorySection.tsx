'use client';

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ImageIcon,
  Link2,
  Loader2,
  RefreshCw,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import styles from './AddCategorySection.module.css';

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

interface AddCategorySectionProps {
  initialCategory?: any;
  onCancel: () => void;
  onSuccess: (category: any, isEdit: boolean) => void;
}

const MAX_DIM = 1200;
const DESCRIPTION_LIMIT = 300;
const QUICK_PICKS = [
  'Amigurumi',
  'Baby Blankets',
  'Wearables',
  'Home Decor',
  'Bags & Pouches',
  'Keychains',
  'Flowers & Bouquets',
];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const deleteDriveFile = (fileId: string) => {
  fetch('/api/admin/drive/upload', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileId }),
  }).catch(() => { });
};

/** Compresses an image client-side (max 1200px, WebP 82%) before upload. */
async function compressCategoryImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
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
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          canvas.width = 0; // release canvas memory
          canvas.height = 0;
          if (!blob) return resolve(file);
          const baseName = file.name.replace(/\.[^/.]+$/, '');
          const compressed = new File([blob], `${baseName}.webp`, { type: 'image/webp' });
          resolve(compressed.size < file.size ? compressed : file);
        },
        'image/webp',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/* ------------------------------------------------------------------ */
/* Memoised preview card                                               */
/* ------------------------------------------------------------------ */

interface PreviewProps {
  src: string;
  name: string;
  description: string;
  driveFileId: string;
}

const PreviewCard = memo(function PreviewCard({ src, name, description, driveFileId }: PreviewProps) {
  const slug = slugify(name);
  return (
    <div className={styles.previewCard}>
      <div className={styles.previewImgWrap}>
        {src ? (
          <img
            src={src}
            alt="Collection preview"
            className={styles.previewImg}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const target = e.currentTarget;
              if (driveFileId && !target.src.includes('drive.google.com/thumbnail')) {
                target.src = `https://drive.google.com/thumbnail?id=${driveFileId}&sz=w800`;
              }
            }}
          />
        ) : (
          <div className={styles.previewEmpty}>
            <ImageIcon size={32} />
            <span>Your banner appears here</span>
          </div>
        )}
      </div>
      <div className={styles.previewBody}>
        <span className={styles.previewLabel}>Live preview</span>
        <h3 className={styles.previewName}>{name.trim() || 'Your collection name'}</h3>
        {slug && <span className={styles.slugTag}>/{slug}</span>}
        <p className={styles.previewDesc}>{description.trim() || 'A short, cosy description will show here for your customers.'}</p>
      </div>
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function AddCategorySection({ initialCategory, onCancel, onSuccess }: AddCategorySectionProps) {
  const isEdit = Boolean(initialCategory?.id);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef('');

  const [name, setName] = useState<string>(initialCategory?.name || '');
  const [description, setDescription] = useState<string>(initialCategory?.description || '');
  const [imageUrl, setImageUrl] = useState<string>(initialCategory?.imageUrl || '');
  const [localPreview, setLocalPreview] = useState('');
  const [driveFileId, setDriveFileId] = useState<string>(initialCategory?.driveFileId || '');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Free the blob URL on unmount
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    []
  );

  const setPreview = useCallback((url: string) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setLocalPreview(url);
  }, []);

  const uploadFile = useCallback(
    async (file: File | undefined) => {
      if (!file || !file.type.startsWith('image/')) return;
      setUploading(true);
      setError(null);
      try {
        const compressed = await compressCategoryImage(file);
        setPreview(URL.createObjectURL(compressed));

        const formData = new FormData();
        formData.append('file', compressed);
        formData.append('category', 'Categories');

        const res = await fetch('/api/admin/drive/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');

        // An unsaved previous upload is removed from Drive straight away
        if (driveFileId && !isEdit) deleteDriveFile(driveFileId);

        setImageUrl(data.url || data.thumbnail || '');
        setDriveFileId(data.fileId || '');
      } catch (err: any) {
        setError(err.message || 'Image upload failed');
      } finally {
        setUploading(false);
        if (fileRef.current) fileRef.current.value = '';
      }
    },
    [driveFileId, isEdit, setPreview]
  );

  const onFilePicked = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => uploadFile(e.target.files?.[0]),
    [uploadFile]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      uploadFile(e.dataTransfer.files?.[0]);
    },
    [uploadFile]
  );

  const handleDeleteImage = useCallback(() => {
    if (driveFileId && !isEdit) deleteDriveFile(driveFileId);
    setImageUrl('');
    setPreview('');
    setDriveFileId('');
  }, [driveFileId, isEdit, setPreview]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!name.trim()) {
        setError('Collection name is required.');
        return;
      }
      if (description.length > DESCRIPTION_LIMIT) {
        setError(`Collection description must be ${DESCRIPTION_LIMIT} characters or fewer.`);
        return;
      }

      setSaving(true);
      try {
        const endpoint = isEdit ? `/api/admin/categories/${initialCategory.id}` : '/api/admin/categories';
        const res = await fetch(endpoint, {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim(),
            imageUrl: imageUrl || null,
            driveFileId: driveFileId || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save collection');
        onSuccess(data.category, isEdit);
      } catch (err: any) {
        setError(err.message || 'Could not save collection.');
      } finally {
        setSaving(false);
      }
    },
    [name, description, imageUrl, driveFileId, isEdit, initialCategory?.id, onSuccess]
  );

  const displayImage = localPreview || imageUrl;
  const descLength = description.length;
  const overLimit = descLength > DESCRIPTION_LIMIT;

  const chips = useMemo(
    () =>
      QUICK_PICKS.map((label) => (
        <button
          key={label}
          type="button"
          onClick={() => setName(label)}
          className={name.trim() === label ? `${styles.chip} ${styles.chipActive}` : styles.chip}
        >
          {label}
        </button>
      )),
    [name]
  );

  return (
    <div className={styles.wrapper}>
      {/* Hero */}
      <header className={styles.topBar}>
        <div className={styles.titleGroup}>
          <button type="button" onClick={onCancel} className={styles.backBtn}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          <div>
            <p className={styles.eyebrow}>
              <Scissors size={13} />
              Ditvi Crochet · Handmade catalogue
            </p>
            <h2 className={styles.title}>{isEdit ? `Edit: ${initialCategory.name}` : 'Add New Crochet Collection'}</h2>
          </div>
        </div>
      </header>

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.layout} noValidate>
        <div className={styles.form}>
          {/* Banner image */}
          <section className={styles.card}>
            <h3 className={styles.cardTitle}>
              <span className={styles.cardIcon}>
                <ImageIcon size={18} />
              </span>
              Collection Banner
            </h3>

            <input ref={fileRef} type="file" accept="image/*" onChange={onFilePicked} className={styles.hiddenInput} />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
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
                {uploading ? 'Compressing & uploading…' : displayImage ? 'Tap to replace banner' : 'Tap to upload or drag & drop'}
              </span>
              <span className={styles.dropzoneSub}>Images are auto-compressed to WebP for a fast storefront</span>
            </button>

            <div className={styles.urlRow}>
              <div className={styles.urlInputWrap}>
                <Link2 size={16} className={styles.urlIcon} />
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste an image URL"
                  className={`${styles.input} ${styles.urlInput}`}
                  aria-label="Image URL"
                />
              </div>
              {displayImage && (
                <button type="button" onClick={handleDeleteImage} className={styles.deleteBtn}>
                  <Trash2 size={16} />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </section>

          {/* Details */}
          <section className={styles.card}>
            <h3 className={styles.cardTitle}>
              <span className={styles.cardIcon}>
                <Sparkles size={18} />
              </span>
              Collection Details
            </h3>

            <div className={styles.stack}>
              <div className={styles.inputGroup}>
                <label htmlFor="cat-name" className={styles.label}>
                  Collection Name *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Amigurumi, Baby Blankets, Wearables"
                  className={styles.input}
                />
                <div className={styles.chipRow} aria-label="Quick picks">
                  {chips}
                </div>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="cat-desc" className={styles.label}>
                  Collection Description
                </label>
                <textarea
                  id="cat-desc"
                  rows={4}
                  maxLength={DESCRIPTION_LIMIT}
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, DESCRIPTION_LIMIT))}
                  placeholder="Tell customers what makes this crochet collection special — yarns, styles, gifting ideas…"
                  className={styles.textarea}
                />
                <span className={overLimit ? `${styles.counter} ${styles.counterOver}` : styles.counter}>
                  {descLength}/{DESCRIPTION_LIMIT} characters
                </span>
              </div>
            </div>
          </section>

          <div className={styles.footerActions}>
            <button type="button" onClick={onCancel} className={styles.secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={saving || uploading || overLimit} className={styles.submitBtn}>
              {saving ? <Loader2 size={18} className={styles.spin} /> : isEdit ? <RefreshCw size={18} /> : <Save size={18} />}
              <span>{saving ? 'Saving…' : isEdit ? 'Update Collection' : 'Save Collection'}</span>
            </button>
          </div>
        </div>

        <aside className={styles.aside} aria-label="Live collection preview">
          <PreviewCard src={displayImage} name={name} description={description} driveFileId={driveFileId} />
        </aside>
      </form>
    </div>
  );
}