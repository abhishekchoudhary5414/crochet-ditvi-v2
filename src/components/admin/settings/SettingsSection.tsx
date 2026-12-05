'use client';

import React, { memo, useCallback, useId, useMemo, useState } from 'react';
import {
  Banknote,
  Gift,
  IndianRupee,
  Loader2,
  Lock,
  Percent,
  Receipt,
  Save,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { formatINR } from '@/lib/india-localization';
import styles from './SettingsSection.module.css';

/* ---------- types ---------- */

interface ShippingConfig {
  freeShippingThreshold: number;
  flatRate: number;
  codEnabled: boolean;
  codFee: number;
  gstPercentage: number;
  serviceablePinCodes: string;
}

interface SettingsSectionProps {
  shippingConfig: ShippingConfig;
  setShippingConfig: React.Dispatch<React.SetStateAction<any>>;
  savingSettings: boolean;
  onSave: () => void;
}

type NumberKey = 'freeShippingThreshold' | 'flatRate' | 'codFee' | 'gstPercentage';
type PayMethod = 'prepaid' | 'cod';

/* ---------- small pieces ---------- */

const SaveButton = memo(function SaveButton({ saving, onSave }: { saving: boolean; onSave: () => void }) {
  return (
    <button type="button" onClick={onSave} disabled={saving} className={styles.saveBtn}>
      {saving ? <Loader2 size={18} className={styles.spin} aria-hidden="true" /> : <Save size={18} aria-hidden="true" />}
      <span>{saving ? 'Saving...' : 'Save settings'}</span>
    </button>
  );
});

interface CardProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const SettingsCard = memo(function SettingsCard({ icon: Icon, title, subtitle, children }: CardProps) {
  return (
    <section className={styles.card}>
      <header className={styles.cardHeader}>
        <span className={styles.cardIcon}>
          <Icon size={22} aria-hidden="true" />
        </span>
        <div className={styles.cardHeadText}>
          <h3 className={styles.cardTitle}>{title}</h3>
          <p className={styles.cardSubtitle}>{subtitle}</p>
        </div>
      </header>
      <div className={styles.cardBody}>{children}</div>
    </section>
  );
});

interface NumberFieldProps {
  name: NumberKey;
  label: string;
  value: number;
  onChange: (name: NumberKey, value: number) => void;
  icon: LucideIcon;
  hint: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}

const NumberField = memo(function NumberField({ name, label, value, onChange, icon: Icon, hint, min = 0, max, disabled }: NumberFieldProps) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <Icon className={styles.inputIcon} size={18} aria-hidden="true" />
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(name, parseFloat(e.target.value) || 0)}
          className={styles.input}
        />
      </div>
      <p className={styles.hint}>{hint}</p>
    </div>
  );
});

/* ---------- live checkout preview ---------- */

interface PreviewProps {
  config: ShippingConfig;
}

const CheckoutPreview = memo(function CheckoutPreview({ config }: PreviewProps) {
  const { freeShippingThreshold, flatRate, codEnabled, codFee, gstPercentage } = config;
  const sliderId = useId();
  const [basket, setBasket] = useState(1200);
  const [pay, setPay] = useState<PayMethod>('prepaid');

  const max = Math.max(5000, Math.ceil((freeShippingThreshold * 2) / 500) * 500);

  const calc = useMemo(() => {
    const cart = Math.min(basket, max);
    const free = cart >= freeShippingThreshold;
    const shipping = free ? 0 : flatRate;
    const cod = pay === 'cod' && codEnabled ? codFee : 0;
    const gst = (cart * gstPercentage) / (100 + gstPercentage);
    const progress = freeShippingThreshold > 0 ? Math.min(100, (cart / freeShippingThreshold) * 100) : 100;
    return { cart, free, shipping, cod, gst, progress, total: cart + shipping + cod };
  }, [basket, max, freeShippingThreshold, flatRate, codEnabled, codFee, gstPercentage, pay]);

  const activePay: PayMethod = codEnabled ? pay : 'prepaid';

  return (
    <aside className={styles.preview} aria-label="Checkout preview">
      <header className={styles.previewHead}>
        <span className={styles.previewIcon}>
          <ShoppingBag size={20} aria-hidden="true" />
        </span>
        <div>
          <h3 className={styles.previewTitle}>Checkout preview</h3>
          <p className={styles.previewSub}>See what a customer pays with these settings.</p>
        </div>
      </header>

      <div className={styles.sliderBlock}>
        <div className={styles.sliderTop}>
          <label className={styles.label} htmlFor={sliderId}>
            Sample basket of crochet pieces
          </label>
          <span className={styles.sliderValue}>{formatINR(calc.cart)}</span>
        </div>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={max}
          step={50}
          value={calc.cart}
          onChange={(e) => setBasket(Number(e.target.value))}
          className={styles.slider}
        />
      </div>

      <div className={styles.progressBlock}>
        <svg className={styles.progress} viewBox="0 0 100 3" preserveAspectRatio="none" role="img" aria-label={`${Math.round(calc.progress)}% of the way to free shipping`}>
          <rect className={styles.progressTrack} x={0} y={0} width={100} height={3} />
          <rect className={`${styles.progressFill} ${calc.free ? styles.progressDone : ''}`} x={0} y={0} width={calc.progress} height={3} />
        </svg>
        <p className={`${styles.progressText} ${calc.free ? styles.progressTextDone : ''}`}>
          <Gift size={16} aria-hidden="true" />
          {calc.free ? 'Free shipping unlocked' : `Add ${formatINR(freeShippingThreshold - calc.cart)} more for free shipping`}
        </p>
      </div>

      <div className={styles.payToggle} role="group" aria-label="Payment method">
        <button type="button" className={`${styles.payBtn} ${activePay === 'prepaid' ? styles.payActive : ''}`} aria-pressed={activePay === 'prepaid'} onClick={() => setPay('prepaid')}>
          Pay online
        </button>
        <button
          type="button"
          className={`${styles.payBtn} ${activePay === 'cod' ? styles.payActive : ''}`}
          aria-pressed={activePay === 'cod'}
          disabled={!codEnabled}
          onClick={() => setPay('cod')}
        >
          Cash on delivery
        </button>
      </div>

      <dl className={styles.bill}>
        <div className={styles.billRow}>
          <dt>Basket</dt>
          <dd>{formatINR(calc.cart)}</dd>
        </div>
        <div className={styles.billRow}>
          <dt>Shipping</dt>
          <dd className={calc.free ? styles.billFree : undefined}>{calc.free ? 'Free' : formatINR(calc.shipping)}</dd>
        </div>
        {activePay === 'cod' && (
          <div className={styles.billRow}>
            <dt>Cash on delivery fee</dt>
            <dd>{formatINR(calc.cod)}</dd>
          </div>
        )}
        <div className={`${styles.billRow} ${styles.billNote}`}>
          <dt>GST included in basket ({gstPercentage}%)</dt>
          <dd>{formatINR(calc.gst)}</dd>
        </div>
        <div className={`${styles.billRow} ${styles.billTotal}`}>
          <dt>Customer pays</dt>
          <dd>{formatINR(calc.total)}</dd>
        </div>
      </dl>
    </aside>
  );
});

