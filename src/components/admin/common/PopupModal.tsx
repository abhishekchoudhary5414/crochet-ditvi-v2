'use client';

import { memo, useCallback, useEffect, useId, useRef } from 'react';
import {
  CircleAlert,
  CircleCheck,
  Info,
  Scissors,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import styles from './PopupModal.module.css';

export type PopupType = 'success' | 'error' | 'warning' | 'info' | 'confirm';

export interface PopupState {
  open: boolean;
  type: PopupType;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm?: () => void;
}

interface PopupModalProps {
  popup: PopupState;
  onClose: () => void;
}

/* Hoisted: created once, shared by every popup. */
const TYPE_CONFIG: Record<PopupType, { icon: LucideIcon; badge: string; tagline: string }> = {
  success: { icon: CircleCheck, badge: styles.iconSuccess, tagline: 'Stitched perfectly' },
  error: { icon: CircleAlert, badge: styles.iconError, tagline: 'A stitch slipped' },
  warning: { icon: TriangleAlert, badge: styles.iconWarning, tagline: 'Check your stitches' },
  info: { icon: Info, badge: styles.iconInfo, tagline: 'Good to know' },
  confirm: { icon: TriangleAlert, badge: styles.iconWarning, tagline: 'Before you snip the yarn' },
};

/* Static crochet motifs: renders once per open and never re-renders. */
const CrochetDecor = memo(function CrochetDecor() {
  return (
    <div className={styles.decor} aria-hidden="true">
      {/* Ball of yarn */}
      <svg
        className={`${styles.motif} ${styles.mYarn}`}
        viewBox="0 0 160 160"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <circle cx="60" cy="60" r="48" />
        <path d="M14 48 Q60 78 106 48" />
        <path d="M14 72 Q60 102 106 72" />
        <path d="M32 24 Q72 56 96 30" />
        <path d="M22 96 Q50 70 84 104" />
        <path d="M94 94 C120 120 100 135 150 150" />
      </svg>

      {/* Granny square */}
      <svg
        className={`${styles.motif} ${styles.mGranny}`}
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <rect x="4" y="4" width="112" height="112" rx="12" />
        <rect x="24" y="24" width="72" height="72" rx="8" strokeDasharray="7 6" />
        <rect x="44" y="44" width="32" height="32" rx="5" />
        <circle cx="60" cy="60" r="5" />
      </svg>

      {/* Chain stitches */}
      <svg
        className={`${styles.motif} ${styles.mChain}`}
        viewBox="0 0 240 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <ellipse cx="22" cy="20" rx="22" ry="12" />
        <ellipse cx="58" cy="20" rx="22" ry="12" />
        <ellipse cx="94" cy="20" rx="22" ry="12" />
        <ellipse cx="130" cy="20" rx="22" ry="12" />
        <ellipse cx="166" cy="20" rx="22" ry="12" />
        <ellipse cx="202" cy="20" rx="22" ry="12" />
      </svg>
    </div>
  );
});

/* Mounted only while the popup is open, so closed popups cost nothing. */
function ModalContent({ popup, onClose }: PopupModalProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const messageId = `${uid}-message`;
  const dialogRef = useRef<HTMLDivElement>(null);

  /* Keep the latest onClose without re-running the focus effect when the parent re-renders. */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;

    dialog?.querySelector<HTMLElement>('[data-autofocus]')?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialog) return;

      /* Keep keyboard focus inside the dialog. */
      const buttons = dialog.querySelectorAll<HTMLElement>('button:not([disabled])');
      if (buttons.length === 0) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  const handleBackdrop = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      /* Only a press that starts on the backdrop closes it, so dragging out of the dialog doesn't. */
      if (e.target === e.currentTarget) onClose();
    },
    [onClose],
  );

  const handleConfirm = useCallback(() => {
    const cb = popup.onConfirm;
    onClose();
    if (cb) cb();
  }, [popup.onConfirm, onClose]);

  const isConfirm = popup.type === 'confirm';
  const config = TYPE_CONFIG[popup.type] ?? TYPE_CONFIG.info;
  /* A danger confirmation focuses "Cancel" first so Enter can't delete by accident. */
  const Icon = isConfirm && popup.danger ? Scissors : config.icon;
  const badgeClass = isConfirm && popup.danger ? styles.iconError : config.badge;

  return (
    <div className={styles.backdrop} onMouseDown={handleBackdrop}>
      <div
        ref={dialogRef}
        className={styles.modal}
        role={isConfirm ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <CrochetDecor />
        <div className={styles.topAccent} />

        <div className={styles.header}>
          <div className={styles.titleRow}>
            <div className={`${styles.iconBadge} ${badgeClass}`}>
              <Icon size={20} aria-hidden="true" />
            </div>
            <div className={styles.titleWrap}>
              <h3 id={titleId} className={styles.title}>
                {popup.title}
              </h3>
              <p className={styles.tagline}>{config.tagline}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className={styles.closeBtn} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <p id={messageId} className={styles.message}>
            {popup.message}
          </p>
        </div>

        <div className={styles.footer}>
          {isConfirm ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className={styles.cancelBtn}
                data-autofocus={popup.danger ? '' : undefined}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={`${styles.confirmBtn} ${popup.danger ? styles.confirmDanger : ''}`}
                data-autofocus={popup.danger ? undefined : ''}
              >
                {popup.confirmLabel || 'Yes, continue'}
              </button>
            </>
          ) : (
            <button type="button" onClick={onClose} className={styles.confirmBtn} data-autofocus="">
              Got it
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PopupModal({ popup, onClose }: PopupModalProps) {
  if (!popup.open) return null;
  return <ModalContent popup={popup} onClose={onClose} />;
}