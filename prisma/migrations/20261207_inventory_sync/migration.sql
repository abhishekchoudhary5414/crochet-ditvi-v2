ALTER TABLE inventory_movements
  ADD COLUMN IF NOT EXISTS previous_stock INTEGER,
  ADD COLUMN IF NOT EXISTS new_stock INTEGER,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

DO $$
BEGIN
  ALTER TYPE stock_movement_type ADD VALUE IF NOT EXISTS 'RESERVE';
  ALTER TYPE stock_movement_type ADD VALUE IF NOT EXISTS 'RELEASE';
  ALTER TYPE stock_movement_type ADD VALUE IF NOT EXISTS 'REFUND_NO_RETURN';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_inventory_movement_idempotency
  ON inventory_movements(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS stock_quantity INTEGER;
ALTER TABLE products
  ALTER COLUMN stock_quantity SET DEFAULT 0,
  ALTER COLUMN stock_quantity SET NOT NULL;

DO $$
BEGIN
  ALTER TABLE products ADD CONSTRAINT products_stock_quantity_nonnegative CHECK (stock_quantity >= 0);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'CANCELLED';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
