'use client';

import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  Type,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react';
import styles from './InstagramPost.module.css';

/* ---------- types & constants ---------- */

type MediaType = 'post' | 'reel';
type ActivityType = 'security' | 'system';

export interface InstagramPostItem {
  id: string;
  title: string;
  url: string;
  shortcode: string;
  mediaType: MediaType;
  /** Optional cover photo (https). Instagram does not give us a stable image link, so you provide one. */
  imageUrl: string | null;
  position: number;
  isPublished: boolean;
}

interface InstagramPostProps {
  /** 'public' shows the visitor page section, 'admin' shows the dashboard manager. */
  mode?: 'public' | 'admin';
  /** Pass server-fetched posts to skip the first request (public mode). */
  initialPosts?: InstagramPostItem[];
  /** How many tiles to show before "Show more" (public mode). */
  limit?: number;
  onActivity?: (title: string, description: string, type: ActivityType) => void;
}

const INSTAGRAM_HANDLE = 'ditvicrochet';
const PROFILE_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;
const TITLE_MAX = 150;
const PUBLIC_ENDPOINT = '/api/instagram-posts';
const ADMIN_ENDPOINT = '/api/admin/instagram-posts';

/* ---------- helpers ---------- */

const URL_PATTERN = /instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]{5,})/i;

function parseInstagramUrl(input: string): { shortcode: string; mediaType: MediaType } | null {
  const m = input.trim().match(URL_PATTERN);
  if (!m) return null;
  return { shortcode: m[2], mediaType: m[1].toLowerCase() === 'p' ? 'post' : 'reel' };
}

const isHttps = (v: string) => /^https:\/\/\S+$/i.test(v.trim());
const pathFor = (type: MediaType) => (type === 'reel' ? 'reel' : 'p');
const postUrl = (p: Pick<InstagramPostItem, 'mediaType' | 'shortcode'>) => `https://www.instagram.com/${pathFor(p.mediaType)}/${p.shortcode}/`;
const embedUrl = (p: Pick<InstagramPostItem, 'mediaType' | 'shortcode'>) => `${postUrl(p)}embed`;
const typeIcon = (t: MediaType): LucideIcon => (t === 'reel' ? Film : ImageIcon);
const typeLabel = (t: MediaType) => (t === 'reel' ? 'Reel' : 'Post');

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Something went wrong. Please try again.');
  return data as T;
}

/* ---------- shared pieces ---------- */

const Notice = memo(function Notice({ tone, children }: { tone: 'success' | 'error'; children: React.ReactNode }) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={tone === 'success' ? styles.noticeSuccess : styles.noticeError} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
});

interface IconBtnProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}

const IconBtn = memo(function IconBtn({ icon: Icon, label, onClick, disabled, danger }: IconBtnProps) {
  return (
    <button type="button" className={`${styles.iconBtn} ${danger ? styles.iconBtnDanger : ''}`} onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <Icon size={18} aria-hidden="true" />
    </button>
  );
});

