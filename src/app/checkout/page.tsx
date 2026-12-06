'use client';

import React, { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CheckIcon from '@mui/icons-material/Check';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import { trackConversion } from '@/lib/analytics-tracker';

import {
  INDIAN_STATES_AND_UTS,
  formatINR,
  isValidIndianMobile,
  isValidIndianPinCode,
  calculateShippingAndTax,
} from '@/lib/india-localization';
import { clearCart } from '@/lib/store-sync';
import styles from './CheckoutPage.module.css';

/* ---------- Types ---------- */
interface CheckoutItem {
  productId?: string;
  id?: string;
  name: string;
  slug?: string;
  sku?: string;
  image?: string;
  quantity: number;
  unitPrice?: number;
  price?: number;
  wristSize?: string;
  tier?: string;
  ritual?: boolean;
  color?: string;
  giftWrap?: boolean;
}

interface UserInfo {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

interface Address {
  id: string;
  fullName?: string;
  phone?: string;
  flatBuilding?: string;
  streetArea?: string;
  landmark?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  isDefault?: boolean;
}

interface FormState {
  name: string;
  email: string;
  phone: string;
  flatBuilding: string;
  streetArea: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
}

type FieldKey = keyof FormState;

/* ---------- Constants & pure helpers (created once, outside the component) ---------- */
const DEFAULT_STATE: string = INDIAN_STATES_AND_UTS[8];
const FALLBACK_IMAGE = '/images/ditvi-crochet-logo.png';
const DEFAULT_WRIST = 'Free Size (Elastic)';

const EMPTY_ADDRESS = {
  flatBuilding: '',
  streetArea: '',
  landmark: '',
  city: '',
  state: DEFAULT_STATE,
  pinCode: '',
};

const INITIAL_FORM: FormState = { name: '', email: '', phone: '', ...EMPTY_ADDRESS };

function getItemUnitPrice(it: CheckoutItem): number {
  return Number(it.unitPrice ?? it.price ?? 0);
}

function getItemId(it: CheckoutItem): string {
  return it.productId || it.id || '';
}

function getQty(it: CheckoutItem): number {
  return Number(it.quantity) || 1;
}

type RazorpayCtor = new (options: Record<string, unknown>) => {
  on: (event: string, cb: (payload: any) => void) => void;
  open: () => void;
};

/* ---------- Static decorative background (renders once) ---------- */
const BackgroundArt = memo(function BackgroundArt() {
  return (
    <div className={styles.bgLayer} aria-hidden="true">
      <svg className={styles.bgPattern} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="co-stitch" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M10 10 l6 6 m0 -6 l-6 6" className={styles.stitchA} />
            <path d="M32 32 l6 6 m0 -6 l-6 6" className={styles.stitchB} />
            <circle cx="36" cy="12" r="1.5" className={styles.dotA} />
            <circle cx="12" cy="36" r="1.5" className={styles.dotB} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#co-stitch)" />
      </svg>

      <svg
        className={styles.threadTop}
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className={styles.threadPath}
          d="M0 120 C 200 20, 360 190, 560 100 S 900 20, 1080 110 S 1320 190, 1440 90"
        />
      </svg>

      {/* Yarn ball */}
      <svg className={styles.yarnTL} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.yarnStroke}>
          <circle cx="58" cy="58" r="44" className={styles.yarnFill} />
          <path d="M18 46 Q58 76 98 44" />
          <path d="M16 62 Q58 92 100 60" />
          <path d="M26 28 Q64 52 92 30" />
          <path d="M34 90 Q54 62 80 92" />
          <path d="M92 86 C112 98, 108 116, 82 112" />
        </g>
      </svg>

      {/* Gift box (your order) */}
      <svg className={styles.giftR} viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.giftStroke}>
          <rect x="18" y="52" width="84" height="56" rx="6" className={styles.giftFill} />
          <rect x="12" y="36" width="96" height="20" rx="5" className={styles.giftFill} />
          <path d="M60 36 V108" />
          <path d="M60 36 C40 36, 28 14, 44 12 C56 11, 60 28, 60 36 Z" />
          <path d="M60 36 C80 36, 92 14, 76 12 C64 11, 60 28, 60 36 Z" />
        </g>
      </svg>

      {/* Hearts */}
      <svg className={styles.heartsBL} viewBox="0 0 160 130" xmlns="http://www.w3.org/2000/svg">
        <path
          className={styles.heartA}
          d="M56 60 C56 42 28 40 28 62 C28 80 56 96 56 104 C56 96 84 80 84 62 C84 40 56 42 56 60 Z"
        />
        <path
          className={styles.heartB}
          d="M118 32 C118 22 100 21 100 34 C100 45 118 54 118 60 C118 54 136 45 136 34 C136 21 118 22 118 32 Z"
        />
      </svg>

      {/* Chain stitches */}
      <svg className={styles.chainBR} viewBox="0 0 240 70" xmlns="http://www.w3.org/2000/svg">
        <g className={styles.chainStroke}>
          <ellipse cx="34" cy="35" rx="26" ry="14" />
          <ellipse cx="78" cy="35" rx="26" ry="14" />
          <ellipse cx="122" cy="35" rx="26" ry="14" />
          <ellipse cx="166" cy="35" rx="26" ry="14" />
          <ellipse cx="210" cy="35" rx="26" ry="14" />
        </g>
      </svg>
    </div>
  );
});

