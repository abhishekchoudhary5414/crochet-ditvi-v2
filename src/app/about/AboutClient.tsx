'use client';

import React, { useCallback, useState } from 'react';
import {
  ArrowRight,
  Flower2,
  Heart,
  MessageCircle,
  PackageCheck,
  Palette,
  Scissors,
  ShoppingBag,
  LayoutGrid,
} from 'lucide-react';
import styles from './About.module.css';

/* ------------------------------------------------------------------ */
/* Data (module-level so it is created once, not on every render)      */
/* ------------------------------------------------------------------ */

const SHADES = [
  { id: 'terracotta', label: 'Terracotta', tint: styles.tintPrimary, swatch: styles.swatchPrimary },
  { id: 'natural', label: 'Natural yarn', tint: styles.tintSecondary, swatch: styles.swatchSecondary },
  { id: 'sage', label: 'Sage', tint: styles.tintSuccess, swatch: styles.swatchSuccess },
  { id: 'sky', label: 'Sky', tint: styles.tintInfo, swatch: styles.swatchInfo },
  { id: 'marigold', label: 'Marigold', tint: styles.tintWarning, swatch: styles.swatchWarning },
  { id: 'rose', label: 'Rose', tint: styles.tintDanger, swatch: styles.swatchDanger },
] as const;

const SHAPES = [
  { id: 'flower', label: 'Flower', Icon: Flower2 },
  { id: 'heart', label: 'Heart', Icon: Heart },
  { id: 'square', label: 'Granny square', Icon: LayoutGrid },
] as const;

const STEPS = [
  {
    title: 'Choose the piece',
    Icon: ShoppingBag,
    desc: 'Pick a ready-made keychain, bookmark, flower, toy, bag or gift from the Ditvi Crochet catalogue.',
  },
  {
    title: 'Pick colours and details',
    Icon: Palette,
    desc: 'For made-to-order pieces, confirm the colour, size or name so we start with the right details.',
  },
  {
    title: 'Crochet and finish by hand',
    Icon: Scissors,
    desc: 'We crochet, stuff and assemble your piece, then check every stitch and seam.',
  },
  {
    title: 'Pack and ship with care',
    Icon: PackageCheck,
    desc: 'Your finished piece is inspected, packed carefully and handed to the courier for delivery across India.',
  },
] as const;

type ShapeId = (typeof SHAPES)[number]['id'];

/* ------------------------------------------------------------------ */
/* Crochet motifs (colour is driven by the --tint CSS variable)         */
/* ------------------------------------------------------------------ */

function Motif({ shape }: { shape: ShapeId }) {
  if (shape === 'heart') {
    return (
      <svg className={styles.motif} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <path
          className={styles.motifFill}
          d="M100 176 C40 132 22 100 22 72 C22 46 42 30 64 30 C82 30 94 40 100 54 C106 40 118 30 136 30 C158 30 178 46 178 72 C178 100 160 132 100 176 Z"
        />
        <path
          className={styles.motifStitch}
          d="M60 62 L72 86 L84 62 M96 62 L108 86 L120 62 M78 98 L90 122 L102 98 M114 98 L126 122 L138 98"
        />
      </svg>
    );
  }

  if (shape === 'square') {
    return (
      <svg className={styles.motif} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <rect className={styles.motifFill} x="20" y="20" width="160" height="160" rx="14" />
        <rect className={styles.motifRing} x="46" y="46" width="108" height="108" rx="10" />
        <rect className={styles.motifFill} x="68" y="68" width="64" height="64" rx="8" />
        <circle className={styles.motifCenter} cx="100" cy="100" r="14" />
      </svg>
    );
  }

  return (
    <svg className={styles.motif} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <g className={styles.motifFill}>
        <circle cx="100" cy="46" r="34" />
        <circle cx="152" cy="84" r="34" />
        <circle cx="132" cy="144" r="34" />
        <circle cx="68" cy="144" r="34" />
        <circle cx="48" cy="84" r="34" />
      </g>
      <circle className={styles.motifCenter} cx="100" cy="100" r="26" />
      <circle className={styles.motifStitch} cx="100" cy="100" r="14" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Colour studio                                                        */
/* ------------------------------------------------------------------ */

export function ColourStudio({ whatsappNumber }: { whatsappNumber: string }) {
  const [shade, setShade] = useState(0);
  const [shape, setShape] = useState<ShapeId>('flower');

  const current = SHADES[shade];
  const shapeLabel = SHAPES.find((s) => s.id === shape)?.label ?? 'piece';
  const message = `Hi Ditvi Crochet! I would like a ${shapeLabel.toLowerCase()} in ${current.label.toLowerCase()}. Can you share the options and making time?`;
  const href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  return (
    <div className={styles.studio}>
      <div className={`${styles.studioStage} ${current.tint}`}>
        <Motif shape={shape} />
        <p className={styles.studioCaption} aria-live="polite">
          {current.label} {shapeLabel.toLowerCase()}
        </p>
      </div>

      <div className={styles.studioControls}>
        <fieldset className={styles.controlGroup}>
          <legend className={styles.controlLegend}>Choose a shape</legend>
          <div className={styles.shapeRow}>
            {SHAPES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={styles.shapeBtn}
                aria-pressed={shape === id}
                onClick={() => setShape(id)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.controlGroup}>
          <legend className={styles.controlLegend}>Choose a colour</legend>
          <div className={styles.swatchRow}>
            {SHADES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`${styles.swatch} ${s.swatch}`}
                aria-label={s.label}
                aria-pressed={shade === i}
                title={s.label}
                onClick={() => setShade(i)}
              />
            ))}
          </div>
        </fieldset>

        <p className={styles.studioNote}>
          This is a preview only. We confirm the exact yarn shades with you on WhatsApp before we start.
        </p>

        <a href={href} target="_blank" rel="noopener noreferrer" className={styles.primaryBtn}>
          <MessageCircle size={18} aria-hidden="true" />
          <span>Ask for this piece</span>
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Process tabs                                                         */
/* ------------------------------------------------------------------ */

export function ProcessTabs() {
  const [active, setActive] = useState(0);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    setActive((prev) => {
      const next = e.key === 'ArrowRight' ? prev + 1 : prev - 1;
      return (next + STEPS.length) % STEPS.length;
    });
  }, []);

  const step = STEPS[active];
  const StepIcon = step.Icon;

  return (
    <div className={styles.process}>
      <div className={styles.tabList} role="tablist" aria-label="How your piece is made" onKeyDown={onKeyDown}>
        {STEPS.map((s, i) => {
          const Icon = s.Icon;
          return (
            <button
              key={s.title}
              type="button"
              role="tab"
              id={`process-tab-${i}`}
              aria-selected={active === i}
              aria-controls="process-panel"
              tabIndex={active === i ? 0 : -1}
              className={styles.tab}
              onClick={() => setActive(i)}
            >
              <span className={styles.tabIcon}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <span className={styles.tabLabel}>{s.title}</span>
            </button>
          );
        })}
      </div>

      <div
        key={active}
        className={styles.tabPanel}
        role="tabpanel"
        id="process-panel"
        aria-labelledby={`process-tab-${active}`}
      >
        <span className={styles.panelBadge}>
          <StepIcon size={28} aria-hidden="true" />
        </span>
        <div>
          <p className={styles.panelCount}>
            Step {active + 1} of {STEPS.length}
          </p>
          <h3 className={styles.panelTitle}>{step.title}</h3>
          <p className={styles.panelDesc}>{step.desc}</p>
        </div>
      </div>
    </div>
  );
}