/** Cover photo, or a yarn-colored placeholder when there is no photo (or it fails to load). */
const Cover = memo(function Cover({ imageUrl, mediaType, className }: { imageUrl: string | null; mediaType: MediaType; className?: string }) {
  const [broken, setBroken] = useState(false);
  const Icon = typeIcon(mediaType);
  if (imageUrl && !broken) {
    return <img className={className} src={imageUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  }
  return (
    <span className={styles.placeholder}>
      <Icon size={32} aria-hidden="true" />
    </span>
  );
});

/* =====================================================================
   PUBLIC VIEW
   ===================================================================== */

const Tile = memo(function Tile({ post, index, featured, onOpen }: { post: InstagramPostItem; index: number; featured: boolean; onOpen: (i: number) => void }) {
  const TypeIcon = typeIcon(post.mediaType);
  return (
    <button type="button" className={`${styles.tile} ${featured ? styles.tileFeatured : ''}`} onClick={() => onOpen(index)} aria-label={`Open ${typeLabel(post.mediaType).toLowerCase()}: ${post.title}`}>
      <Cover imageUrl={post.imageUrl} mediaType={post.mediaType} className={styles.tileImg} />
      <span className={styles.typeBadge}>
        <TypeIcon size={16} aria-hidden="true" />
      </span>
      <span className={styles.tileOverlay}>
        <span className={styles.tileTitle}>{post.title}</span>
      </span>
    </button>
  );
});

interface PostModalProps {
  post: InstagramPostItem;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

/** Native <dialog>: Esc, focus trap and backdrop come for free. The Instagram iframe exists only while it is open. */
const PostModal = memo(function PostModal({ post, hasPrev, hasNext, onPrev, onNext, onClose }: PostModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [loaded, setLoaded] = useState(false);
  const TypeIcon = typeIcon(post.mediaType);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  useEffect(() => setLoaded(false), [post.id]);

  const close = useCallback(() => ref.current?.close(), []);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    },
    [hasPrev, hasNext, onPrev, onNext]
  );

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onClose={onClose}
      onKeyDown={handleKey}
      onClick={(e) => e.target === e.currentTarget && close()}
      aria-label={post.title}
    >
      <div className={styles.dialogInner}>
        <header className={styles.dialogHead}>
          <div className={styles.dialogHeadText}>
            <span className={styles.dialogType}>
              <TypeIcon size={14} aria-hidden="true" />
              {typeLabel(post.mediaType)}
            </span>
            <h3 className={styles.dialogTitle}>{post.title}</h3>
          </div>
          <IconBtn icon={X} label="Close" onClick={close} />
        </header>

        <div className={styles.embedWrap}>
          {!loaded && <Loader2 size={28} className={`${styles.spin} ${styles.embedSpinner}`} aria-hidden="true" />}
          <iframe
            key={post.id}
            className={styles.embed}
            src={embedUrl(post)}
            title={post.title}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            onLoad={() => setLoaded(true)}
          />
        </div>

        <footer className={styles.dialogFoot}>
          <button type="button" className={styles.btnGhost} onClick={onPrev} disabled={!hasPrev} aria-label="Previous">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <a className={styles.btnPrimary} href={postUrl(post)} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            View on Instagram
          </a>
          <button type="button" className={styles.btnGhost} onClick={onNext} disabled={!hasNext} aria-label="Next">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </footer>
      </div>
    </dialog>
  );
});

const SkeletonGrid = memo(function SkeletonGrid() {
  return (
    <div className={styles.grid} aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className={styles.skeleton} />
      ))}
    </div>
  );
});