/* ---------- Loading skeleton ---------- */
const CheckoutSkeleton = memo(function CheckoutSkeleton() {
  return (
    <div className={styles.grid} aria-busy="true" aria-label="Loading checkout">
      <div className={styles.leftCol}>
        {[0, 1, 2].map((k) => (
          <div key={k} className={styles.card}>
            <div className={styles.skelRow}>
              <div className={`${styles.skel} ${styles.skelCircle}`} />
              <div className={`${styles.skel} ${styles.skelTitle}`} />
            </div>
            <div className={`${styles.skel} ${styles.skelInput}`} />
            {k === 1 && <div className={`${styles.skel} ${styles.skelInput}`} />}
          </div>
        ))}
      </div>
      <aside className={styles.summaryCard}>
        <div className={`${styles.skel} ${styles.skelTitle}`} />
        <div className={styles.skelRow}>
          <div className={`${styles.skel} ${styles.skelThumb}`} />
          <div className={styles.skelCol}>
            <div className={`${styles.skel} ${styles.skelLine}`} />
            <div className={`${styles.skel} ${styles.skelLine} ${styles.skelShort}`} />
          </div>
        </div>
        <div className={`${styles.skel} ${styles.skelLine}`} />
        <div className={`${styles.skel} ${styles.skelLine}`} />
        <div className={`${styles.skel} ${styles.skelInput}`} />
      </aside>
    </div>
  );
});

/* ---------- Small memoized building blocks ---------- */
function StepBadge({ n, done }: { n: number; done: boolean }) {
  return (
    <span className={`${styles.stepNum} ${done ? styles.stepDone : ''}`}>
      {done ? <CheckIcon fontSize="inherit" /> : n}
    </span>
  );
}

interface FieldProps {
  id: FieldKey;
  label: string;
  value: string;
  onChange: (key: FieldKey, value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  numeric?: boolean;
  invalid?: boolean;
  hint?: string;
  autoComplete?: string;
}

const Field = memo(function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  required,
  placeholder,
  maxLength,
  numeric,
  invalid,
  hint,
  autoComplete,
}: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={`co-${id}`} className={styles.label}>
        {label}
      </label>
      <input
        id={`co-${id}`}
        name={id}
        type={type}
        required={required}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={numeric ? 'numeric' : undefined}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(id, numeric ? e.target.value.replace(/\D/g, '') : e.target.value)}
        className={`${styles.input} ${invalid ? styles.inputInvalid : ''}`}
        aria-invalid={invalid || undefined}
      />
      {invalid && hint && <span className={styles.fieldError}>{hint}</span>}
    </div>
  );
});

const AddressCard = memo(function AddressCard({
  address,
  selected,
  onSelect,
}: {
  address: Address;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(address.id)}
      className={`${styles.addrCard} ${selected ? styles.addrSelected : ''}`}
      aria-pressed={selected}
    >
      <span className={styles.addrTop}>
        <strong className={styles.addrName}>
          {address.fullName}
          {address.isDefault && <span className={styles.defaultTag}>Default</span>}
        </strong>
        {selected && (
          <span className={styles.selectedChip}>
            <CheckIcon fontSize="inherit" /> Selected
          </span>
        )}
      </span>
      <span className={styles.addrBody}>
        {address.flatBuilding}, {address.streetArea}
        {address.landmark ? `, Near ${address.landmark}` : ''}
        <br />
        {address.city}, {address.state} — <strong>{address.pinCode}</strong>
      </span>
      <span className={styles.addrPhone}>
        <PhoneIphoneIcon fontSize="inherit" /> +91 {address.phone}
      </span>
    </button>
  );
});

const OrderItemRow = memo(function OrderItemRow({ item }: { item: CheckoutItem }) {
  return (
    <div className={styles.summaryItem}>
      <img
        src={item.image || FALLBACK_IMAGE}
        alt={item.name}
        className={styles.itemImg}
        width={60}
        height={60}
        loading="lazy"
        decoding="async"
        onError={(e) => {
          const t = e.currentTarget;
          if (!t.src.endsWith(FALLBACK_IMAGE)) t.src = FALLBACK_IMAGE;
        }}
      />
      <div className={styles.itemMeta}>
        <div className={styles.itemName}>{item.name}</div>
        <div className={styles.itemDetails}>
          Qty: {item.quantity || 1}
          {item.wristSize ? ` · ${item.wristSize}` : ''}
          {item.tier ? ` · ${item.tier.toUpperCase()}` : ''}
          {item.ritual ? ' · Handmade Customisation' : ''}
          {item.color ? ` · ${item.color}` : ''}
          {item.giftWrap ? ' · Gift Wrapped' : ''}
        </div>
      </div>
      <div className={styles.itemPrice}>{formatINR(getItemUnitPrice(item) * getQty(item))}</div>
    </div>
  );
});

