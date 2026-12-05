'use client';

import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MonitorSmartphone,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  User,
  type LucideIcon,
} from 'lucide-react';
import siteConfig from '@/data/site-config.json';
import styles from './AccountSection.module.css';

/* ---------- types & constants ---------- */

interface AuthSessionItem {
  id: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

type ActivityType = 'security' | 'system';
type OnActivity = (title: string, description: string, type: ActivityType) => void;

interface AccountSectionProps {
  onActivity?: OnActivity;
}

type AccountTab = 'profile' | 'password' | 'sessions';

const TABS: { key: AccountTab; label: string; icon: LucideIcon }[] = [
  { key: 'profile', label: 'My details', icon: User },
  { key: 'password', label: 'Password', icon: Lock },
  { key: 'sessions', label: 'Devices', icon: MonitorSmartphone },
];

const SITE_URL = 'crochet.ditvi.org';
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });

const PASSWORD_RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: 'At least 6 characters', test: (p) => p.length >= 6 },
  { label: 'An uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'A number', test: (p) => /[0-9]/.test(p) },
  { label: 'A symbol, like ! or #', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

/** 0 = empty, 1 = weak, 2 = medium, 3 = strong (same thresholds as before). */
function getStrength(pwd: string): 0 | 1 | 2 | 3 {
  if (!pwd) return 0;
  if (pwd.length < 6) return 1;
  if (pwd.length >= 10 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) return 3;
  return 2;
}

const STRENGTH_LABEL = ['', 'Weak', 'Okay', 'Strong'] as const;
const STRENGTH_CLASS = ['', styles.levelWeak, styles.levelMedium, styles.levelStrong] as const;

/* ---------- small shared pieces ---------- */

const Notice = memo(function Notice({ tone, children }: { tone: 'success' | 'error'; children: React.ReactNode }) {
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={tone === 'success' ? styles.alertSuccess : styles.alertError} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
});

interface FieldProps {
  label: string;
  htmlFor: string;
  icon: LucideIcon;
  full?: boolean;
  hint?: string;
  children: React.ReactNode;
  trailing?: React.ReactNode;
}

const Field = memo(function Field({ label, htmlFor, icon: Icon, full, hint, children, trailing }: FieldProps) {
  return (
    <div className={`${styles.field} ${full ? styles.fullWidth : ''}`}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <Icon className={styles.inputIcon} size={18} aria-hidden="true" />
        {children}
        {trailing}
      </div>
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
});

interface PasswordInputProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
  full?: boolean;
}

const PasswordInput = memo(function PasswordInput({ label, value, onChange, placeholder, autoComplete, full }: PasswordInputProps) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <Field
      label={label}
      htmlFor={id}
      icon={Lock}
      full={full}
      trailing={
        <button
          type="button"
          className={styles.eyeBtn}
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      }
    >
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${styles.input} ${styles.inputPadRight}`}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
      />
    </Field>
  );
});

function SubmitButton({ busy, idle, busyText, icon: Icon }: { busy: boolean; idle: string; busyText: string; icon: LucideIcon }) {
  return (
    <button type="submit" disabled={busy} className={styles.primaryBtn}>
      {busy ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}
      <span>{busy ? busyText : idle}</span>
    </button>
  );
}

/* ---------- panels (state is local, so typing in one never re-renders the others) ---------- */

interface ProfilePanelProps {
  name: string;
  setName: (v: string) => void;
  email: string;
  onActivity?: OnActivity;
}

const ProfilePanel = memo(function ProfilePanel({ name, setName, email, onActivity }: ProfilePanelProps) {
  const uid = useId();
  const [phone, setPhone] = useState('+91 98765 43210');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleSave = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      setMessage(null);
      timer.current = setTimeout(() => {
        setSaving(false);
        setMessage('Your details are saved.');
        onActivity?.('Account profile updated', `Updated profile for ${name}.`, 'security');
      }, 300);
    },
    [name, onActivity]
  );

  return (
    <>
      <header className={styles.panelHeader}>
        <div>
          <h3 className={styles.panelTitle}>My details</h3>
          <p className={styles.panelSub}>The name and contact number we show for the Ditvi Crochet shop owner.</p>
        </div>
        <span className={styles.statusPill}>
          <BadgeCheck size={16} aria-hidden="true" />
          Verified shop owner
        </span>
      </header>

      {message && <Notice tone="success">{message}</Notice>}

      <form onSubmit={handleSave}>
        <div className={styles.formGrid}>
          <Field label="Full name" htmlFor={`${uid}-name`} icon={User}>
            <input
              id={`${uid}-name`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={styles.input}
              autoComplete="name"
              required
            />
          </Field>

          <Field label="Contact phone" htmlFor={`${uid}-phone`} icon={Phone}>
            <input
              id={`${uid}-phone`}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={styles.input}
              autoComplete="tel"
            />
          </Field>

          <Field label="Email address" htmlFor={`${uid}-email`} icon={Mail} full hint="Your sign-in email can't be changed here.">
            <input id={`${uid}-email`} type="email" value={email} disabled className={`${styles.input} ${styles.inputLocked}`} />
          </Field>
        </div>

        <div className={styles.actionsRow}>
          <SubmitButton busy={saving} idle="Save changes" busyText="Saving..." icon={Save} />
        </div>
      </form>
    </>
  );
});

const PasswordPanel = memo(function PasswordPanel({ onActivity }: { onActivity?: OnActivity }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const strength = useMemo(() => getStrength(next), [next]);
  const rules = useMemo(() => PASSWORD_RULES.map((r) => ({ label: r.label, ok: r.test(next) })), [next]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSuccess(null);

      if (next !== confirm) {
        setError('The new password and its confirmation do not match.');
        return;
      }
      if (next.length < 6) {
        setError('Your new password needs at least 6 characters.');
        return;
      }

      setBusy(true);
      try {
        const res = await fetch('/api/auth/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword: current, newPassword: next }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to change password');

        setSuccess(data.message || 'Password updated.');
        setCurrent('');
        setNext('');
        setConfirm('');
        onActivity?.('Admin password changed', 'Password updated from Account settings.', 'security');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'We could not change your password. Try again.');
      } finally {
        setBusy(false);
      }
    },
    [current, next, confirm, onActivity]
  );

  return (
    <>
      <header className={styles.panelHeader}>
        <div>
          <h3 className={styles.panelTitle}>Password</h3>
          <p className={styles.panelSub}>Choose a new password for your shop dashboard. It is encrypted before it is stored.</p>
        </div>
      </header>

      {error && <Notice tone="error">{error}</Notice>}
      {success && <Notice tone="success">{success}</Notice>}

      <form onSubmit={handleSubmit}>
        <div className={styles.formGrid}>
          <PasswordInput full label="Current password" value={current} onChange={setCurrent} placeholder="Enter your current password" autoComplete="current-password" />
          <PasswordInput label="New password" value={next} onChange={setNext} placeholder="At least 6 characters" autoComplete="new-password" />
          <PasswordInput label="Confirm new password" value={confirm} onChange={setConfirm} placeholder="Type it once more" autoComplete="new-password" />
        </div>

        {next && (
          <div className={styles.strengthBox} aria-live="polite">
            <div className={styles.strengthHead}>
              <div className={`${styles.meter} ${STRENGTH_CLASS[strength]}`} aria-hidden="true">
                <span className={`${styles.meterSeg} ${strength >= 1 ? styles.meterOn : ''}`} />
                <span className={`${styles.meterSeg} ${strength >= 2 ? styles.meterOn : ''}`} />
                <span className={`${styles.meterSeg} ${strength >= 3 ? styles.meterOn : ''}`} />
              </div>
              <span className={`${styles.strengthLabel} ${STRENGTH_CLASS[strength]}`}>{STRENGTH_LABEL[strength]}</span>
            </div>
            <ul className={styles.rules}>
              {rules.map((r) => (
                <li key={r.label} className={`${styles.rule} ${r.ok ? styles.ruleOk : ''}`}>
                  {r.ok ? <Check size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
                  {r.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.actionsRow}>
          <SubmitButton busy={busy} idle="Update password" busyText="Updating..." icon={Lock} />
        </div>
      </form>
    </>
  );
});

const SessionRow = memo(function SessionRow({
  session,
  busy,
  onRevoke,
}: {
  session: AuthSessionItem;
  busy: boolean;
  onRevoke: (s: AuthSessionItem) => void;
}) {
  return (
    <li className={`${styles.sessionRow} ${session.isCurrent ? styles.sessionCurrent : ''}`}>
      <div className={styles.sessionInfo}>
        <span className={styles.sessionIcon}>
          <MonitorSmartphone size={20} aria-hidden="true" />
        </span>
        <div className={styles.sessionText}>
          <p className={styles.sessionTitle}>{session.isCurrent ? 'This device' : 'Another browser or device'}</p>
          <p className={styles.sessionSub}>
            Signed in {dateTime.format(new Date(session.createdAt))}. Expires {dateOnly.format(new Date(session.expiresAt))}.
          </p>
        </div>
      </div>
      <div className={styles.sessionActions}>
        <span className={session.isCurrent ? styles.statusPill : styles.statusPillMuted}>{session.isCurrent ? 'Current' : 'Active'}</span>
        <button type="button" disabled={busy} onClick={() => onRevoke(session)} className={styles.dangerBtn}>
          {busy ? <Loader2 size={16} className={styles.spin} aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}
          <span>{busy ? 'Ending...' : session.isCurrent ? 'Sign out' : 'Remove'}</span>
        </button>
      </div>
    </li>
  );
});

const SessionsPanel = memo(function SessionsPanel({ onActivity }: { onActivity?: OnActivity }) {
  const router = useRouter();
  const [sessions, setSessions] = useState<AuthSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const controller = useRef<AbortController | undefined>(undefined);

  const load = useCallback(async () => {
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch('/api/admin/sessions', { signal: ctl.signal });
      if (!res.ok) throw new Error('bad response');
      const data = await res.json();
      if (data.sessions) setSessions(data.sessions);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setFailed(true);
    } finally {
      if (!ctl.signal.aborted) setLoading(false);
    }
  }, []);

  /* Sessions are fetched only when this tab is opened. */
  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load]);

  const handleRevoke = useCallback(
    async (session: AuthSessionItem) => {
      setBusyId(session.id);
      try {
        const res = await fetch('/api/admin/sessions', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: session.id }),
        });
        const data = await res.json();
        if (res.ok) {
          if (data.isCurrent) {
            router.push('/admin/login');
            router.refresh();
            return;
          }
          setSessions((prev) => prev.filter((s) => s.id !== session.id));
          onActivity?.('Session removed', 'Signed out another browser or device.', 'security');
        }
      } catch (e) {
        console.error(e);
      } finally {
        setBusyId(null);
      }
    },
    [router, onActivity]
  );

  return (
    <>
      <header className={styles.panelHeader}>
        <div>
          <h3 className={styles.panelTitle}>Devices ({sessions.length} signed in)</h3>
          <p className={styles.panelSub}>Every browser and device signed in to the Ditvi Crochet dashboard. Remove any you don&apos;t recognise.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className={styles.ghostBtn}>
          <RefreshCw size={16} className={loading ? styles.spin : undefined} aria-hidden="true" />
          <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </header>

      {failed && <Notice tone="error">We couldn&apos;t load your devices. Check your connection and tap Refresh.</Notice>}

      {sessions.length === 0 ? (
        <p className={styles.empty}>{loading ? 'Loading your devices...' : 'No other devices are signed in right now.'}</p>
      ) : (
        <ul className={styles.sessionList}>
          {sessions.map((s) => (
            <SessionRow key={s.id} session={s} busy={busyId === s.id} onRevoke={handleRevoke} />
          ))}
        </ul>
      )}
    </>
  );
});

/* ---------- main component ---------- */

export default function AccountSection({ onActivity }: AccountSectionProps) {
  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const [name, setName] = useState('Ditvi Admin');
  const email = siteConfig.contact.email;
  const initial = name.trim().charAt(0).toUpperCase() || 'D';

  return (
    <div className={styles.layout}>
      <aside className={styles.sideCard}>
        <div className={styles.identityBox}>
          <div className={styles.avatar} aria-hidden="true">
            {initial}
          </div>
          <div className={styles.identityText}>
            <h2 className={styles.userName}>{name}</h2>
            <p className={styles.userEmail}>{email}</p>
            <div className={styles.badgeRow}>
              <span className={styles.roleBadge}>
                <ShieldCheck size={14} aria-hidden="true" />
                Shop owner
              </span>
              <span className={styles.siteBadge}>
                <Globe size={14} aria-hidden="true" />
                {SITE_URL}
              </span>
            </div>
          </div>
        </div>

        <nav className={styles.navMenu} role="tablist" aria-label="Account sections">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`${styles.navItem} ${activeTab === key ? styles.navItemActive : ''}`}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className={styles.mainCard} role="tabpanel">
        {activeTab === 'profile' && <ProfilePanel name={name} setName={setName} email={email} onActivity={onActivity} />}
        {activeTab === 'password' && <PasswordPanel onActivity={onActivity} />}
        {activeTab === 'sessions' && <SessionsPanel onActivity={onActivity} />}
      </section>
    </div>
  );
}