function PublicView({ initialPosts, limit = 8 }: { initialPosts?: InstagramPostItem[]; limit?: number }) {
  const [posts, setPosts] = useState<InstagramPostItem[]>(initialPosts ?? []);
  const [loading, setLoading] = useState(!initialPosts);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(limit);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (initialPosts) return;
    const ctl = new AbortController();
    api<{ posts: InstagramPostItem[] }>(PUBLIC_ENDPOINT, { signal: ctl.signal })
      .then((d) => setPosts(d.posts ?? []))
      .catch((e: Error) => {
        if (e.name !== 'AbortError') setFailed(true);
      })
      .finally(() => {
        if (!ctl.signal.aborted) setLoading(false);
      });
    return () => ctl.abort(new DOMException('Instagram view unmounted', 'AbortError'));
  }, [initialPosts]);

  const shown = useMemo(() => posts.slice(0, visible), [posts, visible]);
  const hiddenCount = Math.max(0, posts.length - visible);

  const open = useCallback((i: number) => setActive(i), []);
  const close = useCallback(() => setActive(null), []);
  const prev = useCallback(() => setActive((i) => (i !== null && i > 0 ? i - 1 : i)), []);
  const next = useCallback(() => setActive((i) => (i !== null && i < posts.length - 1 ? i + 1 : i)), [posts.length]);
  const showMore = useCallback(() => setVisible((v) => v + limit), [limit]);

  const activePost = active !== null ? posts[active] : null;

  return (
    <section className={styles.container} aria-labelledby="ig-heading">
      <header className={styles.banner}>
        <div className={styles.bannerText}>
          <span className={styles.tagline}>
            <Camera size={16} aria-hidden="true" />
            @{INSTAGRAM_HANDLE} on Instagram
          </span>
          <h2 id="ig-heading" className={styles.title}>
            Fresh off the hook
          </h2>
          <p className={styles.subtitle}>New handmade pieces, work-in-progress peeks and happy customer moments from the Ditvi Crochet studio.</p>
        </div>
        <div className={styles.bannerActions}>
          <a className={styles.btnPrimary} href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
            <UserPlus size={18} aria-hidden="true" />
            Follow us
          </a>
          <a className={styles.btnGhost} href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            View profile
          </a>
        </div>
      </header>

      {loading && <SkeletonGrid />}

      {failed && <Notice tone="error">We couldn&apos;t load the posts right now. You can see everything on our Instagram profile.</Notice>}

      {!loading && !failed && posts.length === 0 && (
        <div className={styles.empty}>
          <Camera size={32} aria-hidden="true" />
          <p>New crochet posts are on the way. Follow us so you never miss one.</p>
        </div>
      )}

      {shown.length > 0 && (
        <div className={styles.grid}>
          {shown.map((p, i) => (
            <Tile key={p.id} post={p} index={i} featured={i === 0} onOpen={open} />
          ))}
        </div>
      )}

      {hiddenCount > 0 && (
        <div className={styles.moreWrap}>
          <button type="button" className={styles.btnGhost} onClick={showMore}>
            <Plus size={16} aria-hidden="true" />
            Show {Math.min(hiddenCount, limit)} more
          </button>
        </div>
      )}

      {activePost && (
        <PostModal
          key={activePost.id}
          post={activePost}
          hasPrev={active! > 0}
          hasNext={active! < posts.length - 1}
          onPrev={prev}
          onNext={next}
          onClose={close}
        />
      )}
    </section>
  );
}

/* =====================================================================
   ADMIN VIEW
   ===================================================================== */

interface PostFormProps {
  initialTitle?: string;
  initialUrl?: string;
  initialImage?: string;
  ownShortcode?: string;
  takenCodes: Set<string>;
  submitLabel: string;
  busyLabel: string;
  submitIcon: LucideIcon;
  busy: boolean;
  resetOnSuccess?: boolean;
  onSubmit: (title: string, url: string, imageUrl: string) => Promise<boolean>;
  onCancel?: () => void;
}

