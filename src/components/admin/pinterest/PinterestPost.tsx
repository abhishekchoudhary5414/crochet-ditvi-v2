'use client';

import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Eye,
    EyeOff,
    Images,
    Link2,
    Loader2,
    Pencil,
    Pin,
    Plus,
    Save,
    Trash2,
    Type,
    UserPlus,
    X,
    type LucideIcon,
} from 'lucide-react';
import styles from './PinterestPost.module.css';

/* ---------- types & constants ---------- */

export interface PinterestPostItem {
    id: string;
    title: string;
    pinUrl: string;
    pinId: string;
    /** Found automatically by the server from the pin link. */
    imageUrl: string;
    position: number;
    isPublished: boolean;
}

type ActivityType = 'security' | 'system';

interface PinterestPostProps {
    /** 'public' shows the pin gallery, 'admin' shows the dashboard manager. */
    mode?: 'public' | 'admin';
    /** Pass server-fetched pins to skip the first request (public mode). */
    initialPosts?: PinterestPostItem[];
    /** How many pins to show before "Show more" (public mode). */
    limit?: number;
    onActivity?: (title: string, description: string, type: ActivityType) => void;
}

const PROFILE_NAME = 'ditvicrochet';
const PROFILE_URL = `https://www.pinterest.com/${PROFILE_NAME}/`;
const TITLE_MAX = 100;
const PUBLIC_ENDPOINT = '/api/pinterest-pins';
const ADMIN_ENDPOINT = '/api/admin/pinterest-pins';

/* ---------- helpers ---------- */

const PIN_PATTERN = /pinterest\.[a-z.]+\/pin\/(?:[^/?#]*--)?(\d+)/i;
const SHORT_PATTERN = /^https?:\/\/pin\.it\/[A-Za-z0-9]+\/?$/i;
const SIZE_PATTERN = /^(https:\/\/i\.pinimg\.com\/)(?:\d+x|originals)\//i;

const parsePinId = (input: string): string | null => input.trim().match(PIN_PATTERN)?.[1] ?? null;
const isShortLink = (input: string) => SHORT_PATTERN.test(input.trim());
const pinLink = (id: string) => `https://www.pinterest.com/pin/${id}/`;
/** Pinterest serves the same image at several widths; load only what each view needs. */
const sized = (url: string, width: 236 | 474 | 736) => url.replace(SIZE_PATTERN, `$1${width}x/`);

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

const PinCard = memo(function PinCard({ pin, index, onOpen }: { pin: PinterestPostItem; index: number; onOpen: (index: number) => void }) {
    return (
        <article className={styles.card}>
            <button type="button" className={styles.cardBtn} onClick={() => onOpen(index)} aria-label={`Open ${pin.title}`}>
                <img className={styles.cardImg} src={sized(pin.imageUrl, 474)} alt="" loading="lazy" decoding="async" />
                <span className={styles.cardBadge}>
                    <Pin size={14} aria-hidden="true" />
                    View
                </span>
            </button>
            <div className={styles.cardBody}>
                <h3 className={styles.cardTitle}>{pin.title}</h3>
            </div>
        </article>
    );
});

interface LightboxProps {
    pins: PinterestPostItem[];
    index: number;
    onClose: () => void;
    onStep: (delta: -1 | 1) => void;
}

/** Native <dialog> gives focus trapping and Escape handling without extra code or libraries. */
const Lightbox = memo(function Lightbox({ pins, index, onClose, onStep }: LightboxProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const pin = pins[index];

    useEffect(() => {
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    const handleKey = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'ArrowLeft') onStep(-1);
            else if (e.key === 'ArrowRight') onStep(1);
        },
        [onStep]
    );

    if (!pin) return null;

    return (
        <dialog
            ref={ref}
            className={styles.lightbox}
            aria-label={pin.title}
            onClose={onClose}
            onKeyDown={handleKey}
            onClick={(e) => e.target === ref.current && onClose()}
        >
            <div className={styles.lightPanel}>
                <div className={styles.lightMedia}>
                    <img key={pin.id} className={styles.lightImg} src={sized(pin.imageUrl, 736)} alt={pin.title} decoding="async" />
                </div>
                <div className={styles.lightInfo}>
                    <h3 className={styles.lightTitle}>{pin.title}</h3>
                    <a className={styles.btnPrimary} href={pin.pinUrl} target="_blank" rel="noopener noreferrer">
                        <Pin size={18} aria-hidden="true" />
                        Save on Pinterest
                    </a>
                    <div className={styles.lightNav}>
                        <IconBtn icon={ChevronLeft} label="Previous pin" onClick={() => onStep(-1)} disabled={pins.length < 2} />
                        <span className={styles.counter}>
                            {index + 1} / {pins.length}
                        </span>
                        <IconBtn icon={ChevronRight} label="Next pin" onClick={() => onStep(1)} disabled={pins.length < 2} />
                    </div>
                </div>
                <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
                    <X size={20} aria-hidden="true" />
                </button>
            </div>
        </dialog>
    );
});

const SkeletonGrid = memo(function SkeletonGrid() {
    return (
        <div className={styles.masonry} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={i % 2 ? styles.skeletonTall : styles.skeleton} />
            ))}
        </div>
    );
});

