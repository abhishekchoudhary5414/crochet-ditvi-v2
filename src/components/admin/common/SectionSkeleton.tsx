'use client';

import { memo } from 'react';
import { Loader } from 'lucide-react';
import styles from './SectionSkeleton.module.css';

type Variant = 'overview' | 'table' | 'form' | 'cards';

interface SectionSkeletonProps {
  variant?: Variant;
}

/* Module-level constants: allocated once, never rebuilt on render. */
const KPI_ITEMS = [0, 1, 2, 3] as const;
const CHART_ITEMS = [0, 1] as const;
const FORM_FIELDS = [0, 1, 2, 3, 4, 5] as const;
const LIST_ITEMS = [0, 1, 2, 3] as const;
const TABLE_ROWS = [0, 1, 2, 3, 4] as const;

const COPY: Record<Variant, { label: string; text: string }> = {
  overview: { label: 'Loading studio overview', text: 'Winding up your studio overview…' },
  table: { label: 'Loading crochet listings', text: 'Counting stitches…' },
  form: { label: 'Loading form', text: 'Threading the hook…' },
  cards: { label: 'Loading yarn collection', text: 'Sorting yarn colors…' },
};

/* Builds "bone + modifier" class names. */
const bone = (modifier: string) => `${styles.bone} ${styles[modifier]}`;

function Status({ text }: { text: string }) {
  return (
    <p className={styles.status}>
      <Loader size={14} className={styles.spin} aria-hidden="true" />
      {text}
    </p>
  );
}

function SectionHeader() {
  return (
    <div className={styles.header}>
      <div className={styles.headerText}>
        <div className={bone('headingBone')} />
        <div className={bone('subBone')} />
      </div>
      <div className={bone('btnBone')} />
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className={styles.stack}>
      {/* Welcome banner */}
      <div className={`${styles.card} ${styles.banner}`}>
        <div className={bone('avatarBone')} />
        <div className={styles.bannerText}>
          <div className={bone('bannerTitleBone')} />
          <div className={bone('bannerSubBone')} />
        </div>
        <div className={styles.bannerActions}>
          <div className={bone('btnBone')} />
          <div className={bone('btnBoneSm')} />
        </div>
      </div>

      {/* KPI cards */}
      <div className={styles.kpiGrid}>
        {KPI_ITEMS.map((i) => (
          <div key={i} className={styles.kpiCard}>
            <div className={styles.kpiText}>
              <div className={bone('kpiLabelBone')} />
              <div className={bone('kpiValueBone')} />
              <div className={bone('kpiMetaBone')} />
            </div>
            <div className={bone('kpiIconBone')} />
          </div>
        ))}
      </div>

      {/* Chart cards */}
      <div className={styles.chartGrid}>
        {CHART_ITEMS.map((i) => (
          <div key={i} className={styles.card}>
            <div className={styles.chartHead}>
              <div className={bone('chartTitleBone')} />
              <div className={bone('chartSubBone')} />
            </div>
            <div className={bone('chartBone')} />
          </div>
        ))}
      </div>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className={styles.card}>
      <SectionHeader />
      <div className={styles.formGrid}>
        {FORM_FIELDS.map((i) => (
          <div key={i} className={styles.field}>
            <div className={bone('labelBone')} />
            <div className={bone('inputBone')} />
          </div>
        ))}
        <div className={`${styles.field} ${styles.fieldWide}`}>
          <div className={bone('labelBone')} />
          <div className={bone('textareaBone')} />
        </div>
      </div>
    </div>
  );
}

function CardsSkeleton() {
  return (
    <div className={styles.card}>
      <SectionHeader />
      <div className={styles.list}>
        {LIST_ITEMS.map((i) => (
          <div key={i} className={styles.listItem}>
            <div className={bone('thumbLgBone')} />
            <div className={styles.listText}>
              <div className={bone('listTitleBone')} />
              <div className={bone('listSubBone')} />
            </div>
            <div className={bone('pillBone')} />
          </div>
        ))}
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className={styles.card}>
      <SectionHeader />
      <div className={styles.tableRows}>
        {TABLE_ROWS.map((row) => (
          <div key={row} className={styles.tableRow}>
            <div className={styles.cellFirst}>
              <div className={bone('thumbBone')} />
              <div className={bone('cellA')} />
            </div>
            <div className={bone('cellB')} />
            <div className={bone('cellC')} />
            <div className={bone('cellD')} />
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionSkeleton({ variant = 'table' }: SectionSkeletonProps) {
  const { label, text } = COPY[variant] ?? COPY.table;

  return (
    <div className={styles.shell} role="status" aria-busy="true" aria-label={label}>
      <Status text={text} />
      {variant === 'overview' && <OverviewSkeleton />}
      {variant === 'form' && <FormSkeleton />}
      {variant === 'cards' && <CardsSkeleton />}
      {variant !== 'overview' && variant !== 'form' && variant !== 'cards' && <TableSkeleton />}
    </div>
  );
}

export default memo(SectionSkeleton);