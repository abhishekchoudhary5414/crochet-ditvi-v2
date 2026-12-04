'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Mail,
  Lock,
  User as UserIcon,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShoppingBag,
  Heart,
  Truck,
  LogOut,
  Sparkles,
  ShieldCheck,
  Gift,
} from 'lucide-react';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import siteConfig from '@/data/site-config.json';
import { clearLocalStoreOnLogout, mergeLocalStoreWithServer } from '@/lib/store-sync';
import CrochetBackground from './CrochetBackground';
import styles from './AuthPage.module.css';

type Mode = 'LOGIN' | 'REGISTER' | 'FORGOT_REQUEST' | 'FORGOT_VERIFY';

interface AuthUser {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
}

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

/* Six stitched boxes drawn over one real input, so paste and SMS/email autofill still work. */
function OtpField({ id, value, onChange, autoFocus }: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className={styles.otpWrap}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className={styles.otpInput}
        autoFocus={autoFocus}
      />
      <div className={styles.otpCells} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className={`${styles.otpCell} ${value[i] ? styles.otpCellFilled : ''} ${i === Math.min(value.length, 5) ? styles.otpCellCurrent : ''
              }`}
          >
            {value[i] ?? ''}
          </span>
        ))}
      </div>
    </div>
  );
}

const STRENGTH_LABELS = ['Too short', 'Okay', 'Good', 'Strong', 'Very strong'];

function StrengthStitches({ password }: { password: string }) {
  if (!password) return null;
  const score =
    password.length < 6
      ? 0
      : 1 +
      Number(password.length >= 10) +
      Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
      Number(/\d/.test(password) && /[^A-Za-z0-9]/.test(password));
  return (
    <div className={styles.strength} data-score={score}>
      <div className={styles.strengthTrack}>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={n <= score ? styles.strengthOn : ''} />
        ))}
      </div>
      <span aria-live="polite">{STRENGTH_LABELS[score]}</span>
    </div>
  );
}

function CustomerAuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const redirectParam = searchParams.get('redirect');
  const [mode, setMode] = useState<Mode>(tabParam === 'register' ? 'REGISTER' : 'LOGIN');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Determine safe redirect destination
  // If user is registering, always land directly on their /account page unless explicitly specified
  const getRedirectUrl = () => {
    if (redirectParam && redirectParam.startsWith('/')) {
      // Rejects "//other-site.com" style values that would leave this website
      const url = new URL(redirectParam, window.location.origin);
      if (url.origin === window.location.origin) {
        return url.pathname + url.search + url.hash;
      }
    }
    return '/account';
  };

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // OTP State for Registration
  const [registerStep, setRegisterStep] = useState<1 | 2 | 3>(1);
  const [registerOtp, setRegisterOtp] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  // OTP State for Forgot Password
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Resend Countdown Timer
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendCountdown]);

  useEffect(() => {
    async function loadMe() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user) setUser(data.user);
        }
      } catch {
        // Ignore
      } finally {
        setCheckingSession(false);
      }
    }
    loadMe();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed');
      setUser(data.user);
      await mergeLocalStoreWithServer();
      router.push(getRedirectUrl());
      router.refresh();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Sign in failed'));
    } finally {
      setLoading(false);
    }
  }

  async function handleSendRegisterOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!name || !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone && phone.trim().length > 0 && phone.trim().length !== 10) {
      setError('Mobile number must be exactly 10 digits.');
      return;
    }
    setError(null);
    setSuccess(null);
    setSendingOtp(true);
    try {
      const res = await fetch('/api/auth/register-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setResendCountdown(60);
      setSuccess(data.message || `Verification code sent to ${email}`);
      setRegisterStep(2);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to send OTP'));
    } finally {
      setSendingOtp(false);
    }
  }

  function handleVerifyOtpStep(e: React.FormEvent) {
    e.preventDefault();
    if (!registerOtp || registerOtp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    setError(null);
    setSuccess('OTP entered. Please create a secure password to complete your account.');
    setRegisterStep(3);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!registerOtp || registerOtp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP code sent to your email.');
      setRegisterStep(2);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both passwords.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          otpCode: registerOtp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setUser(data.user);
      await mergeLocalStoreWithServer();
      // Successful account creation ALWAYS redirects to /account
      router.push('/account');
      router.refresh();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotRequest(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setSuccess(data.message || `OTP sent to ${email}`);
      setMode('FORGOT_VERIFY');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to send OTP'));
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otpCode: forgotOtp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      setSuccess('Password updated successfully! You can now sign in.');
      setMode('LOGIN');
      setPassword('');
      setForgotOtp('');
      setNewPassword('');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Reset failed'));
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/me', { method: 'DELETE' });
      clearLocalStoreOnLogout();
      setUser(null);
      router.refresh();
    } catch {
      // Ignore
    }
  }

  return (
    <div className={styles.pageWrap}>
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <CrochetBackground />
        {checkingSession ? (
          <div className={styles.loadingMessage} role="status">
            <span className={styles.spinner} />
            Winding up your yarn...
          </div>
        ) : user ? (
          <div className={styles.loggedInCard}>
            <div className={styles.avatarCircle}>
              {(user.name || siteConfig.brand.name)[0].toUpperCase()}
            </div>
            <h1 className={`${styles.formTitle} ${styles.welcomeTitle}`}>
              Welcome back, {user.name}!
            </h1>
            <p className={styles.formSubtitle}>{user.email}</p>

            <div className={styles.userGrid}>
              <Link href="/cart" className={styles.userGridItem}>
                <ShoppingBag size={20} color="var(--primary)" />
                <span>My Cart</span>
              </Link>
              <Link href="/wishlist" className={styles.userGridItem}>
                <Heart size={20} color="var(--primary)" />
                <span>My Wishlist</span>
              </Link>
              <Link href="/track-order" className={styles.userGridItem}>
                <Truck size={20} color="var(--primary)" />
                <span>Track Orders</span>
              </Link>
              <Link href="/shop" className={styles.userGridItem}>
                <Sparkles size={20} color="var(--primary)" />
                <span>Shop Crochet</span>
              </Link>
            </div>

            <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
              <LogOut size={16} /> Sign Out of Account
            </button>
          </div>
        ) : (
          <div className={styles.authCard}>
            {/* Left Brand Panel */}
            <div className={styles.brandPanel}>
              <div>
                <div className={styles.logoRow}>
                  <div className={styles.brandLogoImgWrap}>
                    <Image
                      src={siteConfig.brand.logo}
                      alt={siteConfig.brand.name}
                      width={44}
                      height={44}
                      className={styles.brandLogoImg}
                    />
                  </div>
                  <div>
                    <div className={styles.brandName}>{siteConfig.brand.name}</div>
                    <div className={styles.brandSub}>{siteConfig.brand.subName}</div>
                  </div>
                </div>

                <h2 className={styles.panelHeading}>
                  {mode === 'REGISTER' ? (
                    <>Join our <span className={styles.goldAccent}>cosy circle</span></>
                  ) : mode === 'LOGIN' ? (
                    <>Made stitch <span className={styles.goldAccent}>by stitch</span></>
                  ) : (
                    <>Let&apos;s pick up <span className={styles.goldAccent}>the thread</span></>
                  )}
                </h2>
                <p className={styles.panelSub}>
                  {mode === 'REGISTER'
                    ? 'Create your account to save favourites, follow your orders and check out faster.'
                    : mode === 'LOGIN'
                      ? 'Sign in to see your orders, your cart and your crochet wishlist.'
                      : 'We will email you a one-time code so you can set a new password.'}
                </p>

                <ul className={styles.perkList}>
                  <li className={styles.perkItem}>
                    <div className={styles.perkIconWrap}><ShieldCheck size={18} /></div>
                    <span>Email OTP verification</span>
                  </li>
                  <li className={styles.perkItem}>
                    <div className={styles.perkIconWrap}><Gift size={18} /></div>
                    <span>Member coupons and discounts</span>
                  </li>
                  <li className={styles.perkItem}>
                    <div className={styles.perkIconWrap}><Truck size={18} /></div>
                    <span>Delivery across India</span>
                  </li>
                </ul>
              </div>

              <div className={styles.panelTrust}>
                <Heart size={16} />
                <span>Crafted with yarn, hook and care</span>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className={styles.formPanel}>
              {mode !== 'FORGOT_REQUEST' && mode !== 'FORGOT_VERIFY' && (
                <div className={styles.tabs} data-active={mode}>
                  <span className={styles.tabSlider} aria-hidden="true" />
                  <button
                    type="button"
                    aria-pressed={mode === 'LOGIN'}
                    className={`${styles.tabBtn} ${mode === 'LOGIN' ? styles.tabBtnActive : ''}`}
                    onClick={() => {
                      setMode('LOGIN');
                      setError(null);
                      setSuccess(null);
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === 'REGISTER'}
                    className={`${styles.tabBtn} ${mode === 'REGISTER' ? styles.tabBtnActive : ''}`}
                    onClick={() => {
                      setMode('REGISTER');
                      setError(null);
                      setSuccess(null);
                    }}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {error && <div className={styles.errorBox} role="alert">{error}</div>}
              {success && <div className={styles.successBox} role="status">{success}</div>}

              {/* 1. SIGN IN FORM */}
              {mode === 'LOGIN' && (
                <form onSubmit={handleLogin} className={styles.form}>
                  <h1 className={styles.formTitle}>Welcome to {siteConfig.brand.name}</h1>
                  <p className={styles.formSubtitle}>
                    Enter your registered email and password to continue.
                  </p>

                  <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor="login-email">Email Address</label>
                    <div className={styles.inputWrap}>
                      <Mail size={16} className={styles.inputIcon} />
                      <input
                        id="login-email"
                        autoComplete="email"
                        type="email"
                        required
                        placeholder="e.g. priya@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={styles.input}
                      />
                    </div>
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor="login-password">Password</label>
                    <div className={styles.inputWrap}>
                      <Lock size={16} className={styles.inputIcon} />
                      <input
                        id="login-password"
                        autoComplete="current-password"
                        type={showPwd ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={styles.input}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className={styles.eyeBtn}
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('FORGOT_REQUEST');
                      setError(null);
                      setSuccess(null);
                    }}
                    className={styles.forgotLink}
                  >
                    Forgot Password?
                  </button>

                  <button type="submit" disabled={loading} className={styles.submitBtn}>
                    {loading ? 'Signing in...' : 'Sign In'} <ArrowRight size={16} />
                  </button>
                </form>
              )}

              {/* 2. REGISTRATION FORM DIVIDED INTO 3 DISTINCT SECTIONS */}
              {mode === 'REGISTER' && (
                <div className={styles.form}>
                  <div className={styles.formHeader}>
                    <span className={styles.formTag}>
                      <Sparkles size={12} /> {siteConfig.brand.name}
                    </span>
                    <h2 className={styles.formTitle}>Create your account</h2>
                    <p className={styles.formSubtitle}>
                      {registerStep === 1
                        ? 'Step 1 of 3: Tell us about you'
                        : registerStep === 2
                          ? 'Step 2 of 3: Verify the one-time code sent to your email'
                          : 'Step 3 of 3: Set your personal account password'}
                    </p>
                  </div>

                  {/* 3-Step Visual Progress Stepper */}
                  <div className={styles.stepper}>
                    <div
                      className={`${styles.stepItem} ${registerStep === 1
                          ? styles.stepActive
                          : registerStep > 1
                            ? styles.stepCompleted
                            : ''
                        }`}
                    >
                      <div className={styles.stepBadge}>
                        {registerStep > 1 ? <CheckCircle2 size={16} /> : '1'}
                      </div>
                      <span className={styles.stepLabel}>Details</span>
                    </div>

                    <div
                      className={`${styles.stepLine} ${registerStep > 1 ? styles.stepLineActive : ''
                        }`}
                    />

                    <div
                      className={`${styles.stepItem} ${registerStep === 2
                          ? styles.stepActive
                          : registerStep > 2
                            ? styles.stepCompleted
                            : ''
                        }`}
                    >
                      <div className={styles.stepBadge}>
                        {registerStep > 2 ? <CheckCircle2 size={16} /> : '2'}
                      </div>
                      <span className={styles.stepLabel}>Verify OTP</span>
                    </div>

                    <div
                      className={`${styles.stepLine} ${registerStep > 2 ? styles.stepLineActive : ''
                        }`}
                    />

                    <div
                      className={`${styles.stepItem} ${registerStep === 3 ? styles.stepActive : ''
                        }`}
                    >
                      <div className={styles.stepBadge}>3</div>
                      <span className={styles.stepLabel}>Password</span>
                    </div>
                  </div>

                  {/* SECTION 1: NAME, EMAIL, PHONE */}
                  {registerStep === 1 && (
                    <form onSubmit={handleSendRegisterOtp} className={styles.form}>
                      <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="reg-name">
                          <span>Full Name *</span>
                        </label>
                        <div className={styles.inputWrap}>
                          <UserIcon size={18} className={styles.inputIcon} />
                          <input
                            id="reg-name"
                            autoComplete="name"
                            type="text"
                            required
                            placeholder="e.g. Priya Sharma"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={styles.input}
                          />
                        </div>
                      </div>

                      <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="reg-email">
                          <span>Email Address (Receives OTP) *</span>
                        </label>
                        <div className={styles.inputWrap}>
                          <Mail size={18} className={styles.inputIcon} />
                          <input
                            id="reg-email"
                            autoComplete="email"
                            type="email"
                            required
                            placeholder="priya@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={styles.input}
                          />
                        </div>
                      </div>

                      <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="reg-phone">
                          <span>Mobile Number</span>
                          <span className={styles.optionalTag}>(Optional)</span>
                        </label>
                        <div className={styles.inputWrap}>
                          <Phone size={18} className={styles.inputIcon} />
                          <input
                            id="reg-phone"
                            autoComplete="tel-national"
                            type="tel"
                            maxLength={10}
                            placeholder="10-digit Indian mobile (e.g. 9876543210)"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                            className={styles.input}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={sendingOtp || !email || !name}
                        className={`${styles.submitBtn} ${styles.registerContinueBtn}`}
                      >
                        {sendingOtp ? 'Sending Verification OTP...' : 'Continue to OTP Verification'} <ArrowRight size={16} />
                      </button>
                    </form>
                  )}

                  {/* SECTION 2: OTP VERIFICATION */}
                  {registerStep === 2 && (
                    <form onSubmit={handleVerifyOtpStep}>
                      <div className={styles.otpHintBox}>
                        <span>
                          We sent a 6-digit verification code to <strong>{email}</strong>
                        </span>
                        <span className={styles.otpHintSubtext}>
                          Please enter the code to confirm your email address.
                        </span>
                      </div>

                      <div className={`${styles.inputGroup} ${styles.otpInputGroup}`}>
                        <label className={styles.label} htmlFor="register-otp">Enter 6-Digit OTP *</label>
                        <OtpField id="register-otp" value={registerOtp} onChange={setRegisterOtp} autoFocus />
                      </div>

                      <div className={styles.resendRow}>
                        <button
                          type="button"
                          onClick={() => handleSendRegisterOtp()}
                          disabled={sendingOtp || resendCountdown > 0}
                          className={styles.resendBtn}
                        >
                          {sendingOtp
                            ? 'Sending...'
                            : resendCountdown > 0
                              ? `Resend OTP in ${resendCountdown}s`
                              : 'Resend OTP'}
                        </button>
                      </div>

                      <div className={styles.stepButtonRow}>
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setSuccess(null);
                            setRegisterStep(1);
                          }}
                          className={styles.backStepBtn}
                        >
                          <ArrowLeft size={15} /> Edit Info
                        </button>

                        <button
                          type="submit"
                          disabled={registerOtp.length !== 6}
                          className={`${styles.submitBtn} ${styles.stepSubmitBtn}`}
                        >
                          Verify & Set Password <ArrowRight size={16} />
                        </button>
                      </div>
                    </form>
                  )}

                  {/* SECTION 3: CREATE & CONFIRM PASSWORD */}
                  {registerStep === 3 && (
                    <form onSubmit={handleRegister}>
                      <div className={`${styles.otpHintBox} ${styles.otpVerifiedBox}`}>
                        <span className={styles.otpVerifiedHeader}>
                          <CheckCircle2 size={16} className={styles.otpVerifiedIcon} /> Code entered for {email}
                        </span>
                        <span className={styles.otpVerifiedSubtext}>
                          Choose a password. Your code is checked when you create the account.
                        </span>
                      </div>

                      <div className={`${styles.inputGroup} ${styles.otpInputGroup}`}>
                        <label className={styles.label} htmlFor="reg-password">Create Password (Min 6 chars) *</label>
                        <div className={styles.inputWrap}>
                          <Lock size={16} className={styles.inputIcon} />
                          <input
                            id="reg-password"
                            autoComplete="new-password"
                            type={showPwd ? 'text' : 'password'}
                            required
                            minLength={6}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={styles.input}
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => setShowPwd((v) => !v)}
                            className={styles.eyeBtn}
                            aria-label={showPwd ? 'Hide password' : 'Show password'}
                          >
                            {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        <StrengthStitches password={password} />
                      </div>

                      <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="reg-confirm">Confirm Password *</label>
                        <div className={styles.inputWrap}>
                          <Lock size={16} className={styles.inputIcon} />
                          <input
                            id="reg-confirm"
                            autoComplete="new-password"
                            type={showConfirmPwd ? 'text' : 'password'}
                            required
                            minLength={6}
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={styles.input}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPwd((v) => !v)}
                            className={styles.eyeBtn}
                            aria-label={showConfirmPwd ? 'Hide password' : 'Show password'}
                          >
                            {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        {confirmPassword && (
                          <span className={password === confirmPassword ? styles.matchOk : styles.matchNo} aria-live="polite">
                            {password === confirmPassword ? 'Passwords match' : 'Passwords do not match yet'}
                          </span>
                        )}
                      </div>

                      <div className={styles.stepButtonRow}>
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setSuccess(null);
                            setRegisterStep(2);
                          }}
                          className={styles.backStepBtn}
                        >
                          <ArrowLeft size={15} /> Back
                        </button>

                        <button
                          type="submit"
                          disabled={loading || password.length < 6 || password !== confirmPassword}
                          className={`${styles.submitBtn} ${styles.stepSubmitBtn}`}
                        >
                          {loading ? 'Finalizing Account...' : 'Create Account & Sign In'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* 3. FORGOT PASSWORD REQUEST */}
              {mode === 'FORGOT_REQUEST' && (
                <form onSubmit={handleForgotRequest} className={styles.form}>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('LOGIN');
                      setError(null);
                      setSuccess(null);
                    }}
                    className={styles.backToLoginBtn}
                  >
                    <ArrowLeft size={16} /> Back to Sign In
                  </button>

                  <h2 className={styles.formTitle}>Reset Password</h2>
                  <p className={styles.formSubtitle}>
                    Enter your registered email address to receive a 6-digit verification code.
                  </p>

                  <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor="forgot-email">Registered Email Address</label>
                    <div className={styles.inputWrap}>
                      <Mail size={16} className={styles.inputIcon} />
                      <input
                        id="forgot-email"
                        autoComplete="email"
                        type="email"
                        required
                        placeholder="e.g. priya@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={styles.input}
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={loading} className={styles.submitBtn}>
                    {loading ? 'Sending Verification OTP...' : 'Send Password Reset Code'}
                  </button>
                </form>
              )}

              {/* 4. FORGOT PASSWORD VERIFY */}
              {mode === 'FORGOT_VERIFY' && (
                <form onSubmit={handleForgotReset} className={styles.form}>
                  <h2 className={styles.formTitle}>Enter Verification Code</h2>
                  <p className={styles.formSubtitle}>
                    We sent a 6-digit OTP code to <strong>{email}</strong>.
                  </p>

                  <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor="forgot-otp">6-Digit OTP Code</label>
                    <OtpField id="forgot-otp" value={forgotOtp} onChange={setForgotOtp} />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.label} htmlFor="reset-password">New Password (Min 6 chars)</label>
                    <div className={styles.inputWrap}>
                      <Lock size={16} className={styles.inputIcon} />
                      <input
                        id="reset-password"
                        autoComplete="new-password"
                        type={showPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="••••••••"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={styles.input}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className={styles.eyeBtn}
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <StrengthStitches password={newPassword} />
                  </div>

                  <button type="submit" disabled={loading || forgotOtp.length !== 6} className={styles.submitBtn}>
                    {loading ? 'Updating Password...' : 'Verify & Set New Password'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('FORGOT_REQUEST');
                      setError(null);
                      setSuccess(null);
                    }}
                    className={`${styles.forgotLink} ${styles.forgotResendLink}`}
                  >
                    Change Email / Resend Code
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className={styles.suspenseFallback} />}>
      <CustomerAuthPage />
    </Suspense>
  );
}