function PublicView({ initialPosts, limit = 12 }: { initialPosts?: PinterestPostItem[]; limit?: number }) {
    const [pins, setPins] = useState<PinterestPostItem[]>(initialPosts ?? []);
    const [loading, setLoading] = useState(!initialPosts);
    const [failed, setFailed] = useState(false);
    const [visible, setVisible] = useState(limit);
    const [active, setActive] = useState<number | null>(null);

    useEffect(() => {
        if (initialPosts) return;
        const ctl = new AbortController();
        api<{ posts: PinterestPostItem[] }>(PUBLIC_ENDPOINT, { signal: ctl.signal })
            .then((d) => setPins(d.posts ?? []))
            .catch((e: Error) => {
                if (e.name !== 'AbortError') setFailed(true);
            })
            .finally(() => {
                if (!ctl.signal.aborted) setLoading(false);
            });
        return () => ctl.abort(new DOMException('Pinterest view unmounted', 'AbortError'));
    }, [initialPosts]);

    const shown = useMemo(() => pins.slice(0, visible), [pins, visible]);
    const hiddenCount = Math.max(0, pins.length - visible);
    const collage = useMemo(() => pins.slice(0, 3), [pins]);

    const showMore = useCallback(() => setVisible((v) => v + limit), [limit]);
    const openPin = useCallback((i: number) => setActive(i), []);
    const closePin = useCallback(() => setActive(null), []);
    const stepPin = useCallback((delta: -1 | 1) => setActive((i) => (i === null ? i : (i + delta + shown.length) % shown.length)), [shown.length]);

    return (
        <section className={styles.container} aria-labelledby="pin-heading">
            <header className={styles.banner}>
                <div className={styles.bannerText}>
                    <span className={styles.tagline}>
                        <Pin size={16} aria-hidden="true" />
                        @{PROFILE_NAME} on Pinterest
                    </span>
                    <h2 id="pin-heading" className={styles.title}>
                        Crochet ideas to save and stitch
                    </h2>
                    <p className={styles.subtitle}>Amigurumi, bags, cozy wearables and granny square patterns from Ditvi Crochet. Tap a pin to see it up close, then save it for your next project.</p>
                    <div className={styles.bannerActions}>
                        <a className={styles.btnPrimary} href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
                            <UserPlus size={18} aria-hidden="true" />
                            Follow on Pinterest
                        </a>
                        <a className={styles.btnGhost} href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
                            <ExternalLink size={16} aria-hidden="true" />
                            See all boards
                        </a>
                    </div>
                </div>
                {collage.length > 0 && (
                    <div className={styles.collage} aria-hidden="true">
                        {collage.map((p, i) => (
                            <img key={p.id} className={`${styles.collageImg} ${styles[`collage${i}`]}`} src={sized(p.imageUrl, 474)} alt="" loading="lazy" decoding="async" />
                        ))}
                    </div>
                )}
            </header>

            {loading && <SkeletonGrid />}

            {failed && <Notice tone="error">We couldn&apos;t load the pins right now. You can browse every crochet idea on our Pinterest profile.</Notice>}

            {!loading && !failed && pins.length === 0 && (
                <div className={styles.empty}>
                    <Images size={32} aria-hidden="true" />
                    <p>New crochet pins are on the way. Follow us on Pinterest so you never miss one.</p>
                </div>
            )}

            {shown.length > 0 && (
                <div className={styles.masonry}>
                    {shown.map((p, i) => (
                        <PinCard key={p.id} pin={p} index={i} onOpen={openPin} />
                    ))}
                </div>
            )}

            {hiddenCount > 0 && (
                <div className={styles.moreWrap}>
                    <button type="button" className={styles.btnGhost} onClick={showMore}>
                        <Plus size={16} aria-hidden="true" />
                        Show {Math.min(hiddenCount, limit)} more pins
                    </button>
                </div>
            )}

            {active !== null && <Lightbox pins={shown} index={active} onClose={closePin} onStep={stepPin} />}
        </section>
    );
}

