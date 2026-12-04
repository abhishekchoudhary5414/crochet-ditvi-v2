'use client';

import {
  Suspense,
  memo,
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import styles from './AdminLogin.module.css';

/* ---------- static data ---------- */

type AuthView = 'LOGIN' | 'FORGOT_REQUEST' | 'FORGOT_VERIFY';

const INTRO = [
  { Icon: Package, text: 'Pack, ship and track every order' },
  { Icon: ShoppingBag, text: 'Add and update your crochet products' },
  { Icon: MessageCircle, text: 'Answer customer questions quickly' },
] as const;

const STRENGTH = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'] as const;

function passwordScore(pw: string) {
  if (pw.length < 6) return 0;
  let score = 1;
  if (pw.length >= 10) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

async function post(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

/* ---------- decorative SVG background (rendered once) ---------- */

const Background = memo(function Background() {
  return (
    <svg
      className={styles.bg}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <symbol id="al-yarn" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" />
          <path d="M14 38c22 8 50 8 72 0M10 54c24 10 56 10 80 0M22 74c18 6 38 6 56 0M34 14c-8 24-8 48 0 72M62 12c8 26 8 50 0 74" />
          <path d="M84 72c8 6 10 14 4 20" />
        </symbol>
        <symbol id="al-granny" viewBox="0 0 100 100">
          <rect x="6" y="6" width="88" height="88" rx="10" />
          <rect x="24" y="24" width="52" height="52" rx="6" />
          <circle cx="50" cy="50" r="10" />
          <path d="M6 50h18M76 50h18M50 6v18M50 76v18" />
        </symbol>
        <symbol id="al-hook" viewBox="0 0 120 40">
          <rect x="4" y="15" width="34" height="10" rx="5" />
          <path d="M38 20h70c8 0 12-3 12-8" />
        </symbol>
        <symbol id="al-chain" viewBox="0 0 160 40">
          <ellipse cx="20" cy="20" rx="16" ry="9" />
          <ellipse cx="50" cy="20" rx="16" ry="9" />
          <ellipse cx="80" cy="20" rx="16" ry="9" />
          <ellipse cx="110" cy="20" rx="16" ry="9" />
          <ellipse cx="140" cy="20" rx="16" ry="9" />
        </symbol>
        <symbol id="al-heart" viewBox="0 0 100 100">
          <path d="M50 86C20 62 10 44 10 30a20 20 0 0 1 40-6 20 20 0 0 1 40 6c0 14-10 32-40 56z" />
        </symbol>
      </defs>

      <path className={styles.thread} d="M-20 130C150 40 300 220 520 140S820 40 980 150s180 120 260 40" />
      <path className={styles.thread} d="M-20 700C200 610 340 780 560 700S900 610 1240 720" />

      <use href="#al-yarn" x="50" y="520" width="150" height="150" className={`${styles.shape} ${styles.toneA} ${styles.drift}`} />
      <use href="#al-granny" x="1040" y="90" width="120" height="120" className={`${styles.shape} ${styles.toneB} ${styles.driftSlow}`} />
      <use href="#al-hook" x="900" y="620" width="240" height="80" className={`${styles.shape} ${styles.toneA} ${styles.drift}`} />
      <use href="#al-chain" x="70" y="90" width="210" height="52" className={`${styles.shape} ${styles.toneB} ${styles.hideSm}`} />
      <use href="#al-yarn" x="1010" y="380" width="90" height="90" className={`${styles.shape} ${styles.toneB} ${styles.driftSlow} ${styles.hideSm}`} />
      <use href="#al-heart" x="500" y="40" width="48" height="48" className={`${styles.shape} ${styles.toneA} ${styles.drift} ${styles.hideSm}`} />
      <use href="#al-granny" x="330" y="690" width="74" height="74" className={`${styles.shape} ${styles.toneA} ${styles.driftSlow} ${styles.hideSm}`} />
    </svg>
  );
});

/* ---------- form field helpers ---------- */

type FieldProps = {
  id: string;
  label: string;
  Icon: LucideIcon;
  labelExtra?: ReactNode;
  trailing?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>;

function Field({ id, label, Icon, labelExtra, trailing, className, ...input }: FieldProps) {
  return (
    <div className={styles.group}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {labelExtra}
      </div>
      <div className={styles.field}>
        <Icon size={18} className={styles.fieldIcon} />
        <input id={id} className={`${styles.input} ${className ?? ''}`} {...input} />
        {trailing}
      </div>
    </div>
  );
}

function PasswordField(props: Omit<FieldProps, 'type' | 'trailing' | 'Icon'>) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      Icon={Lock}
      type={show ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className={styles.eye}
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      }
    />
  );
}

function SubmitButton({ loading, idle, busy }: { loading: boolean; idle: string; busy: string }) {
  return (
    <button type="submit" disabled={loading} className={styles.submit}>
      {loading ? (
        <>
          <Loader2 size={18} className={styles.spin} />
          <span>{busy}</span>
        </>
      ) : (
        <>
          <span>{idle}</span>
          <ArrowRight size={18} />
        </>
      )}
    </button>
  );
}

/* ---------- login flow ---------- */

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  // only allow same-site paths to avoid open redirects
  const redirectPath = rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/admin';

  const [view, setView] = useState<AuthView>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const run = useCallback(async (task: () => Promise<void>) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await task();
    } catch (err) {
      setError((err as Error).message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const switchView = useCallback((next: AuthView) => {
    setError(null);
    setNotice(null);
    setView(next);
  }, []);

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await post('/api/admin/login', { email, password });
      router.push(redirectPath);
      router.refresh();
    });
  };

  const sendCode = (e?: FormEvent) => {
    e?.preventDefault();
    run(async () => {
      const data = await post('/api/auth/forgot-password', { email });
      setNotice(data.message || `We sent a 6-digit code to ${email}.`);
      setCooldown(30);
      setView('FORGOT_VERIFY');
    });
  };

  const handleReset = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (newPassword !== confirm) throw new Error('Passwords do not match.');
      if (newPassword.length < 6) throw new Error('Password must be at least 6 characters.');
      await post('/api/auth/reset-password', { email, otpCode: otp.trim(), newPassword });
      setNotice('Password updated. Sign in with your new password.');
      setPassword('');
      setOtp('');
      setNewPassword('');
      setConfirm('');
      setView('LOGIN');
    });
  };

  const score = passwordScore(newPassword);
  const mismatch = confirm.length > 0 && confirm !== newPassword;
  const matches = confirm.length > 0 && confirm === newPassword;

  const copy =
    view === 'LOGIN'
      ? { title: 'Welcome back', sub: 'Sign in to manage your crochet shop.' }
      : view === 'FORGOT_REQUEST'
        ? { title: 'Reset your password', sub: 'Enter your admin email and we’ll send you a 6-digit code.' }
        : { title: 'Check your email', sub: `Enter the code sent to ${email || 'your email'} and choose a new password.` };

  return (
    <section className={styles.card}>
      <header className={styles.cardHeader}>
        <span className={styles.logoRing}>
          <Image src="/logo/logo.svg" alt="Ditvi Crochet logo" width={54} height={54} className={styles.logoImg} priority />
        </span>
        <p className={styles.badge}>
          <ShieldCheck size={14} />
          <span>Ditvi Crochet admin</span>
        </p>
        <h1>{copy.title}</h1>
        <p className={styles.sub}>{copy.sub}</p>

        {view !== 'LOGIN' && (
          <div className={styles.steps} role="img" aria-label={`Step ${view === 'FORGOT_REQUEST' ? 1 : 2} of 2`}>
            <span data-on />
            <span data-on={view === 'FORGOT_VERIFY' || undefined} />
          </div>
        )}
      </header>

      {error && (
        <div className={`${styles.alert} ${styles.alertDanger}`} role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
        </div>
      )}

      {view === 'LOGIN' && (
        <form key="login" onSubmit={handleLogin} className={styles.form}>
          <Field
            id="admin-email"
            label="Email address"
            Icon={Mail}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@ditvicrochet.com"
            autoComplete="username"
          />
          <PasswordField
            id="admin-password"
            label="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            labelExtra={
              <button type="button" className={styles.linkBtn} onClick={() => switchView('FORGOT_REQUEST')}>
                Forgot password?
              </button>
            }
          />
          <SubmitButton loading={loading} idle="Sign in" busy="Signing in…" />
        </form>
      )}

      {view === 'FORGOT_REQUEST' && (
        <form key="request" onSubmit={sendCode} className={styles.form}>
          <Field
            id="reset-email"
            label="Admin email"
            Icon={Mail}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@ditvicrochet.com"
            autoComplete="username"
          />
          <SubmitButton loading={loading} idle="Send reset code" busy="Sending code…" />
          <button type="button" className={styles.secondary} onClick={() => switchView('LOGIN')}>
            <ArrowLeft size={16} />
            <span>Back to sign in</span>
          </button>
        </form>
      )}

      {view === 'FORGOT_VERIFY' && (
        <form key="verify" onSubmit={handleReset} className={styles.form}>
          <Field
            id="reset-otp"
            label="6-digit code"
            Icon={KeyRound}
            className={styles.otp}
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            autoComplete="one-time-code"
          />

          <div className={styles.group}>
            <PasswordField
              id="new-password"
              label="New password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
            {newPassword && (
              <div className={styles.strength} data-level={score}>
                <div className={styles.meter} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <small>{STRENGTH[score]}</small>
              </div>
            )}
          </div>

          <div className={styles.group}>
            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
            />
            {(matches || mismatch) && (
              <p className={`${styles.hint} ${matches ? styles.hintOk : styles.hintBad}`}>
                {matches ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                {matches ? 'Passwords match' : 'Passwords don’t match yet'}
              </p>
            )}
          </div>

          <SubmitButton loading={loading} idle="Update password" busy="Updating…" />
          <button type="button" className={styles.secondary} onClick={() => sendCode()} disabled={loading || cooldown > 0}>
            <RefreshCw size={16} />
            <span>{cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}</span>
          </button>
        </form>
      )}

      <footer className={styles.footer}>
        <p>Authorized Ditvi Crochet staff only.</p>
        <Link href="/" className={styles.storeLink}>
          <ArrowLeft size={14} />
          <span>Back to the shop</span>
        </Link>
      </footer>
    </section>
  );
}

export default function AdminLoginPage() {
  return (
    <div className={styles.page}>
      <Background />
      <main className={styles.shell}>
        <aside className={styles.intro}>
          <p className={styles.introPill}>
            <Sparkles size={14} />
            <span>Ditvi Crochet</span>
          </p>
          <h2>Your handmade shop, all in one place.</h2>
          <ul>
            {INTRO.map(({ Icon, text }) => (
              <li key={text}>
                <span>
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <p className={styles.introFoot}>
            <Heart size={14} />
            One stitch at a time.
          </p>
        </aside>

        <Suspense
          fallback={
            <section className={styles.card} aria-busy="true">
              <div className={styles.loadingBox}>
                <Loader2 size={28} className={styles.spin} />
              </div>
            </section>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}