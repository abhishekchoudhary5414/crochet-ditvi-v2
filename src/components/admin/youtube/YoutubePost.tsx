'use client';

import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Bell,
    CheckCircle2,
    Clapperboard,
    ExternalLink,
    Eye,
    EyeOff,
    GripVertical,
    Link2,
    Loader2,
    Pencil,
    Play,
    Plus,
    Save,
    Star,
    Trash2,
    Type,
    X,
    type LucideIcon,
} from 'lucide-react';
import styles from './YoutubePost.module.css';

/* ---------- types & constants ---------- */

export interface YoutubePostItem {
    id: string;
    title: string;
    url: string;
    videoId: string;
    position: number;
    isPublished: boolean;
}

type ActivityType = 'security' | 'system';

interface YoutubePostProps {
    /** 'public' shows the viewer page section, 'admin' shows the dashboard manager. */
    mode?: 'public' | 'admin';
    /** Pass server-fetched posts to skip the first request (public mode). */
    initialPosts?: YoutubePostItem[];
    /** How many videos to show before "Show more" (public mode). */
    limit?: number;
    onActivity?: (title: string, description: string, type: ActivityType) => void;
}

const CHANNEL_HANDLE = 'ditvicrochet';
const CHANNEL_URL = `https://www.youtube.com/@${CHANNEL_HANDLE}`;
const SUBSCRIBE_URL = `${CHANNEL_URL}?sub_confirmation=1`;
const TITLE_MAX = 120;
const PUBLIC_ENDPOINT = '/api/youtube-posts';
const ADMIN_ENDPOINT = '/api/admin/youtube-posts';

/* ---------- helpers ---------- */

const ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const URL_PATTERN = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/;

function parseVideoId(input: string): string | null {
    const value = input.trim();
    if (ID_PATTERN.test(value)) return value;
    return value.match(URL_PATTERN)?.[1] ?? null;
}

const thumbUrl = (id: string) => `/api/youtube-thumbnail/${encodeURIComponent(id)}`;
const thumbFallbacks = (id: string) => [
    `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${id}/default.jpg`,
];
const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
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

/* =====================================================================
   PUBLIC VIEW
   ===================================================================== */

interface VideoProps {
    post: YoutubePostItem;
    playing: boolean;
    onPlay: (id: string) => void;
}