/* =====================================================================
   ADMIN VIEW
   ===================================================================== */

interface PinValues {
    title: string;
    pinUrl: string;
}

interface PinFormProps {
    initial?: PinValues;
    ownPinId?: string;
    previewUrl?: string;
    takenIds: Set<string>;
    submitLabel: string;
    busyLabel: string;
    submitIcon: LucideIcon;
    busy: boolean;
    resetOnSuccess?: boolean;
    onSubmit: (values: PinValues) => Promise<boolean>;
    onCancel?: () => void;
}

const EMPTY_VALUES: PinValues = { title: '', pinUrl: '' };

const PinForm = memo(function PinForm({ initial = EMPTY_VALUES, ownPinId, previewUrl, takenIds, submitLabel, busyLabel, submitIcon: SubmitIcon, busy, resetOnSuccess, onSubmit, onCancel }: PinFormProps) {
    const uid = useId();
    const [values, setValues] = useState<PinValues>(initial);

    const setField = useCallback((key: keyof PinValues) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [key]: e.target.value })), []);

    const pinId = useMemo(() => parsePinId(values.pinUrl), [values.pinUrl]);
    const validLink = !!pinId || isShortLink(values.pinUrl);
    const pinError = values.pinUrl.trim() && !validLink ? 'Paste the full pin link, for example https://www.pinterest.com/pin/123456789/' : pinId && pinId !== ownPinId && takenIds.has(pinId) ? 'This pin is already on your page.' : null;
    const canSubmit = !!values.title.trim() && validLink && !pinError && !busy;

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            if (!canSubmit) return;
            const ok = await onSubmit({ title: values.title.trim(), pinUrl: pinId ? pinLink(pinId) : values.pinUrl.trim() });
            if (ok && resetOnSuccess) setValues(EMPTY_VALUES);
        },
        [canSubmit, pinId, onSubmit, values, resetOnSuccess]
    );

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.formFields}>
                <div className={styles.field}>
                    <label className={styles.label} htmlFor={`${uid}-pin`}>
                        Pinterest pin link
                    </label>
                    <div className={styles.inputWrap}>
                        <Link2 className={styles.inputIcon} size={18} aria-hidden="true" />
                        <input id={`${uid}-pin`} type="url" inputMode="url" value={values.pinUrl} onChange={setField('pinUrl')} className={styles.input} placeholder="https://www.pinterest.com/pin/..." aria-invalid={!!pinError} required />
                    </div>
                    {pinError ? <p className={styles.fieldError}>{pinError}</p> : <p className={styles.hint}>The pin image is found automatically from this link.</p>}
                </div>

                <div className={styles.field}>
                    <label className={styles.label} htmlFor={`${uid}-title`}>
                        Pin title
                    </label>
                    <div className={styles.inputWrap}>
                        <Type className={styles.inputIcon} size={18} aria-hidden="true" />
                        <input id={`${uid}-title`} type="text" value={values.title} maxLength={TITLE_MAX} onChange={setField('title')} className={styles.input} placeholder="Cotton granny square market tote" required />
                    </div>
                    <p className={styles.counter}>
                        {values.title.length}/{TITLE_MAX}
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
                {pinId ? (
                    <>
                        <img
                            className={styles.previewImgFallback}
                            src={`https://i.pinimg.com/474x/${pinId}.jpg`}
                            alt="Pinterest pin preview"
                            decoding="async"
                            onError={(event) => { event.currentTarget.style.display = 'none'; }}
                        />
                        <iframe
                            className={styles.previewEmbed}
                            src={`https://assets.pinterest.com/ext/embed.html?id=${pinId}`}
                            title="Pinterest pin preview"
                            loading="lazy"
                            scrolling="no"
                            allowFullScreen
                        />
                    </>
                ) : previewUrl ? (
                    <img className={styles.previewImg} src={sized(previewUrl, 474)} alt="Pin preview" decoding="async" />
                ) : (
                    <div className={styles.previewEmpty}>
                        <Pin size={28} aria-hidden="true" />
                        <span>The pin image appears after you add it</span>
                    </div>
                )}
            </div>
        </form>
    );
});