const PostForm = memo(function PostForm({
  initialTitle = '',
  initialUrl = '',
  initialImage = '',
  ownShortcode,
  takenCodes,
  submitLabel,
  busyLabel,
  submitIcon: SubmitIcon,
  busy,
  resetOnSuccess,
  onSubmit,
  onCancel,
}: PostFormProps) {
  const uid = useId();
  const [title, setTitle] = useState(initialTitle);
  const [url, setUrl] = useState(initialUrl);
  const [image, setImage] = useState(initialImage);

  const parsed = useMemo(() => parseInstagramUrl(url), [url]);
  const urlError =
    url.trim() && !parsed
      ? 'Paste a full Instagram link, for example https://www.instagram.com/p/... or /reel/...'
      : parsed && parsed.shortcode !== ownShortcode && takenCodes.has(parsed.shortcode)
      ? 'This post is already on your page.'
      : null;
  const imageError = image.trim() && !isHttps(image) ? 'The cover image link must start with https://' : null;
  const canSubmit = !!title.trim() && !!parsed && !urlError && !imageError && !busy;
  const previewImage = image.trim() && !imageError ? image.trim() : null;

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!canSubmit) return;
      const ok = await onSubmit(title.trim(), url.trim(), image.trim());
      if (ok && resetOnSuccess) {
        setTitle('');
        setUrl('');
        setImage('');
      }
    },
    [canSubmit, onSubmit, title, url, image, resetOnSuccess]
  );

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.formFields}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${uid}-url`}>
            Instagram link
          </label>
          <div className={styles.inputWrap}>
            <Link2 className={styles.inputIcon} size={18} aria-hidden="true" />
            <input id={`${uid}-url`} type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} className={styles.input} placeholder="https://www.instagram.com/p/..." aria-invalid={!!urlError} required />
          </div>
          {urlError && <p className={styles.fieldError}>{urlError}</p>}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${uid}-title`}>
            Caption
          </label>
          <div className={styles.inputWrap}>
            <Type className={styles.inputIcon} size={18} aria-hidden="true" />
            <input id={`${uid}-title`} type="text" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} className={styles.input} placeholder="Pastel granny square cardigan, finished!" required />
          </div>
          <p className={styles.counter}>
            {title.length}/{TITLE_MAX}
          </p>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${uid}-image`}>
            Cover photo link (optional)
          </label>
          <div className={styles.inputWrap}>
            <ImagePlus className={styles.inputIcon} size={18} aria-hidden="true" />
            <input id={`${uid}-image`} type="url" inputMode="url" value={image} onChange={(e) => setImage(e.target.value)} className={styles.input} placeholder="https://crochet.ditvi.org/images/cardigan.jpg" aria-invalid={!!imageError} />
          </div>
          {imageError ? <p className={styles.fieldError}>{imageError}</p> : <p className={styles.hint}>Use a photo saved on your own site or storage. Links copied from Instagram stop working after a while.</p>}
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={styles.btnPrimary} disabled={!canSubmit}>
            {busy ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <SubmitIcon size={18} aria-hidden="true" />}
            {busy ? busyLabel : submitLabel}
          </button>
          {onCancel && (
            <button type="button" className={styles.btnGhost} onClick={onCancel} disabled={busy}>
              <X size={16} aria-hidden="true" />
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className={styles.previewBox} aria-live="polite">
        {parsed ? (
          <>
            <Cover key={previewImage ?? 'none'} imageUrl={previewImage} mediaType={parsed.mediaType} className={styles.previewImg} />
            <span className={styles.previewTag}>{typeLabel(parsed.mediaType)}</span>
          </>
        ) : (
          <div className={styles.previewEmpty}>
            <Camera size={28} aria-hidden="true" />
            <span>Your tile preview appears here</span>
          </div>
        )}
      </div>
    </form>
  );
});

interface AdminRowProps {
  post: InstagramPostItem;
  index: number;
  total: number;
  isFeatured: boolean;
  editing: boolean;
  confirming: boolean;
  busy: boolean;
  locked: boolean;
  dragging: boolean;
  dragOver: boolean;
  takenCodes: Set<string>;
  onMove: (id: string, delta: -1 | 1) => void;
  onEdit: (id: string | null) => void;
  onAskDelete: (id: string | null) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  onSave: (id: string, title: string, url: string, imageUrl: string) => Promise<boolean>;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnter: (id: string) => void;
  onDrop: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
}

const preventDefault = (e: React.DragEvent) => e.preventDefault();

const AdminRow = memo(function AdminRow(p: AdminRowProps) {
  const { post, index, total, isFeatured, editing, confirming, busy, locked, onEdit, onAskDelete, onSave } = p;
  const TypeIcon = typeIcon(post.mediaType);

  const save = useCallback((t: string, u: string, i: string) => onSave(post.id, t, u, i), [onSave, post.id]);
  const cancelEdit = useCallback(() => onEdit(null), [onEdit]);

  const rowClass = [styles.row, p.dragging ? styles.rowDragging : '', p.dragOver ? styles.rowOver : '', !post.isPublished ? styles.rowHidden : ''].join(' ');

  return (
    <li
      className={rowClass}
      draggable={!editing && !locked}
      onDragStart={(e) => p.onDragStart(e, post.id)}
      onDragEnter={() => p.onDragEnter(post.id)}
      onDragOver={preventDefault}
      onDrop={(e) => p.onDrop(e, post.id)}
      onDragEnd={p.onDragEnd}
    >
      {editing ? (
        <PostForm
          initialTitle={post.title}
          initialUrl={post.url}
          initialImage={post.imageUrl ?? ''}
          ownShortcode={post.shortcode}
          takenCodes={p.takenCodes}
          submitLabel="Save changes"
          busyLabel="Saving..."
          submitIcon={Save}
          busy={busy}
          onSubmit={save}
          onCancel={cancelEdit}
        />
      ) : (
        <>
          <div className={styles.rowMain}>
            <span className={styles.grip} aria-hidden="true">
              <GripVertical size={20} />
            </span>
            <span className={styles.rank}>{index + 1}</span>
            <div className={styles.rowThumb}>
              <Cover imageUrl={post.imageUrl} mediaType={post.mediaType} className={styles.rowThumbImg} />
            </div>
            <div className={styles.rowInfo}>
              <h4 className={styles.rowTitle}>{post.title}</h4>
              <a className={styles.textLink} href={postUrl(post)} target="_blank" rel="noopener noreferrer">
                {pathFor(post.mediaType)}/{post.shortcode}
                <ExternalLink size={13} aria-hidden="true" />
              </a>
              <div className={styles.badges}>
                <span className={styles.badgeType}>
                  <TypeIcon size={12} aria-hidden="true" />
                  {typeLabel(post.mediaType)}
                </span>
                {isFeatured && (
                  <span className={styles.badgeFeatured}>
                    <Star size={12} aria-hidden="true" />
                    Large tile on your page
                  </span>
                )}
                {!post.isPublished && (
                  <span className={styles.badgeHidden}>
                    <EyeOff size={12} aria-hidden="true" />
                    Hidden
                  </span>
                )}
              </div>
            </div>
          </div>

          {confirming ? (
            <div className={styles.confirm} role="alertdialog" aria-label="Confirm delete">
              <span className={styles.confirmText}>Delete this post?</span>
              <button type="button" className={styles.btnDanger} onClick={() => p.onDelete(post.id)} disabled={busy}>
                {busy ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
                Delete
              </button>
              <button type="button" className={styles.btnGhost} onClick={() => onAskDelete(null)} disabled={busy}>
                Keep
              </button>
            </div>
          ) : (
            <div className={styles.actions}>
              <IconBtn icon={ArrowUp} label="Move up" onClick={() => p.onMove(post.id, -1)} disabled={locked || index === 0} />
              <IconBtn icon={ArrowDown} label="Move down" onClick={() => p.onMove(post.id, 1)} disabled={locked || index === total - 1} />
              <IconBtn icon={post.isPublished ? Eye : EyeOff} label={post.isPublished ? 'Hide from your page' : 'Show on your page'} onClick={() => p.onToggle(post.id)} disabled={busy} />
              <IconBtn icon={Pencil} label="Edit" onClick={() => onEdit(post.id)} disabled={busy} />
              <IconBtn icon={Trash2} label="Delete" onClick={() => onAskDelete(post.id)} disabled={busy} danger />
            </div>
          )}
        </>
      )}
    </li>
  );
});

function AdminView({ onActivity }: { onActivity?: InstagramPostProps['onActivity'] }) {
  const [posts, setPosts] = useState<InstagramPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const postsRef = useRef(posts);
  postsRef.current = posts;
  const dragRef = useRef<string | null>(null);

  const takenCodes = useMemo(() => new Set(posts.map((p) => p.shortcode)), [posts]);
  const featuredId = useMemo(() => posts.find((p) => p.isPublished)?.id, [posts]);
  const liveCount = useMemo(() => posts.filter((p) => p.isPublished).length, [posts]);

  const fail = useCallback((e: unknown) => setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Something went wrong. Please try again.' }), []);
  const ok = useCallback((text: string) => setNotice({ tone: 'success', text }), []);

  useEffect(() => {
    const ctl = new AbortController();
    api<{ posts: InstagramPostItem[] }>(ADMIN_ENDPOINT, { signal: ctl.signal })
      .then((d) => setPosts(d.posts ?? []))
      .catch((e: Error) => {
        if (e.name !== 'AbortError') fail(e);
      })
      .finally(() => {
        if (!ctl.signal.aborted) setLoading(false);
      });
    return () => ctl.abort(new DOMException('Instagram admin view unmounted', 'AbortError'));
  }, [fail]);

  const handleAdd = useCallback(
    async (title: string, url: string, imageUrl: string) => {
      setAdding(true);
      setNotice(null);
      try {
        const { post } = await api<{ post: InstagramPostItem }>(ADMIN_ENDPOINT, { method: 'POST', body: JSON.stringify({ title, url, imageUrl: imageUrl || null }) });
        setPosts((prev) => [...prev, post]);
        ok('Post added to your page.');
        onActivity?.('Instagram post added', `Added "${title}".`, 'system');
        return true;
      } catch (e) {
        fail(e);
        return false;
      } finally {
        setAdding(false);
      }
    },
    [fail, ok, onActivity]
  );

  const handleSave = useCallback(
    async (id: string, title: string, url: string, imageUrl: string) => {
      setBusyId(id);
      setNotice(null);
      try {
        const { post } = await api<{ post: InstagramPostItem }>(`${ADMIN_ENDPOINT}/${id}`, { method: 'PUT', body: JSON.stringify({ title, url, imageUrl: imageUrl || null }) });
        setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
        setEditingId(null);
        ok('Post updated.');
        onActivity?.('Instagram post updated', `Updated "${title}".`, 'system');
        return true;
      } catch (e) {
        fail(e);
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [fail, ok, onActivity]
  );

  const handleToggle = useCallback(
    async (id: string) => {
      const current = postsRef.current.find((p) => p.id === id);
      if (!current) return;
      setBusyId(id);
      setNotice(null);
      try {
        const { post } = await api<{ post: InstagramPostItem }>(`${ADMIN_ENDPOINT}/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ title: current.title, url: current.url, imageUrl: current.imageUrl, isPublished: !current.isPublished }),
        });
        setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
        ok(post.isPublished ? 'Post is now visible on your page.' : 'Post is now hidden from your page.');
      } catch (e) {
        fail(e);
      } finally {
        setBusyId(null);
      }
    },
    [fail, ok]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const current = postsRef.current.find((p) => p.id === id);
      setBusyId(id);
      setNotice(null);
      try {
        await api(`${ADMIN_ENDPOINT}/${id}`, { method: 'DELETE' });
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setConfirmId(null);
        ok('Post deleted.');
        onActivity?.('Instagram post deleted', `Deleted "${current?.title ?? 'a post'}".`, 'system');
      } catch (e) {
        fail(e);
      } finally {
        setBusyId(null);
      }
    },
    [fail, ok, onActivity]
  );

  /** Optimistic reorder: the list updates at once and rolls back if the server refuses. */
  const commitOrder = useCallback(
    async (next: InstagramPostItem[]) => {
      const prev = postsRef.current;
      setPosts(next.map((p, i) => ({ ...p, position: i + 1 })));
      setReordering(true);
      setNotice(null);
      try {
        await api(`${ADMIN_ENDPOINT}/reorder`, { method: 'PATCH', body: JSON.stringify({ ids: next.map((p) => p.id) }) });
        onActivity?.('Instagram posts reordered', 'Changed the order of your posts.', 'system');
      } catch (e) {
        setPosts(prev);
        fail(e);
      } finally {
        setReordering(false);
      }
    },
    [fail, onActivity]
  );

  const handleMove = useCallback(
    (id: string, delta: -1 | 1) => {
      const list = [...postsRef.current];
      const from = list.findIndex((p) => p.id === id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return;
      [list[from], list[to]] = [list[to], list[from]];
      commitOrder(list);
    },
    [commitOrder]
  );

  const handleDragStart = useCallback((e: React.DragEvent, id: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    dragRef.current = id;
    setDragId(id);
  }, []);

  const handleDragEnter = useCallback((id: string) => {
    if (dragRef.current && dragRef.current !== id) setOverId(id);
  }, []);

  const handleDragEnd = useCallback(() => {
    dragRef.current = null;
    setDragId(null);
    setOverId(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetId: string) => {
      e.preventDefault();
      const fromId = dragRef.current;
      handleDragEnd();
      if (!fromId || fromId === targetId) return;
      const list = [...postsRef.current];
      const from = list.findIndex((p) => p.id === fromId);
      const to = list.findIndex((p) => p.id === targetId);
      if (from < 0 || to < 0) return;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      commitOrder(list);
    },
    [commitOrder, handleDragEnd]
  );

  return (
    <section className={styles.container} aria-labelledby="ig-admin-heading">
      <header className={styles.banner}>
        <div className={styles.bannerText}>
          <span className={styles.tagline}>
            <Camera size={16} aria-hidden="true" />
            Ditvi Crochet Instagram
          </span>
          <h2 id="ig-admin-heading" className={styles.title}>
            Instagram posts
          </h2>
          <p className={styles.subtitle}>
            Add posts and reels from @{INSTAGRAM_HANDLE}. The first visible one becomes the large tile on your page. Drag a row or use the arrows to change the order.
          </p>
        </div>
        <div className={styles.bannerActions}>
          <span className={styles.countPill}>
            {liveCount} live of {posts.length}
          </span>
          <a className={styles.btnGhost} href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            Open profile
          </a>
        </div>
      </header>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className={styles.panel}>
        <h3 className={styles.panelTitle}>Add a post or reel</h3>
        <PostForm takenCodes={takenCodes} submitLabel="Add post" busyLabel="Adding..." submitIcon={Plus} busy={adding} resetOnSuccess onSubmit={handleAdd} />
      </div>

      <div className={styles.panel}>
        <h3 className={styles.panelTitle}>Your posts</h3>
        {loading ? (
          <p className={styles.emptySmall}>Loading your posts...</p>
        ) : posts.length === 0 ? (
          <p className={styles.emptySmall}>No posts yet. Paste an Instagram link above to add your first one.</p>
        ) : (
          <ul className={styles.list}>
            {posts.map((post, i) => (
              <AdminRow
                key={post.id}
                post={post}
                index={i}
                total={posts.length}
                isFeatured={post.id === featuredId}
                editing={editingId === post.id}
                confirming={confirmId === post.id}
                busy={busyId === post.id}
                locked={reordering}
                dragging={dragId === post.id}
                dragOver={overId === post.id}
                takenCodes={takenCodes}
                onMove={handleMove}
                onEdit={setEditingId}
                onAskDelete={setConfirmId}
                onDelete={handleDelete}
                onToggle={handleToggle}
                onSave={handleSave}
                onDragStart={handleDragStart}
                onDragEnter={handleDragEnter}
                onDrop={handleDrop}
                onDragEnd={handleDragEnd}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------- entry ---------- */

export default function InstagramPost({ mode = 'public', initialPosts, limit, onActivity }: InstagramPostProps) {
  return mode === 'admin' ? <AdminView onActivity={onActivity} /> : <PublicView initialPosts={initialPosts} limit={limit} />;
}