/* ---------- Main content ---------- */
function CheckoutContent() {
  const router = useRouter();

  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [source, setSource] = useState<'cart' | 'buy_now'>('buy_now');
  const [loaded, setLoaded] = useState(false);

  // Auth & discount popup
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [couponOffer, setCouponOffer] = useState<{ code: string; discountPct: number } | null>(null);

  // Shipping config from Admin
  const [shippingConfig, setShippingConfig] = useState({
    freeShippingThreshold: 999,
    flatRate: 79,
    codEnabled: true,
    codFee: 49,
  });

  // Coupon state
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Customer + address (single object: one state, one update path)
  const [form, setForm] = useState<FormState>(INITIAL_FORM);

  // Saved addresses
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [saveToAccountProfile, setSaveToAccountProfile] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressSavedSuccess, setAddressSavedSuccess] = useState(false);

  // Payment
  const paymentMethod = 'RAZORPAY';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bannerRef = useRef<HTMLDivElement>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setField = useCallback((key: FieldKey, value: string) => {
    setForm((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
  }, []);

  const patchForm = useCallback((patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyAddressToForm = useCallback(
    (a: Address) => {
      patchForm({
        flatBuilding: a.flatBuilding || '',
        streetArea: a.streetArea || '',
        landmark: a.landmark || '',
        city: a.city || '',
        state: a.state || DEFAULT_STATE,
        pinCode: a.pinCode || '',
      });
    },
    [patchForm]
  );

  // Bring errors into view (the banner sits at the top, the pay button at the bottom)
  useEffect(() => {
    if (errorMsg) bannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [errorMsg]);

  useEffect(() => {
    return () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initCheckout() {
      // 1. Clean legacy query URL if someone navigated with ?productId=...
      if (window.location.search) {
        const params = new URLSearchParams(window.location.search);
        const qProductId = params.get('productId');
        const qQty = parseInt(params.get('quantity') || '1', 10) || 1;
        const qWrist = params.get('wristSize') || DEFAULT_WRIST;
        const qTier = params.get('tier') || 'root';
        const qRitual = params.get('ritual') === '1';
        const qPin = params.get('pinCode') || '';

        if (qPin) patchForm({ pinCode: qPin });

        if (qProductId) {
          try {
            const res = await fetch(`/api/admin/products/${qProductId}`);
            const data = await res.json();
            if (cancelled) return;
            if (data.product) {
              const p = data.product;
              const tierBase =
                qTier === 'divine' && p.divinePrice
                  ? p.divinePrice
                  : qTier === 'aura' && p.auraPrice
                    ? p.auraPrice
                    : p.rootPrice || p.price;
              const ritualAdd = qRitual ? p.energyRitualPrice ?? 150 : 0;
              const legacyItem: CheckoutItem = {
                productId: p.id,
                name: p.name,
                slug: p.slug,
                sku: p.sku,
                image: p.primaryImage,
                quantity: qQty,
                unitPrice: tierBase + ritualAdd,
                wristSize: qWrist,
                tier: qTier,
                ritual: qRitual,
              };
              setItems([legacyItem]);
              setSource('buy_now');
              localStorage.setItem(
                'ditvi-crochet_checkout_session',
                JSON.stringify({ source: 'buy_now', items: [legacyItem], pinCode: qPin })
              );
            }
          } catch {
            // Ignore
          }
        }
        window.history.replaceState(null, '', '/checkout');
      } else {
        // Load from ditvi-crochet_checkout_session or fallback to ditvi-crochet_cart
        try {
          const sessionRaw = localStorage.getItem('ditvi-crochet_checkout_session');
          if (sessionRaw) {
            const parsed = JSON.parse(sessionRaw);
            if (Array.isArray(parsed.items) && parsed.items.length > 0) {
              setItems(parsed.items);
              setSource(parsed.source === 'cart' ? 'cart' : 'buy_now');
              if (parsed.pinCode) patchForm({ pinCode: parsed.pinCode });
            }
          } else {
            const cartRaw = JSON.parse(localStorage.getItem('ditvi-crochet_cart') || '[]');
            if (Array.isArray(cartRaw) && cartRaw.length > 0) {
              setItems(cartRaw);
              setSource('cart');
            }
          }
        } catch {
          // Ignore
        }
      }

      if (cancelled) return;
      setLoaded(true);

      // 2. Shipping settings & active coupon offer (run in parallel with the auth check)
      fetch('/api/admin/settings/shipping')
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled && d.config) {
            setShippingConfig({
              freeShippingThreshold: d.config.freeShippingThreshold ?? 999,
              flatRate: d.config.flatRate ?? 79,
              codEnabled: d.config.codEnabled ?? true,
              codFee: d.config.codFee ?? 49,
            });
          }
        })
        .catch(() => { });

      fetch('/api/coupons/validate')
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled && d.offer) setCouponOffer(d.offer);
        })
        .catch(() => { });

      // 3. Check user login status
      try {
        const meRes = await fetch('/api/auth/me');
        const meData = await meRes.json();
        if (cancelled) return;

        if (meData.user) {
          setUser(meData.user);
          patchForm({
            name: meData.user.name || '',
            email: meData.user.email || '',
            phone: meData.user.phone || '',
          });

          const accountRes = await fetch('/api/account');
          const accountData = await accountRes.json();
          if (cancelled) return;

          if (accountRes.ok && Array.isArray(accountData.user?.addresses)) {
            const addresses: Address[] = accountData.user.addresses;
            setSavedAddresses(addresses);
            const defaultAddress = addresses.find((item) => item.isDefault) || addresses[0];
            if (defaultAddress) {
              setSelectedAddressId(defaultAddress.id);
              patchForm({
                name: defaultAddress.fullName || meData.user.name || '',
                phone: defaultAddress.phone || meData.user.phone || '',
              });
              applyAddressToForm(defaultAddress);
            }
          }
        } else {
          // Not logged in — redirect to login with return URL
          router.push('/login?redirect=/checkout');
          return;
        }
      } catch {
        if (!cancelled) router.push('/login?redirect=/checkout');
        return;
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    }

    void initCheckout();

    return () => {
      cancelled = true;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    };
  }, []);

  const rawSubtotal = useMemo(
    () => items.reduce((sum, it) => sum + getItemUnitPrice(it) * getQty(it), 0),
    [items]
  );

  async function validateAndApplyCoupon(codeToApply: string) {
    const clean = codeToApply.trim().toUpperCase();
    if (!clean) return;
    setCouponMsg(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean, subtotal: rawSubtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponMsg({ ok: false, text: data.error || 'Invalid coupon code' });
        return;
      }
      setCoupon(data.coupon.code);
      setAppliedCode(data.coupon.code);
      setDiscount(data.discountAmount);
      setCouponApplied(true);
      setCouponMsg({
        ok: true,
        text: `${data.coupon.code} applied (${data.coupon.discountPct}% OFF)!`,
      });
    } catch {
      setCouponMsg({ ok: false, text: 'Could not validate coupon right now' });
    }
  }

  // Auto-apply welcome coupon after registration
  useEffect(() => {
    if (!loaded || rawSubtotal <= 0) return;
    const autoCode = sessionStorage.getItem('ditvi-crochet_auto_coupon');
    if (autoCode && !couponApplied) {
      sessionStorage.removeItem('ditvi-crochet_auto_coupon');
      validateAndApplyCoupon(autoCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, rawSubtotal]);

  const subtotalAfterDiscount = Math.max(0, rawSubtotal - discount);
  const calc = useMemo(
    () =>
      calculateShippingAndTax({
        subtotal: subtotalAfterDiscount,
        paymentMethod,
        flatRate: shippingConfig.flatRate,
        freeShippingThreshold: shippingConfig.freeShippingThreshold,
        codFee: shippingConfig.codFee,
      }),
    [subtotalAfterDiscount, shippingConfig, paymentMethod]
  );

  // Live validity (drives the step checkmarks and inline hints)
  const phoneInvalid = form.phone.length === 10 && !isValidIndianMobile(form.phone);
  const pinInvalid = form.pinCode.length === 6 && !isValidIndianPinCode(form.pinCode);
  const contactOk = Boolean(form.name && form.email && isValidIndianMobile(form.phone));
  const addressOk = Boolean(
    form.flatBuilding &&
    form.streetArea &&
    form.city &&
    form.state &&
    isValidIndianPinCode(form.pinCode)
  );
  const showAddressForm = !selectedAddressId || isAddingNewAddress || savedAddresses.length === 0;

  function clearAfterOrder() {
    try {
      localStorage.removeItem('ditvi-crochet_checkout_session');
      if (source === 'cart') {
        clearCart(true);
      }
    } catch {
      // Ignore
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg('Please sign in or create an account to complete your order.');
      router.push('/login?redirect=/checkout');
      return;
    }

    if (items.length === 0) {
      setErrorMsg('Your checkout session is empty.');
      return;
    }

    const { name, email, phone, flatBuilding, streetArea, landmark, city, state, pinCode } = form;

    if (!name || !email || !phone) {
      setErrorMsg('Please provide full name, email, and Indian mobile number.');
      return;
    }

    if (!isValidIndianMobile(phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number (+91).');
      return;
    }

    if (!isValidIndianPinCode(pinCode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    if (!flatBuilding || !streetArea || !city || !state) {
      setErrorMsg('Please enter complete delivery address details.');
      return;
    }

    setIsSubmitting(true);

    try {
      // If user opted to save this newly entered address to profile, save it in background
      if (user && saveToAccountProfile && (!selectedAddressId || isAddingNewAddress)) {
        fetch('/api/account/addresses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: name,
            phone,
            flatBuilding,
            streetArea,
            landmark,
            city,
            state,
            pinCode,
            isDefault: savedAddresses.length === 0,
          }),
        }).catch(() => { });
      }

      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          flatBuilding,
          streetArea,
          landmark,
          city,
          state,
          pinCode,
          paymentMethod,
          couponCode: couponApplied ? appliedCode : null,
          items: items.map((it) => ({
            productId: getItemId(it),
            quantity: getQty(it),
            wristSize: it.wristSize || DEFAULT_WRIST,
            tier: it.tier || 'root',
            ritual: Boolean(it.ritual),
            giftWrap: Boolean(it.giftWrap),
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Order creation failed');
      }

      const order = data.order;

      if (paymentMethod === 'RAZORPAY') {
        const razorpayKey = data.razorpay?.key || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        const RazorpayCtorRef = (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;

        if (
          RazorpayCtorRef &&
          razorpayKey &&
          data.razorpay?.orderId &&
          !data.razorpay.orderId.startsWith('order_sim_')
        ) {
          // Razorpay needs a real color value (it cannot resolve CSS variables)
          const themeColor =
            getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() ||
            '#A65D45';

          const options = {
            key: razorpayKey,
            amount: data.razorpay.amount,
            currency: 'INR',
            name: 'Ditvi Crochet',
            description: data.razorpay.description || 'Handmade Crochet Products',
            image: FALLBACK_IMAGE,
            order_id: data.razorpay.orderId,
            prefill: { name, email, contact: phone },
            notes: { orderId: order.id, orderNumber: order.orderNumber },
            theme: { color: themeColor },
            handler: async function (response: any) {
              try {
                const verifyRes = await fetch('/api/orders/verify-payment', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    orderId: order.id,
                    razorpayOrderId: response.razorpay_order_id || data.razorpay.orderId,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  }),
                });
                if (!verifyRes.ok) {
                  const vData = await verifyRes.json();
                  throw new Error(vData.error || 'Payment verification failed');
                }
                trackConversion('checkout_completed', { orderNumber: order.orderNumber, paymentMethod: 'RAZORPAY' }, `checkout:${order.orderNumber}:razorpay`);
                clearAfterOrder();
                router.push(`/order-confirmed?orderNumber=${order.orderNumber}`);
              } catch (verifyErr: any) {
                setErrorMsg(verifyErr.message || 'Payment verification failed');
                setIsSubmitting(false);
              }
            },
            modal: {
              ondismiss: async function () {
                setIsSubmitting(false);
                setErrorMsg('Payment was cancelled. You can retry checkout anytime.');
                try {
                  await fetch('/api/orders/cancel', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ orderId: order.id, reason: 'User dismissed Razorpay payment' }),
                  });
                } catch {
                  // ignore
                }
              },
            },
          };

          const rzpInstance = new RazorpayCtorRef(options);
          rzpInstance.on('payment.failed', function (failResp: any) {
            setErrorMsg(failResp.error?.description || 'Payment failed. Please try again.');
            setIsSubmitting(false);
          });
          rzpInstance.open();
        } else {
          const verifyRes = await fetch('/api/orders/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: order.id,
              razorpayOrderId: data.razorpay.orderId,
              razorpayPaymentId: `pay_sim_${Date.now()}`,
              razorpaySignature: 'simulated_valid_signature',
            }),
          });
          if (!verifyRes.ok) {
            const vData = await verifyRes.json();
            throw new Error(vData.error || 'Payment verification failed');
          }
          trackConversion('checkout_completed', { orderNumber: order.orderNumber, paymentMethod: 'RAZORPAY' }, `checkout:${order.orderNumber}:razorpay`);
          clearAfterOrder();
          router.push(`/order-confirmed?orderNumber=${order.orderNumber}`);
        }
      } else {
        trackConversion('checkout_completed', { orderNumber: order.orderNumber, paymentMethod: 'COD' }, `checkout:${order.orderNumber}:cod`);
        clearAfterOrder();
        router.push(`/order-confirmed?orderNumber=${order.orderNumber}&cod=true`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong while placing your order.');
      setIsSubmitting(false);
    }
  }

  // Stable so memoized AddressCards don't re-render while typing
  const selectSavedAddress = useCallback(
    (addressId: string) => {
      const selected = savedAddresses.find((item) => item.id === addressId);
      if (!selected) return;
      setSelectedAddressId(addressId);
      setIsAddingNewAddress(false);
      if (selected.fullName) patchForm({ name: selected.fullName });
      if (selected.phone) patchForm({ phone: selected.phone });
      applyAddressToForm(selected);
    },
    [savedAddresses, patchForm, applyAddressToForm]
  );

  function handleAddNewAddress() {
    setSelectedAddressId('');
    setIsAddingNewAddress(true);
    setAddressSavedSuccess(false);
    patchForm(EMPTY_ADDRESS);
  }

  async function handleSaveAddressDirectly() {
    setErrorMsg(null);
    const { name, phone, flatBuilding, streetArea, landmark, city, state, pinCode } = form;

    if (!name || !phone) {
      setErrorMsg('Please enter your full name and 10-digit mobile number.');
      return;
    }
    if (!isValidIndianMobile(phone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!isValidIndianPinCode(pinCode)) {
      setErrorMsg('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (!flatBuilding || !streetArea || !city || !state) {
      setErrorMsg('Please fill in Flat/House No., Street/Area, City, and State.');
      return;
    }

    setSavingAddress(true);
    try {
      const res = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name,
          phone,
          flatBuilding,
          streetArea,
          landmark,
          city,
          state,
          pinCode,
          isDefault: savedAddresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save address to profile');
      }

      const newAddress: Address = data.address;
      setSavedAddresses((prev) => [newAddress, ...prev.filter((a) => a.id !== newAddress.id)]);
      setSelectedAddressId(newAddress.id);
      setIsAddingNewAddress(false);
      setAddressSavedSuccess(true);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setAddressSavedSuccess(false), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not save address to your account profile.');
    } finally {
      setSavingAddress(false);
    }
  }

  const ready = loaded && authChecked;

  return (
    <div className={styles.pageWrap}>
      <BackgroundArt />

      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <div className={styles.topBar}>
          <Link href="/cart" className={styles.backLink}>
            <ArrowBackIcon fontSize="inherit" />
            <span>Back to Cart</span>
          </Link>
          <span className={styles.secureBadge}>
            <ShieldOutlinedIcon fontSize="inherit" />
            <span>100% Encrypted Checkout</span>
          </span>
        </div>

        <header className={styles.hero}>
          <div className={styles.heroText}>
            <h1 className={styles.pageTitle}>Secure Crochet Checkout</h1>
            <p className={styles.pageSub}>
              Complete your order and arrange handmade crochet delivery across India.
            </p>
          </div>
          <ol className={styles.steps} aria-label="Checkout progress">
            <li className={`${styles.step} ${styles.stepPast}`}>
              <span>
                <CheckIcon fontSize="inherit" />
              </span>
              Cart
            </li>
            <li className={`${styles.step} ${styles.stepActive}`}>
              <span>2</span>
              Checkout
            </li>
            <li className={styles.step}>
              <span>3</span>
              Done
            </li>
          </ol>
        </header>

        {!ready ? (
          <CheckoutSkeleton />
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <ShoppingBagIcon className={styles.emptyIcon} />
            <h2 className={styles.emptyTitle}>No Items Selected for Checkout</h2>
            <p className={styles.emptyText}>
              Explore our handmade crochet keychains, flowers, bookmarks, hair accessories and gifts, then add items to your cart.
            </p>
            <Link href="/shop" className={styles.btnPrimary}>
              Browse Crochet Collection
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div ref={bannerRef} className={styles.errorBanner} role="alert">
                <ErrorOutlinedIcon className={styles.errorIcon} />
                <span className={styles.errorText}>{errorMsg}</span>
                <button
                  type="button"
                  className={styles.errorClose}
                  onClick={() => setErrorMsg(null)}
                  aria-label="Dismiss message"
                >
                  <CloseIcon fontSize="inherit" />
                </button>
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className={styles.grid}>
              {/* Left Column */}
              <div className={styles.leftCol}>
                {/* Step 1: Account Verification */}
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.stepTitle}>
                      <StepBadge n={1} done={Boolean(user)} />
                      <span>Account Verification</span>
                    </h2>
                    {user && (
                      <span className={styles.verifiedChip}>
                        <VerifiedUserOutlinedIcon fontSize="inherit" /> Verified
                      </span>
                    )}
                  </div>

                  {user ? (
                    <div className={styles.signedInStrip}>
                      <div className={styles.signedInInfo}>
                        <VerifiedUserOutlinedIcon fontSize="inherit" />
                        <span>
                          Signed in as <strong>{user.name}</strong> ({user.email})
                        </span>
                      </div>
                      <Link href="/login" className={styles.switchLink}>
                        Switch Account
                      </Link>
                    </div>
                  ) : (
                    <div className={styles.authGateBox}>
                      <div className={styles.authGateRow}>
                        <div>
                          <p className={styles.authGateTitle}>
                            {couponOffer
                              ? `Create Your Account & Get ${couponOffer.discountPct}% Discount (${couponOffer.code})`
                              : 'Sign In or Create Your Ditvi Crochet Account'}
                          </p>
                          <p className={styles.authGateDesc}>
                            Please sign in or register to track your order and unlock member discounts.
                          </p>
                        </div>
                        <div className={styles.authBtnGroup}>
                          <button
                            type="button"
                            className={styles.btnPrimary}
                            onClick={() => router.push('/login?redirect=/checkout&tab=register')}
                          >
                            <AutoAwesomeIcon fontSize="inherit" />
                            <span>
                              {couponOffer ? `Register (${couponOffer.discountPct}% Off)` : 'Create Account'}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={styles.btnOutline}
                            onClick={() => router.push('/login?redirect=/checkout')}
                          >
                            <LockOutlinedIcon fontSize="inherit" />
                            <span>Sign In</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Step 2: Contact & Delivery Address */}
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.stepTitle}>
                      <StepBadge n={2} done={contactOk && addressOk} />
                      <span>Contact &amp; Delivery Address</span>
                    </h2>
                    {savedAddresses.length > 0 && selectedAddressId && !isAddingNewAddress && (
                      <button type="button" onClick={handleAddNewAddress} className={styles.btnGhost}>
                        <AddIcon fontSize="inherit" />
                        <span>Add New Address</span>
                      </button>
                    )}
                  </div>

                  <div className={`${styles.formGrid2} ${styles.mb14}`}>
                    <Field
                      id="name"
                      label="Full Name *"
                      value={form.name}
                      onChange={setField}
                      required
                      placeholder="e.g. Priya Sharma"
                      autoComplete="name"
                    />
                    <Field
                      id="phone"
                      label="Indian Mobile Number (+91) *"
                      value={form.phone}
                      onChange={setField}
                      type="tel"
                      required
                      numeric
                      maxLength={10}
                      placeholder="10-digit mobile"
                      autoComplete="tel-national"
                      invalid={phoneInvalid}
                      hint="Enter a valid Indian mobile number"
                    />
                  </div>

                  <div className={styles.mb18}>
                    <Field
                      id="email"
                      label="Email Address *"
                      value={form.email}
                      onChange={setField}
                      type="email"
                      required
                      placeholder="priya@example.com"
                      autoComplete="email"
                    />
                  </div>

                  {/* Saved addresses */}
                  {savedAddresses.length > 0 && (
                    <div className={styles.mb18}>
                      <div className={styles.addrHeaderRow}>
                        <span className={styles.addrHeading}>Select Delivery Address</span>
                        <Link href="/account" className={styles.switchLink}>
                          Manage addresses
                        </Link>
                      </div>

                      <div className={styles.addrGrid}>
                        {savedAddresses.map((address) => (
                          <AddressCard
                            key={address.id}
                            address={address}
                            selected={selectedAddressId === address.id && !isAddingNewAddress}
                            onSelect={selectSavedAddress}
                          />
                        ))}
                      </div>

                      {isAddingNewAddress && (
                        <div className={styles.addingRow}>
                          <span className={styles.addingText}>Entering New Delivery Address:</span>
                          <button
                            type="button"
                            className={styles.linkBtn}
                            onClick={() => {
                              if (savedAddresses.length > 0) selectSavedAddress(savedAddresses[0].id);
                            }}
                          >
                            Use Saved Address Instead
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Address inputs: only when adding new or none saved */}
                  {showAddressForm && (
                    <div className={savedAddresses.length > 0 ? styles.newAddrPanel : undefined}>
                      {savedAddresses.length > 0 && <p className={styles.newAddrTitle}>New Address Details</p>}

                      <div className={`${styles.formGrid2} ${styles.mb14}`}>
                        <Field
                          id="flatBuilding"
                          label="Flat / House No. / Building *"
                          value={form.flatBuilding}
                          onChange={setField}
                          required
                          placeholder="e.g. 402, Lotus Residency"
                          autoComplete="address-line1"
                        />
                        <Field
                          id="streetArea"
                          label="Street / Area / Locality *"
                          value={form.streetArea}
                          onChange={setField}
                          required
                          placeholder="e.g. MG Road, Indiranagar"
                          autoComplete="address-line2"
                        />
                      </div>

                      <div className={styles.mb14}>
                        <Field
                          id="landmark"
                          label="Landmark (Optional)"
                          value={form.landmark}
                          onChange={setField}
                          placeholder="Near Temple / Metro Station"
                        />
                      </div>

                      <div className={styles.formGrid3}>
                        <Field
                          id="city"
                          label="City *"
                          value={form.city}
                          onChange={setField}
                          required
                          placeholder="e.g. Bengaluru"
                          autoComplete="address-level2"
                        />
                        <div className={styles.field}>
                          <label htmlFor="co-state" className={styles.label}>
                            State / UT *
                          </label>
                          <select
                            id="co-state"
                            value={form.state}
                            onChange={(e) => setField('state', e.target.value)}
                            className={styles.select}
                          >
                            {INDIAN_STATES_AND_UTS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Field
                          id="pinCode"
                          label="PIN Code *"
                          value={form.pinCode}
                          onChange={setField}
                          required
                          numeric
                          maxLength={6}
                          placeholder="6-digit PIN"
                          autoComplete="postal-code"
                          invalid={pinInvalid}
                          hint="Enter a valid 6-digit PIN"
                        />
                      </div>

                      {user && (
                        <div className={styles.saveBox}>
                          <div className={styles.saveRow}>
                            <label className={styles.checkLabel}>
                              <input
                                type="checkbox"
                                checked={saveToAccountProfile}
                                onChange={(e) => setSaveToAccountProfile(e.target.checked)}
                                className={styles.checkbox}
                              />
                              <span>Save this address to my Ditvi Crochet account profile</span>
                            </label>

                            <button
                              type="button"
                              onClick={handleSaveAddressDirectly}
                              disabled={savingAddress}
                              className={styles.saveBtn}
                            >
                              <SaveOutlinedIcon fontSize="inherit" />
                              <span>{savingAddress ? 'Saving...' : 'Save Address Now'}</span>
                            </button>
                          </div>
                          {addressSavedSuccess && (
                            <p className={styles.savedMsg} role="status">
                              <CheckCircleOutlinedIcon fontSize="inherit" />
                              Address saved to your profile and selected for delivery!
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* Step 3: Payment Method */}
                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.stepTitle}>
                      <StepBadge n={3} done={false} />
                      <span>Payment Method</span>
                    </h2>
                  </div>

                  <label className={`${styles.payOption} ${styles.payOptionActive}`}>
                    <div className={styles.payLeft}>
                      <input type="radio" name="paymentMethod" checked readOnly className={styles.radio} />
                      <CreditCardIcon className={styles.payIcon} />
                      <div>
                        <div className={styles.payTitle}>UPI, Cards, NetBanking (Razorpay Secured)</div>
                        <div className={styles.paySub}>
                          Instant confirmation via Google Pay, PhonePe, Paytm, Cards &amp; NetBanking
                        </div>
                      </div>
                    </div>
                    <span className={styles.payTag}>Instant Dispatch</span>
                  </label>
                </section>
              </div>

              {/* Right Column: Order Summary */}
              <aside className={styles.summaryCard}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.stepTitle}>Order Summary</h2>
                  <span className={styles.itemCount}>
                    {items.length} {items.length === 1 ? 'Item' : 'Items'}
                  </span>
                </div>

                <div className={styles.itemsList}>
                  {items.map((item, idx) => (
                    <OrderItemRow key={`${getItemId(item)}-${idx}`} item={item} />
                  ))}
                </div>

                {/* Promotional Coupon */}
                <div className={styles.couponBox}>
                  <label htmlFor="co-coupon" className={styles.label}>
                    <LocalOfferOutlinedIcon fontSize="inherit" /> Promotional Coupon
                    {couponOffer && !couponApplied && (
                      <span className={styles.couponHint}>
                        (Try {couponOffer.code} for {couponOffer.discountPct}% Off)
                      </span>
                    )}
                  </label>
                  <div className={styles.couponRow}>
                    <input
                      id="co-coupon"
                      type="text"
                      placeholder={couponOffer?.code || 'ENTER CODE'}
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                      disabled={couponApplied}
                      className={styles.couponInput}
                    />
                    <button
                      type="button"
                      onClick={() => validateAndApplyCoupon(coupon)}
                      disabled={couponApplied || !coupon.trim()}
                      className={styles.couponBtn}
                    >
                      {couponApplied ? 'Applied' : 'Apply'}
                    </button>
                  </div>
                  {couponMsg && (
                    <div
                      className={couponMsg.ok ? styles.couponMsgOk : styles.couponMsgErr}
                      role="status"
                    >
                      {couponMsg.ok && <CheckCircleOutlinedIcon fontSize="inherit" />}
                      <span>{couponMsg.text}</span>
                    </div>
                  )}
                </div>

                <div className={styles.totalsList}>
                  <div className={styles.totalLine}>
                    <span>Subtotal</span>
                    <span>{formatINR(rawSubtotal)}</span>
                  </div>

                  {discount > 0 && (
                    <div className={`${styles.totalLine} ${styles.discountLine}`}>
                      <span>Coupon Discount ({appliedCode})</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}

                  <div className={styles.totalLine}>
                    <span>Delivery</span>
                    <span>
                      {calc.shippingFee === 0 ? (
                        <span className={styles.freeTag}>FREE</span>
                      ) : (
                        formatINR(calc.shippingFee)
                      )}
                    </span>
                  </div>

                  <div className={styles.grandTotal}>
                    <span>Total Payable</span>
                    <span>{formatINR(calc.total)}</span>
                  </div>
                </div>

                <button type="submit" disabled={isSubmitting} className={styles.placeOrderBtn}>
                  {isSubmitting ? (
                    <>
                      <span className={styles.spinner} aria-hidden="true" />
                      <span>Processing Securely...</span>
                    </>
                  ) : !user ? (
                    <span>Sign In / Register to Place Order</span>
                  ) : (
                    <>
                      <LockOutlinedIcon fontSize="inherit" />
                      <span>Pay Securely ({formatINR(calc.total)})</span>
                    </>
                  )}
                </button>

                <div className={styles.trustFoot}>
                  <div>
                    <LockOutlinedIcon fontSize="inherit" /> 256-bit SSL encrypted · Secure handmade crochet checkout
                  </div>
                  <div>
                    <LocalShippingOutlinedIcon fontSize="inherit" /> Estimated Delivery: 3 – 5 business
                    days across India
                  </div>
                </div>
              </aside>
            </form>
          </>
        )}
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className={styles.loadingFallback}>Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}