interface AdminRowProps {
    pin: PinterestPostItem;
    index: number;
    total: number;
    editing: boolean;
    confirming: boolean;
    busy: boolean;
    locked: boolean;
    takenIds: Set<string>;
    onMove: (id: string, delta: -1 | 1) => void;
    onEdit: (id: string | null) => void;
    onAskDelete: (id: string | null) => void;
    onDelete: (id: string) => void;
    onToggle: (id: string) => void;
    onSave: (id: string, values: PinValues) => Promise<boolean>;
}

const AdminRow = memo(function AdminRow(p: AdminRowProps) {
    const { pin, index, total, editing, confirming, busy, locked, onEdit, onAskDelete, onSave } = p;
    const [imgError, setImgError] = useState(false);

    const save = useCallback((values: PinValues) => onSave(pin.id, values), [onSave, pin.id]);
    const cancelEdit = useCallback(() => onEdit(null), [onEdit]);
    const initial = useMemo<PinValues>(() => ({ title: pin.title, pinUrl: pin.pinUrl }), [pin.title, pin.pinUrl]);

    return (
        <li className={`${styles.row} ${!pin.isPublished ? styles.rowHidden : ''}`}>
            {editing ? (
                <PinForm initial={initial} ownPinId={pin.pinId} previewUrl={pin.imageUrl} takenIds={p.takenIds} submitLabel="Save changes" busyLabel="Saving..." submitIcon={Save} busy={busy} onSubmit={save} onCancel={cancelEdit} />
            ) : (
                <>
                    <div className={styles.rowMain}>
                        <span className={styles.rank}>{index + 1}</span>
                        <div className={styles.rowThumb}>
                            {pin.imageUrl && !imgError ? (
                                <img
                                    src={sized(pin.imageUrl, 236)}
                                    alt={pin.title}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    onError={() => setImgError(true)}
                                />
                            ) : (
                                <iframe
                                    src={`https://assets.pinterest.com/ext/embed.html?id=${pin.pinId}`}
                                    title={pin.title}
                                    loading="lazy"
                                    scrolling="no"
                                    style={{ width: '100%', height: '100%', border: 0, pointerEvents: 'none' }}
                                />
                            )}
                        </div>
                        <div className={styles.rowInfo}>
                            <h4 className={styles.rowTitle}>{pin.title}</h4>
                            <a className={styles.textLink} href={pin.pinUrl} target="_blank" rel="noopener noreferrer">
                                pin/{pin.pinId}
                                <ExternalLink size={13} aria-hidden="true" />
                            </a>
                            <div className={styles.badges}>
                                {!pin.isPublished && (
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
                            <span className={styles.confirmText}>Delete this pin?</span>
                            <button type="button" className={styles.btnDanger} onClick={() => p.onDelete(pin.id)} disabled={busy}>
                                {busy ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
                                Delete
                            </button>
                            <button type="button" className={styles.btnGhost} onClick={() => onAskDelete(null)} disabled={busy}>
                                Keep
                            </button>
                        </div>
                    ) : (
                        <div className={styles.actions}>
                            <IconBtn icon={ArrowUp} label="Move up" onClick={() => p.onMove(pin.id, -1)} disabled={locked || index === 0} />
                            <IconBtn icon={ArrowDown} label="Move down" onClick={() => p.onMove(pin.id, 1)} disabled={locked || index === total - 1} />
                            <IconBtn icon={pin.isPublished ? Eye : EyeOff} label={pin.isPublished ? 'Hide from your page' : 'Show on your page'} onClick={() => p.onToggle(pin.id)} disabled={busy} />
                            <IconBtn icon={Pencil} label="Edit" onClick={() => onEdit(pin.id)} disabled={busy} />
                            <IconBtn icon={Trash2} label="Delete" onClick={() => onAskDelete(pin.id)} disabled={busy} danger />
                        </div>
                    )}
                </>
            )}
        </li>
    );
});

function AdminView({ onActivity }: { onActivity?: PinterestPostProps['onActivity'] }) {
    const [pins, setPins] = useState<PinterestPostItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [reordering, setReordering] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

    const pinsRef = useRef(pins);
    pinsRef.current = pins;

    const takenIds = useMemo(() => new Set(pins.map((p) => p.pinId)), [pins]);
    const liveCount = useMemo(() => pins.filter((p) => p.isPublished).length, [pins]);

    const fail = useCallback((e: unknown) => setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Something went wrong. Please try again.' }), []);
    const ok = useCallback((text: string) => setNotice({ tone: 'success', text }), []);

    useEffect(() => {
        const ctl = new AbortController();
        api<{ posts: PinterestPostItem[] }>(ADMIN_ENDPOINT, { signal: ctl.signal })
            .then((d) => setPins(d.posts ?? []))
            .catch((e: Error) => {
                if (e.name !== 'AbortError') fail(e);
            })
            .finally(() => {
                if (!ctl.signal.aborted) setLoading(false);
            });
        return () => ctl.abort(new DOMException('Pinterest admin view unmounted', 'AbortError'));
    }, [fail]);

    const handleAdd = useCallback(
        async (values: PinValues) => {
            setAdding(true);
            setNotice(null);
            try {
                const { post } = await api<{ post: PinterestPostItem }>(ADMIN_ENDPOINT, { method: 'POST', body: JSON.stringify(values) });
                setPins((prev) => [...prev, post]);
                ok('Pin added to your page.');
                onActivity?.('Pinterest pin added', `Added "${values.title}".`, 'system');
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
        async (id: string, values: PinValues) => {
            setBusyId(id);
            setNotice(null);
            try {
                const { post } = await api<{ post: PinterestPostItem }>(`${ADMIN_ENDPOINT}/${id}`, { method: 'PUT', body: JSON.stringify(values) });
                setPins((prev) => prev.map((p) => (p.id === id ? post : p)));
                setEditingId(null);
                ok('Pin updated.');
                onActivity?.('Pinterest pin updated', `Updated "${values.title}".`, 'system');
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
            const current = pinsRef.current.find((p) => p.id === id);
            if (!current) return;
            setBusyId(id);
            setNotice(null);
            try {
                const { post } = await api<{ post: PinterestPostItem }>(`${ADMIN_ENDPOINT}/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ title: current.title, pinUrl: current.pinUrl, isPublished: !current.isPublished }),
                });
                setPins((prev) => prev.map((p) => (p.id === id ? post : p)));
                ok(post.isPublished ? 'Pin is now visible on your page.' : 'Pin is now hidden from your page.');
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
            const current = pinsRef.current.find((p) => p.id === id);
            setBusyId(id);
            setNotice(null);
            try {
                await api(`${ADMIN_ENDPOINT}/${id}`, { method: 'DELETE' });
                setPins((prev) => prev.filter((p) => p.id !== id));
                setConfirmId(null);
                ok('Pin deleted.');
                onActivity?.('Pinterest pin deleted', `Deleted "${current?.title ?? 'a pin'}".`, 'system');
            } catch (e) {
                fail(e);
            } finally {
                setBusyId(null);
            }
        },
        [fail, ok, onActivity]
    );

    /** Optimistic reorder: the list updates at once and rolls back if the server refuses. */
    const handleMove = useCallback(
        async (id: string, delta: -1 | 1) => {
            const prev = pinsRef.current;
            const list = [...prev];
            const from = list.findIndex((p) => p.id === id);
            const to = from + delta;
            if (from < 0 || to < 0 || to >= list.length) return;
            [list[from], list[to]] = [list[to], list[from]];
            setPins(list.map((p, i) => ({ ...p, position: i + 1 })));
            setReordering(true);
            setNotice(null);
            try {
                await api(`${ADMIN_ENDPOINT}/reorder`, { method: 'PATCH', body: JSON.stringify({ ids: list.map((p) => p.id) }) });
                onActivity?.('Pinterest pins reordered', 'Changed the order of your pins.', 'system');
            } catch (e) {
                setPins(prev);
                fail(e);
            } finally {
                setReordering(false);
            }
        },
        [fail, onActivity]
    );

    return (
        <section className={styles.container} aria-labelledby="pin-admin-heading">
            <header className={styles.banner}>
                <div className={styles.bannerText}>
                    <span className={styles.tagline}>
                        <Pin size={16} aria-hidden="true" />
                        Ditvi Crochet pins
                    </span>
                    <h2 id="pin-admin-heading" className={styles.title}>
                        Pinterest pins
                    </h2>
                    <p className={styles.subtitle}>Add pins from @{PROFILE_NAME}. Visitors can open each one in a large view. Use the arrows to change the order.</p>
                </div>
                <div className={styles.bannerActions}>
                    <span className={styles.countPill}>
                        {liveCount} live of {pins.length}
                    </span>
                    <a className={styles.btnGhost} href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={16} aria-hidden="true" />
                        Open profile
                    </a>
                </div>
            </header>

            {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

            <div className={styles.panel}>
                <h3 className={styles.panelTitle}>Add a pin</h3>
                <PinForm takenIds={takenIds} submitLabel="Add pin" busyLabel="Adding..." submitIcon={Plus} busy={adding} resetOnSuccess onSubmit={handleAdd} />
            </div>

            <div className={styles.panel}>
                <h3 className={styles.panelTitle}>Your pins</h3>
                {loading ? (
                    <p className={styles.emptySmall}>Loading your pins...</p>
                ) : pins.length === 0 ? (
                    <p className={styles.emptySmall}>No pins yet. Paste a Pinterest link and a title above to add your first crochet pin.</p>
                ) : (
                    <ul className={styles.list}>
                        {pins.map((pin, i) => (
                            <AdminRow
                                key={pin.id}
                                pin={pin}
                                index={i}
                                total={pins.length}
                                editing={editingId === pin.id}
                                confirming={confirmId === pin.id}
                                busy={busyId === pin.id}
                                locked={reordering}
                                takenIds={takenIds}
                                onMove={handleMove}
                                onEdit={setEditingId}
                                onAskDelete={setConfirmId}
                                onDelete={handleDelete}
                                onToggle={handleToggle}
                                onSave={handleSave}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}

/* ---------- entry ---------- */

export default function PinterestPost({ mode = 'public', initialPosts, limit, onActivity }: PinterestPostProps) {
    return mode === 'admin' ? <AdminView onActivity={onActivity} /> : <PublicView initialPosts={initialPosts} limit={limit} />;
}