/** Thumbnail first; the YouTube iframe is created only after a click, which keeps the page light. */
const VideoMedia = memo(function VideoMedia({ post, playing, onPlay }: VideoProps) {
    return (
        <div className={styles.media}>
            {playing ? (
                <iframe
                    className={styles.frame}
                    src={embedUrl(post.videoId)}
                    title={post.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                />
            ) : (
                <button type="button" className={styles.thumbBtn} onClick={() => onPlay(post.id)} aria-label={`Play ${post.title}`}>
                    <img className={styles.thumb} src={thumbUrl(post.videoId)} alt="" loading="lazy" decoding="async" />
                    <span className={styles.playBadge}>
                        <Play size={26} aria-hidden="true" />
                    </span>
                </button>
            )}
        </div>
    );
});

const VideoCard = memo(function VideoCard({ post, playing, onPlay }: VideoProps) {
    return (
        <article className={styles.card}>
            <VideoMedia post={post} playing={playing} onPlay={onPlay} />
            <div className={styles.cardBody}>
                <h3 className={styles.cardTitle}>{post.title}</h3>
                <a className={styles.textLink} href={watchUrl(post.videoId)} target="_blank" rel="noopener noreferrer">
                    Watch on YouTube
                    <ExternalLink size={14} aria-hidden="true" />
                </a>
            </div>
        </article>
    );
});

const FeaturedCard = memo(function FeaturedCard({ post, playing, onPlay }: VideoProps) {
    return (
        <article className={styles.featured}>
            <VideoMedia post={post} playing={playing} onPlay={onPlay} />
            <div className={styles.featuredBody}>
                <span className={styles.featuredTag}>
                    <Star size={14} aria-hidden="true" />
                    Featured tutorial
                </span>
                <h3 className={styles.featuredTitle}>{post.title}</h3>
                <a className={styles.btnGhost} href={watchUrl(post.videoId)} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={16} aria-hidden="true" />
                    Watch on YouTube
                </a>
            </div>
        </article>
    );
});

const SkeletonGrid = memo(function SkeletonGrid() {
    return (
        <div className={styles.grid} aria-hidden="true">
            {[0, 1, 2].map((i) => (
                <div key={i} className={styles.skeleton} />
            ))}
        </div>
    );
});

function PublicView({ initialPosts, limit = 6 }: { initialPosts?: YoutubePostItem[]; limit?: number }) {
    const [posts, setPosts] = useState<YoutubePostItem[]>(initialPosts ?? []);
    const [loading, setLoading] = useState(!initialPosts);
    const [failed, setFailed] = useState(false);
    const [playingId, setPlayingId] = useState<string | null>(null);
    const [visible, setVisible] = useState(limit);

    useEffect(() => {
        if (initialPosts) return;
        const ctl = new AbortController();
        api<{ posts: YoutubePostItem[] }>(PUBLIC_ENDPOINT, { signal: ctl.signal })
            .then((d) => setPosts(d.posts ?? []))
            .catch((e: Error) => {
                if (e.name !== 'AbortError') setFailed(true);
            })
            .finally(() => {
                if (!ctl.signal.aborted) setLoading(false);
            });
        return () => ctl.abort(new DOMException('YouTube view unmounted', 'AbortError'));
    }, [initialPosts]);

    const handlePlay = useCallback((id: string) => setPlayingId(id), []);
    const showMore = useCallback(() => setVisible((v) => v + limit), [limit]);

    const featured = posts[0];
    const rest = useMemo(() => posts.slice(1, visible), [posts, visible]);
    const hiddenCount = Math.max(0, posts.length - visible);

    return (
        <section className={styles.container} aria-labelledby="yt-heading">
            <header className={styles.banner}>
                <div className={styles.bannerText}>
                    <span className={styles.tagline}>
                        <Clapperboard size={16} aria-hidden="true" />
                        @{CHANNEL_HANDLE} on YouTube
                    </span>
                    <h2 id="yt-heading" className={styles.title}>
                        Crochet along with Ditvi
                    </h2>
                    <p className={styles.subtitle}>Step-by-step tutorials, new patterns and a peek at how every handmade piece comes together.</p>
                </div>
                <div className={styles.bannerActions}>
                    <a className={styles.btnPrimary} href={SUBSCRIBE_URL} target="_blank" rel="noopener noreferrer">
                        <Bell size={18} aria-hidden="true" />
                        Subscribe
                    </a>
                    <a className={styles.btnGhost} href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={16} aria-hidden="true" />
                        Visit channel
                    </a>
                </div>
            </header>

            {loading && <SkeletonGrid />}

            {failed && <Notice tone="error">We couldn&apos;t load the videos right now. You can watch them all on our YouTube channel.</Notice>}

            {!loading && !failed && posts.length === 0 && (
                <div className={styles.empty}>
                    <Clapperboard size={32} aria-hidden="true" />
                    <p>New crochet videos are on the way. Subscribe so you never miss one.</p>
                </div>
            )}

            {featured && <FeaturedCard post={featured} playing={playingId === featured.id} onPlay={handlePlay} />}

            {rest.length > 0 && (
                <div className={styles.grid}>
                    {rest.map((p) => (
                        <VideoCard key={p.id} post={p} playing={playingId === p.id} onPlay={handlePlay} />
                    ))}
                </div>
            )}

            {hiddenCount > 0 && (
                <div className={styles.moreWrap}>
                    <button type="button" className={styles.btnGhost} onClick={showMore}>
                        <Plus size={16} aria-hidden="true" />
                        Show {Math.min(hiddenCount, limit)} more videos
                    </button>
                </div>
            )}
        </section>
    );
}

/* =====================================================================
   ADMIN VIEW
   ===================================================================== */

interface VideoFormProps {
    initialTitle?: string;
    initialUrl?: string;
    ownVideoId?: string;
    takenIds: Set<string>;
    submitLabel: string;
    busyLabel: string;
    submitIcon: LucideIcon;
    busy: boolean;
    resetOnSuccess?: boolean;
    onSubmit: (title: string, url: string) => Promise<boolean>;
    onCancel?: () => void;
}

const VideoForm = memo(function VideoForm({
    initialTitle = '',
    initialUrl = '',
    ownVideoId,
    takenIds,
    submitLabel,
    busyLabel,
    submitIcon: SubmitIcon,
    busy,
    resetOnSuccess,
    onSubmit,
    onCancel,
}: VideoFormProps) {
    const uid = useId();
    const [title, setTitle] = useState(initialTitle);
    const [url, setUrl] = useState(initialUrl);

    const videoId = useMemo(() => parseVideoId(url), [url]);
    const urlError = url.trim() && !videoId ? 'Paste a full YouTube link, for example https://www.youtube.com/watch?v=...' : videoId && videoId !== ownVideoId && takenIds.has(videoId) ? 'This video is already on your page.' : null;
    const canSubmit = !!title.trim() && !!videoId && !urlError && !busy;

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            if (!canSubmit) return;
            const ok = await onSubmit(title.trim(), url.trim());
            if (ok && resetOnSuccess) {
                setTitle('');
                setUrl('');
            }
        },
        [canSubmit, onSubmit, title, url, resetOnSuccess]
    );

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.formFields}>
                <div className={styles.field}>
                    <label className={styles.label} htmlFor={`${uid}-url`}>
                        YouTube link
                    </label>
                    <div className={styles.inputWrap}>
                        <Link2 className={styles.inputIcon} size={18} aria-hidden="true" />
                        <input
                            id={`${uid}-url`}
                            type="url"
                            inputMode="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            className={styles.input}
                            placeholder="https://www.youtube.com/watch?v=..."
                            aria-invalid={!!urlError}
                            required
                        />
                    </div>
                    {urlError && <p className={styles.fieldError}>{urlError}</p>}
                </div>

                <div className={styles.field}>
                    <label className={styles.label} htmlFor={`${uid}-title`}>
                        Video title
                    </label>
                    <div className={styles.inputWrap}>
                        <Type className={styles.inputIcon} size={18} aria-hidden="true" />
                        <input
                            id={`${uid}-title`}
                            type="text"
                            value={title}
                            maxLength={TITLE_MAX}
                            onChange={(e) => setTitle(e.target.value)}
                            className={styles.input}
                            placeholder="Granny square tote bag for beginners"
                            required
                        />
                    </div>
                    <p className={styles.counter}>
                        {title.length}/{TITLE_MAX}
                    </p>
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
                {videoId ? (
                    <>
                        <img
                            key={videoId}
                            className={styles.previewImg}
                            src={thumbUrl(videoId)}
                            alt="Thumbnail preview"
                            decoding="async"
                            onError={(event) => applyThumbnailFallback(event, videoId)}
                        />
                        <span className={styles.previewPlay} aria-hidden="true"><Play size={24} fill="currentColor" /></span>
                    </>
                ) : (
                    <div className={styles.previewEmpty}>
                        <Clapperboard size={28} aria-hidden="true" />
                        <span>Your video preview appears here</span>
                    </div>
                )}
            </div>
        </form>
    );
});