/* ---------- main component ---------- */

export default function SettingsSection({ shippingConfig, setShippingConfig, savingSettings, onSave }: SettingsSectionProps) {
  const handleNumber = useCallback(
    (name: NumberKey, value: number) => setShippingConfig((prev: ShippingConfig) => ({ ...prev, [name]: value })),
    [setShippingConfig]
  );

  const toggleCod = useCallback(
    () => setShippingConfig((prev: ShippingConfig) => ({ ...prev, codEnabled: !prev.codEnabled })),
    [setShippingConfig]
  );

  const { freeShippingThreshold, flatRate, codEnabled, codFee, gstPercentage } = shippingConfig;
  const codLabelId = useId();

  return (
    <div className={styles.container}>
      <header className={styles.banner}>
        <div className={styles.bannerText}>
          <span className={styles.tagline}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            Ditvi Crochet shop settings
          </span>
          <h2 className={styles.title}>Shipping and tax</h2>
          <p className={styles.subtitle}>
            Set delivery charges for your handmade orders, decide when shipping is free, and choose how GST and cash on delivery work.
          </p>
        </div>
        <div className={styles.bannerAction}>
          <SaveButton saving={savingSettings} onSave={onSave} />
        </div>
      </header>

      <div className={styles.body}>
        <div className={styles.cards}>
          <SettingsCard icon={Truck} title="Delivery" subtitle="What customers pay to receive their order">
            <NumberField
              name="freeShippingThreshold"
              label="Free shipping above"
              value={freeShippingThreshold}
              onChange={handleNumber}
              icon={IndianRupee}
              hint="Baskets at or above this amount ship free. Set 0 to always ship free."
            />
            <NumberField
              name="flatRate"
              label="Standard shipping charge"
              value={flatRate}
              onChange={handleNumber}
              icon={IndianRupee}
              hint="Charged on smaller baskets, anywhere in India."
            />
          </SettingsCard>

          <SettingsCard icon={Receipt} title="GST" subtitle="Tax shown on your handmade products">
            <NumberField
              name="gstPercentage"
              label="GST rate"
              value={gstPercentage}
              onChange={handleNumber}
              icon={Percent}
              max={28}
              hint="Product prices include this GST. Confirm the right rate for your items with your accountant."
            />
            <div className={styles.field}>
              <span className={styles.label}>Invoice currency</span>
              <div className={styles.lockedBox}>
                <Lock size={16} aria-hidden="true" />
                <span>INR (₹), Indian rupee</span>
              </div>
            </div>
          </SettingsCard>

          <SettingsCard icon={Banknote} title="Cash on delivery" subtitle="Let customers pay when the parcel arrives">
            <div className={styles.switchRow}>
              <div className={styles.switchText}>
                <span id={codLabelId} className={styles.switchTitle}>
                  Accept cash on delivery
                </span>
                <span className={styles.switchSub}>{codEnabled ? 'Customers can choose it at checkout.' : 'Customers must pay online.'}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={codEnabled}
                aria-labelledby={codLabelId}
                onClick={toggleCod}
                className={`${styles.switch} ${codEnabled ? styles.switchOn : ''}`}
              >
                <span className={styles.switchThumb} />
              </button>
            </div>
            <NumberField
              name="codFee"
              label="Cash on delivery fee"
              value={codFee}
              onChange={handleNumber}
              icon={IndianRupee}
              disabled={!codEnabled}
              hint="Extra charge to cover courier cash handling and order verification."
            />
          </SettingsCard>
        </div>

        <CheckoutPreview config={shippingConfig} />
      </div>

      <div className={styles.mobileSave}>
        <SaveButton saving={savingSettings} onSave={onSave} />
      </div>
    </div>
  );
}