interface AdminRowProps {
    post: YoutubePostItem;
    index: number;
    total: number;
    isFeatured: boolean;
    editing: boolean;
    confirming: boolean;
    busy: boolean;
    locked: boolean;
    dragging: boolean;
    dragOver: boolean;
    takenIds: Set<string>;
    onMove: (id: string, delta: -1 | 1) => void;
    onEdit: (id: string | null) => void;
    onAskDelete: (id: string | null) => void;
    onDelete: (id: string) => void;
    onToggle: (id: string) => void;
    onSave: (id: string, title: string, url: string) => Promise<boolean>;
    onDragStart: (e: React.DragEvent, id: string) => void;
    onDragEnter: (id: string) => void;
    onDrop: (e: React.DragEvent, id: string) => void;
    onDragEnd: () => void;
}

const preventDefault = (e: React.DragEvent) => e.preventDefault();

const AdminRow = memo(function AdminRow(p: AdminRowProps) {
    const { post, index, total, isFeatured, editing, confirming, busy, locked } = p;
    const { onEdit, onAskDelete, onSave } = p;

    const save = useCallback((t: string, u: string) => onSave(post.id, t, u), [onSave, post.id]);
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
                <VideoForm
                    initialTitle={post.title}
                    initialUrl={post.url}
                    ownVideoId={post.videoId}
                    takenIds={p.takenIds}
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
                            <img
                                key={post.videoId}
                                src={thumbUrl(post.videoId)}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                onError={(event) => applyThumbnailFallback(event, post.videoId)}
                            />
                        </div>
                        <div className={styles.rowInfo}>
                            <h4 className={styles.rowTitle}>{post.title}</h4>
                            <a className={styles.textLink} href={watchUrl(post.videoId)} target="_blank" rel="noopener noreferrer">
                                youtu.be/{post.videoId}
                                <ExternalLink size={13} aria-hidden="true" />
                            </a>
                            <div className={styles.badges}>
                                {isFeatured && (
                                    <span className={styles.badgeFeatured}>
                                        <Star size={12} aria-hidden="true" />
                                        Featured on your page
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
                            <span className={styles.confirmText}>Delete this video?</span>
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

function AdminView({ onActivity }: { onActivity?: YoutubePostProps['onActivity'] }) {
    const [posts, setPosts] = useState<YoutubePostItem[]>([]);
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

    const takenIds = useMemo(() => new Set(posts.map((p) => p.videoId)), [posts]);
    const featuredId = useMemo(() => posts.find((p) => p.isPublished)?.id, [posts]);
    const liveCount = useMemo(() => posts.filter((p) => p.isPublished).length, [posts]);

    const fail = useCallback((e: unknown) => setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Something went wrong. Please try again.' }), []);
    const ok = useCallback((text: string) => setNotice({ tone: 'success', text }), []);

    useEffect(() => {
        const ctl = new AbortController();
        api<{ posts: YoutubePostItem[] }>(ADMIN_ENDPOINT, { signal: ctl.signal })
            .then((d) => setPosts(d.posts ?? []))
            .catch((e: Error) => {
                if (e.name !== 'AbortError') fail(e);
            })
            .finally(() => {
                if (!ctl.signal.aborted) setLoading(false);
            });
        return () => ctl.abort(new DOMException('YouTube admin view unmounted', 'AbortError'));
    }, [fail]);

    const handleAdd = useCallback(
        async (title: string, url: string) => {
            setAdding(true);
            setNotice(null);
            try {
                const { post } = await api<{ post: YoutubePostItem }>(ADMIN_ENDPOINT, { method: 'POST', body: JSON.stringify({ title, url }) });
                setPosts((prev) => [...prev, post]);
                ok('Video added to your page.');
                onActivity?.('YouTube video added', `Added "${title}".`, 'system');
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
        async (id: string, title: string, url: string) => {
            setBusyId(id);
            setNotice(null);
            try {
                const { post } = await api<{ post: YoutubePostItem }>(`${ADMIN_ENDPOINT}/${id}`, { method: 'PUT', body: JSON.stringify({ title, url }) });
                setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
                setEditingId(null);
                ok('Video updated.');
                onActivity?.('YouTube video updated', `Updated "${title}".`, 'system');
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
                const { post } = await api<{ post: YoutubePostItem }>(`${ADMIN_ENDPOINT}/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ title: current.title, url: current.url, isPublished: !current.isPublished }),
                });
                setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
                ok(post.isPublished ? 'Video is now visible on your page.' : 'Video is now hidden from your page.');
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
                ok('Video deleted.');
                onActivity?.('YouTube video deleted', `Deleted "${current?.title ?? 'a video'}".`, 'system');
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
        async (next: YoutubePostItem[]) => {
            const prev = postsRef.current;
            setPosts(next.map((p, i) => ({ ...p, position: i + 1 })));
            setReordering(true);
            setNotice(null);
            try {
                await api(`${ADMIN_ENDPOINT}/reorder`, { method: 'PATCH', body: JSON.stringify({ ids: next.map((p) => p.id) }) });
                onActivity?.('YouTube videos reordered', 'Changed the order of your videos.', 'system');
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

    const locked = reordering;

    return (
        <section className={styles.container} aria-labelledby="yt-admin-heading">
            <header className={styles.banner}>
                <div className={styles.bannerText}>
                    <span className={styles.tagline}>
                        <Clapperboard size={16} aria-hidden="true" />
                        Ditvi Crochet videos
                    </span>
                    <h2 id="yt-admin-heading" className={styles.title}>
                        YouTube videos
                    </h2>
                    <p className={styles.subtitle}>
                        Add videos from @{CHANNEL_HANDLE}. The first visible video is featured at the top of your page. Drag a row or use the arrows to change the order.
                    </p>
                </div>
                <div className={styles.bannerActions}>
                    <span className={styles.countPill}>
                        {liveCount} live of {posts.length}
                    </span>
                    <a className={styles.btnGhost} href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={16} aria-hidden="true" />
                        Open channel
                    </a>
                </div>
            </header>

            {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

            <div className={styles.panel}>
                <h3 className={styles.panelTitle}>Add a video</h3>
                <VideoForm
                    takenIds={takenIds}
                    submitLabel="Add video"
                    busyLabel="Adding..."
                    submitIcon={Plus}
                    busy={adding}
                    resetOnSuccess
                    onSubmit={handleAdd}
                />
            </div>

            <div className={styles.panel}>
                <h3 className={styles.panelTitle}>Your videos</h3>
                {loading ? (
                    <p className={styles.emptySmall}>Loading your videos...</p>
                ) : posts.length === 0 ? (
                    <p className={styles.emptySmall}>No videos yet. Paste a YouTube link above to add your first crochet tutorial.</p>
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
                                locked={locked}
                                dragging={dragId === post.id}
                                dragOver={overId === post.id}
                                takenIds={takenIds}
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

export default function YoutubePost({ mode = 'public', initialPosts, limit, onActivity }: YoutubePostProps) {
    return mode === 'admin' ? <AdminView onActivity={onActivity} /> : <PublicView initialPosts={initialPosts} limit={limit} />;
}

/* ---------- thumbnail fallback ---------- */

function applyThumbnailFallback(event: React.SyntheticEvent<HTMLImageElement>, videoId: string) {
    const image = event.currentTarget;
    const fallbacks = thumbFallbacks(videoId);
    const current = image.dataset.fallbackIndex ? Number(image.dataset.fallbackIndex) : 0;
    if (current < fallbacks.length) {
        image.dataset.fallbackIndex = String(current + 1);
        image.src = fallbacks[current];
    } else {
        image.style.display = 'none';
    }
}