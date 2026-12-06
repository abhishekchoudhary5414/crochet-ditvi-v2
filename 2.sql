-- =====================================================
-- DITVI CROCHET E-COMMERCE DATABASE
-- PostgreSQL / Neon Database Version 2.0.0
-- Website: https://crochet.ditvi.org
-- Currency: INR
-- Migration: 1.sql
--
-- For a NEW (empty) database or Neon branch.
-- Every statement uses IF NOT EXISTS, so tables that already
-- exist from the old bracelet schema are NOT changed. To start
-- clean on a TEST database only, uncomment the reset below first.
-- =====================================================

-- DROP SCHEMA public CASCADE;
-- CREATE SCHEMA public;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================
-- 1. ENUMS
-- =====================================================

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('CUSTOMER', 'ADMIN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE product_status AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE media_type AS ENUM ('IMAGE', 'VIDEO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM (
      'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'DISPATCHED',
      'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUNDED', 'RETURNED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM (
      'PENDING', 'AUTHORIZED', 'PAID',
      'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('RAZORPAY', 'COD');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE refund_status AS ENUM ('PENDING', 'PROCESSED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE discount_type AS ENUM ('PERCENTAGE', 'FIXED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE stock_movement_type AS ENUM (
      'PURCHASE', 'SALE', 'RETURN',
      'ADJUSTMENT', 'CANCELLATION'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE otp_purpose AS ENUM (
      'PASSWORD_RESET', 'EMAIL_VERIFICATION', 'LOGIN_OTP'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- 2. USERS
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(15) UNIQUE,

  password_hash TEXT NOT NULL,

  role user_role NOT NULL DEFAULT 'CUSTOMER',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified_at TIMESTAMPTZ,

  -- Security & Password Management
  password_changed_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- =====================================================
-- 3. PASSWORD RESET & VERIFICATION OTPS
-- =====================================================

CREATE TABLE IF NOT EXISTS user_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  email VARCHAR(255) NOT NULL,
  otp_code TEXT NOT NULL,
  purpose otp_purpose NOT NULL DEFAULT 'PASSWORD_RESET',

  is_used BOOLEAN NOT NULL DEFAULT FALSE,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,

  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_otps_lookup ON user_otps(email, purpose, is_used);
CREATE INDEX IF NOT EXISTS idx_user_otps_user ON user_otps(user_id);

-- =====================================================
-- 4. AUTH SESSIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS auth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  token_hash TEXT NOT NULL UNIQUE,
  ip_address VARCHAR(45),
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON auth_sessions(token_hash);

-- =====================================================
-- 5. CUSTOMER ADDRESSES
-- =====================================================

CREATE TABLE IF NOT EXISTS addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(15) NOT NULL,

  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  landmark TEXT,

  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(6) NOT NULL,

  country VARCHAR(100) DEFAULT 'India',
  address_type VARCHAR(20) DEFAULT 'HOME',
  is_default BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);

-- =====================================================
-- 6. CATEGORIES (e.g. Amigurumi, Home Decor, Baby, Bags)
-- =====================================================

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  description TEXT,

  image_file_id TEXT,
  image_url TEXT,

  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,

  seo_title VARCHAR(255),
  seo_description TEXT,
  canonical_url TEXT,

  is_active BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active);

-- =====================================================
-- 7. PRODUCTS (handmade crochet)
--    * ONE price per product (no size / tier prices)
--    * colors = list of hex codes (one item can use many colours)
--    * photos and videos live in product_media (section 8)
-- =====================================================

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,

  name VARCHAR(255) NOT NULL,
  slug VARCHAR(280) NOT NULL UNIQUE,
  sku VARCHAR(100) NOT NULL UNIQUE,
  barcode VARCHAR(100),
  mpn VARCHAR(100),

  short_description TEXT,
  description TEXT,

  brand VARCHAR(150) DEFAULT 'Ditvi Crochet',

  -- Crochet details
  colors TEXT[] NOT NULL DEFAULT '{}',   -- hex codes, e.g. {#F5E6D3,#B5835A}
  yarn_type VARCHAR(100),                -- e.g. Soft Milk Cotton
  material VARCHAR(100),                 -- e.g. Milk Cotton Yarn
  making_time VARCHAR(50),               -- e.g. 3-5 days

  -- Single price
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(12,2) CHECK (compare_at_price IS NULL OR compare_at_price >= price),
  cost_price NUMERIC(12,2) CHECK (cost_price IS NULL OR cost_price >= 0),

  -- Optional gift wrap + personal note add-on
  gift_wrap_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (gift_wrap_price >= 0),
  gift_wrap_description TEXT DEFAULT 'Beautifully packed in an eco-friendly gift box with a handwritten note.',

  -- Tax: confirm the correct GST rate and HSN code for your products
  gst_rate NUMERIC(5,2) DEFAULT 18.0,
  hsn_code VARCHAR(20),

  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold INTEGER DEFAULT 5,

  status product_status DEFAULT 'ACTIVE',

  is_featured BOOLEAN DEFAULT FALSE,
  is_best_seller BOOLEAN DEFAULT FALSE,
  is_new_arrival BOOLEAN DEFAULT FALSE,
  is_personalized BOOLEAN DEFAULT FALSE,

  weight_grams NUMERIC(10,2) DEFAULT 100.0,
  dimensions JSONB DEFAULT '{"unit": "cm"}'::JSONB,

  -- Cover image URL copied from product_media position 1 (fast product lists, no join)
  primary_image_url TEXT,

  -- Summary, features, benefits, care, how to use, gifting ideas, FAQs, specifications
  structured_content JSONB,

  -- SEO
  seo_title VARCHAR(255),
  seo_description TEXT,
  seo_keywords TEXT[],
  canonical_url TEXT,
  indexable BOOLEAN DEFAULT TRUE,

  -- Open Graph
  og_title VARCHAR(255),
  og_description TEXT,
  og_image_file_id TEXT,
  og_image_url TEXT,

  -- Twitter / X
  twitter_title VARCHAR(255),
  twitter_description TEXT,
  twitter_image_url TEXT,

  rating NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  review_count INTEGER NOT NULL DEFAULT 0,

  published_at TIMESTAMPTZ DEFAULT NOW(),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Colours: up to 12 six-digit hex codes like #A1B2C3
  CONSTRAINT products_colors_hex_check
    CHECK (array_to_string(colors, ',') ~ '^(#[0-9A-Fa-f]{6}(,#[0-9A-Fa-f]{6})*)?$'),
  CONSTRAINT products_colors_max_check
    CHECK (cardinality(colors) <= 12)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);

-- =====================================================
-- 8. PRODUCT MEDIA (many photos and videos per product)
-- =====================================================

CREATE TABLE IF NOT EXISTS product_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  media_type media_type NOT NULL DEFAULT 'IMAGE',

  url TEXT NOT NULL CHECK (length(btrim(url)) > 0),  -- image URL or video URL
  name VARCHAR(255),
  alt_text VARCHAR(255),

  google_drive_file_id TEXT,      -- null for external URLs
  google_drive_folder_id TEXT,

  position INTEGER NOT NULL DEFAULT 1 CHECK (position >= 1),  -- 1 = cover

  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- No two files share a position; deferred so re-ordering inside one transaction works
  CONSTRAINT product_media_product_position_key
    UNIQUE (product_id, position) DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX IF NOT EXISTS idx_product_media_product ON product_media(product_id, media_type);

-- =====================================================
-- 9. CARTS
-- =====================================================

CREATE TABLE IF NOT EXISTS carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,

  guest_token_hash TEXT UNIQUE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CHECK (user_id IS NOT NULL OR guest_token_hash IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,

  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  quantity INTEGER NOT NULL CHECK (quantity > 0),

  -- Optional gift add-on chosen by the customer
  gift_wrap BOOLEAN NOT NULL DEFAULT FALSE,
  personal_note TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);

-- =====================================================
-- 10. WISHLIST
-- =====================================================

CREATE TABLE IF NOT EXISTS wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlists(user_id);

-- =====================================================
-- 11. COUPONS
-- =====================================================

CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  code VARCHAR(50) NOT NULL UNIQUE,

  description TEXT,

  discount_type discount_type NOT NULL,
  discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),

  minimum_order_amount NUMERIC(12,2) DEFAULT 0,
  maximum_discount NUMERIC(12,2),

  usage_limit INTEGER,
  used_count INTEGER DEFAULT 0,

  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  is_active BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 12. ORDERS
-- =====================================================

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  order_number VARCHAR(50) NOT NULL UNIQUE,

  user_id UUID REFERENCES users(id) ON DELETE SET NULL,

  coupon_id UUID REFERENCES coupons(id) ON DELETE SET NULL,

  -- Customer snapshot
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(15) NOT NULL,

  -- Shipping snapshot
  shipping_address JSONB NOT NULL,
  billing_address JSONB,

  subtotal NUMERIC(12,2) NOT NULL,
  discount_amount NUMERIC(12,2) DEFAULT 0,
  coupon_code VARCHAR(50),
  shipping_amount NUMERIC(12,2) DEFAULT 0,
  tax_amount NUMERIC(12,2) DEFAULT 0,

  total_amount NUMERIC(12,2) NOT NULL,

  currency VARCHAR(3) NOT NULL DEFAULT 'INR',

  payment_method payment_method NOT NULL,
  payment_status payment_status DEFAULT 'PENDING',
  status order_status DEFAULT 'PENDING',

  razorpay_order_id VARCHAR(150),
  razorpay_payment_id VARCHAR(150),
  razorpay_signature VARCHAR(255),

  customer_note TEXT,

  shipping_provider VARCHAR(100) DEFAULT 'Shiprocket Express',
  shipping_order_id TEXT,
  tracking_number VARCHAR(150),
  tracking_url TEXT,

  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CHECK (subtotal >= 0),
  CHECK (discount_amount >= 0),
  CHECK (shipping_amount >= 0),
  CHECK (tax_amount >= 0),
  CHECK (total_amount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- =====================================================
-- 13. ORDER ITEMS
-- =====================================================

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,

  product_id UUID REFERENCES products(id) ON DELETE SET NULL,

  -- Snapshot of the product at purchase time
  product_name VARCHAR(255) NOT NULL,
  product_sku VARCHAR(100),
  image_url TEXT,
  colors TEXT[] NOT NULL DEFAULT '{}',

  quantity INTEGER NOT NULL CHECK (quantity > 0),

  unit_price NUMERIC(12,2) NOT NULL,

  -- Gift add-on snapshot
  gift_wrap BOOLEAN NOT NULL DEFAULT FALSE,
  gift_wrap_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  personal_note TEXT,

  discount_amount NUMERIC(12,2) DEFAULT 0,
  tax_amount NUMERIC(12,2) DEFAULT 0,
  total_price NUMERIC(12,2) NOT NULL,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- =====================================================
-- 14. PAYMENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,

  provider VARCHAR(50) NOT NULL DEFAULT 'RAZORPAY',

  razorpay_order_id VARCHAR(150),
  razorpay_payment_id VARCHAR(150) UNIQUE,

  amount NUMERIC(12,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',

  status payment_status DEFAULT 'PENDING',

  payment_method_details JSONB DEFAULT '{}'::JSONB,

  signature_verified BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

-- =====================================================
-- 15. PAYMENT WEBHOOK EVENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  provider_event_id VARCHAR(255) NOT NULL UNIQUE,
  event_type VARCHAR(150) NOT NULL,

  payload JSONB NOT NULL,

  processed BOOLEAN DEFAULT FALSE,
  processed_at TIMESTAMPTZ,
  error_message TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 16. REFUNDS
-- =====================================================

CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  payment_id UUID REFERENCES payments(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,

  razorpay_refund_id VARCHAR(150) UNIQUE,

  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),

  status refund_status DEFAULT 'PENDING',

  reason TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 17. INVENTORY MOVEMENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  product_id UUID REFERENCES products(id) ON DELETE SET NULL,

  movement_type stock_movement_type NOT NULL,

  quantity INTEGER NOT NULL,
  reference_id UUID,

  note TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_movements(product_id);

-- =====================================================
-- 18. PRODUCT REVIEWS
-- =====================================================

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  order_item_id UUID REFERENCES order_items(id) ON DELETE SET NULL,

  author VARCHAR(150) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),

  title VARCHAR(255),
  comment TEXT NOT NULL,

  is_verified_purchase BOOLEAN DEFAULT FALSE,
  is_approved BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

-- =====================================================
-- 19. BLOGS
-- =====================================================

CREATE TABLE IF NOT EXISTS blogs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  title VARCHAR(255) NOT NULL,
  slug VARCHAR(280) NOT NULL UNIQUE,

  excerpt TEXT,
  content TEXT,

  featured_image_url TEXT,
  featured_image_file_id TEXT,

  author VARCHAR(150) DEFAULT 'Ditvi Crochet',
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,

  seo_title VARCHAR(255),
  seo_description TEXT,
  canonical_url TEXT,

  og_title VARCHAR(255),
  og_description TEXT,
  og_image_url TEXT,

  status product_status DEFAULT 'ACTIVE',

  published_at TIMESTAMPTZ DEFAULT NOW(),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);

-- =====================================================
-- 20. NEWSLETTER SUBSCRIBERS
-- =====================================================

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  email VARCHAR(255) NOT NULL UNIQUE,

  is_subscribed BOOLEAN DEFAULT TRUE,
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ
);

-- =====================================================
-- 21. CONTACT MESSAGES
-- =====================================================

CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(15),

  subject VARCHAR(255),
  message TEXT NOT NULL,

  is_read BOOLEAN DEFAULT FALSE,
  replied_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 22. STORE & SHIPPING SETTINGS
-- =====================================================

CREATE TABLE IF NOT EXISTS store_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  setting_key VARCHAR(150) NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,

  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shipping_pincodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  pincode VARCHAR(6) NOT NULL UNIQUE,
  city VARCHAR(100),
  state VARCHAR(100),

  is_serviceable BOOLEAN DEFAULT TRUE,
  cod_available BOOLEAN DEFAULT TRUE,

  estimated_min_days INTEGER DEFAULT 2,
  estimated_max_days INTEGER DEFAULT 5,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 23. YOUTUBE POSTS (videos shown on the website)
-- =====================================================

CREATE TABLE IF NOT EXISTS youtube_posts (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  title            VARCHAR(120) NOT NULL,
  youtube_url      TEXT         NOT NULL,
  youtube_video_id VARCHAR(11)  NOT NULL,
  position         INTEGER      NOT NULL,
  is_published     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),

  CONSTRAINT youtube_posts_title_not_blank CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT youtube_posts_video_id_format CHECK (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  CONSTRAINT youtube_posts_position_positive CHECK (position > 0),
  -- the same video can't be added twice
  CONSTRAINT youtube_posts_video_id_key UNIQUE (youtube_video_id),
  -- deferred so a whole list can be renumbered in one statement
  CONSTRAINT youtube_posts_position_key UNIQUE (position) DEFERRABLE INITIALLY DEFERRED
);

-- Public page: only published rows, in order.
CREATE INDEX IF NOT EXISTS youtube_posts_published_position_idx
  ON youtube_posts (position) WHERE is_published;

/* ---------------------------------------------------------------------
   Queries your API routes will need ($1, $2... are parameters).
   Aliases match the camelCase fields the component expects.
   ---------------------------------------------------------------------

-- GET /api/youtube-posts            (public)
SELECT id, title, youtube_url AS url, youtube_video_id AS "videoId",
       position, is_published AS "isPublished"
FROM youtube_posts
WHERE is_published
ORDER BY position;

-- GET /api/admin/youtube-posts      (dashboard: same, without WHERE)

-- POST /api/admin/youtube-posts     (new videos go to the end)
INSERT INTO youtube_posts (title, youtube_url, youtube_video_id, position)
VALUES ($1, $2, $3, (SELECT COALESCE(MAX(position), 0) + 1 FROM youtube_posts))
RETURNING id, title, youtube_url AS url, youtube_video_id AS "videoId",
          position, is_published AS "isPublished";
-- A unique violation (code 23505) on youtube_posts_video_id_key means "already added": return 409.

-- PUT /api/admin/youtube-posts/:id
UPDATE youtube_posts
SET title = $2, youtube_url = $3, youtube_video_id = $4,
    is_published = COALESCE($5, is_published)
WHERE id = $1
RETURNING id, title, youtube_url AS url, youtube_video_id AS "videoId",
          position, is_published AS "isPublished";

-- DELETE /api/admin/youtube-posts/:id
DELETE FROM youtube_posts WHERE id = $1;

-- PATCH /api/admin/youtube-posts/reorder   ($1 = array of ids in the new order)
UPDATE youtube_posts p
SET position = v.pos
FROM unnest($1::uuid[]) WITH ORDINALITY AS v(id, pos)
WHERE p.id = v.id;
--------------------------------------------------------------------- */

-- =====================================================
-- 24. INSTAGRAM POSTS (posts and reels shown on the website)
-- =====================================================

CREATE TABLE IF NOT EXISTS instagram_posts (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  title        VARCHAR(150) NOT NULL,
  post_url     TEXT         NOT NULL,
  shortcode    VARCHAR(40)  NOT NULL,
  media_type   VARCHAR(10)  NOT NULL DEFAULT 'post',
  image_url    TEXT,
  position     INTEGER      NOT NULL,
  is_published BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),

  CONSTRAINT instagram_posts_title_not_blank CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT instagram_posts_shortcode_format CHECK (shortcode ~ '^[A-Za-z0-9_-]{5,40}$'),
  CONSTRAINT instagram_posts_media_type CHECK (media_type IN ('post', 'reel')),
  CONSTRAINT instagram_posts_image_https CHECK (image_url IS NULL OR image_url ~* '^https://'),
  CONSTRAINT instagram_posts_position_positive CHECK (position > 0),
  -- the same post can't be added twice
  CONSTRAINT instagram_posts_shortcode_key UNIQUE (shortcode),
  -- deferred so a whole list can be renumbered in one statement
  CONSTRAINT instagram_posts_position_key UNIQUE (position) DEFERRABLE INITIALLY DEFERRED
);

-- Public page: only published rows, in order.
CREATE INDEX IF NOT EXISTS instagram_posts_published_position_idx
  ON instagram_posts (position) WHERE is_published;

/* ---------------------------------------------------------------------
   Queries your API routes will need ($1, $2... are parameters).
   Aliases match the camelCase fields the component expects.
   ---------------------------------------------------------------------

-- GET /api/instagram-posts            (public)
SELECT id, title, post_url AS url, shortcode, media_type AS "mediaType",
       image_url AS "imageUrl", position, is_published AS "isPublished"
FROM instagram_posts
WHERE is_published
ORDER BY position;

-- GET /api/admin/instagram-posts      (dashboard: same, without WHERE)

-- POST /api/admin/instagram-posts     (new posts go to the end)
-- Parse shortcode and media_type from the URL on the server:
--   instagram.com/(username/)?(p|reel|reels|tv)/<shortcode>  ->  p = 'post', others = 'reel'
INSERT INTO instagram_posts (title, post_url, shortcode, media_type, image_url, position)
VALUES ($1, $2, $3, $4, $5, (SELECT COALESCE(MAX(position), 0) + 1 FROM instagram_posts))
RETURNING id, title, post_url AS url, shortcode, media_type AS "mediaType",
          image_url AS "imageUrl", position, is_published AS "isPublished";
-- A unique violation (code 23505) on instagram_posts_shortcode_key means "already added": return 409.

-- PUT /api/admin/instagram-posts/:id
UPDATE instagram_posts
SET title = $2, post_url = $3, shortcode = $4, media_type = $5, image_url = $6,
    is_published = COALESCE($7, is_published)
WHERE id = $1
RETURNING id, title, post_url AS url, shortcode, media_type AS "mediaType",
          image_url AS "imageUrl", position, is_published AS "isPublished";

-- DELETE /api/admin/instagram-posts/:id
DELETE FROM instagram_posts WHERE id = $1;

-- PATCH /api/admin/instagram-posts/reorder   ($1 = array of ids in the new order)
UPDATE instagram_posts p
SET position = v.pos
FROM unnest($1::uuid[]) WITH ORDINALITY AS v(id, pos)
WHERE p.id = v.id;
--------------------------------------------------------------------- */

-- =====================================================
-- 25. PINTEREST POSTS (pins shown on the website)
--     Content fields: only title and post_url.
-- =====================================================

CREATE TABLE IF NOT EXISTS pinterest_posts (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  title        VARCHAR(150) NOT NULL,
  post_url     TEXT         NOT NULL,
  position     INTEGER      NOT NULL,
  is_published BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),

  CONSTRAINT pinterest_posts_title_not_blank CHECK (char_length(btrim(title)) > 0),
  -- https link on pinterest.* (pinterest.com, pinterest.co.uk, in.pinterest.com ...) or the pin.it short link
  CONSTRAINT pinterest_posts_url_format
    CHECK (post_url ~* '^https://([a-z0-9-]+\.)*(pinterest\.[a-z.]+|pin\.it)/.+'),
  CONSTRAINT pinterest_posts_position_positive CHECK (position > 0),
  -- the same pin can't be added twice
  CONSTRAINT pinterest_posts_post_url_key UNIQUE (post_url),
  -- deferred so a whole list can be renumbered in one statement
  CONSTRAINT pinterest_posts_position_key UNIQUE (position) DEFERRABLE INITIALLY DEFERRED
);

-- Public page: only published rows, in order.
CREATE INDEX IF NOT EXISTS pinterest_posts_published_position_idx
  ON pinterest_posts (position) WHERE is_published;

/* ---------------------------------------------------------------------
   Queries your API routes will need ($1, $2... are parameters).
   ---------------------------------------------------------------------

-- GET /api/pinterest-posts            (public)
SELECT id, title, post_url AS url, position, is_published AS "isPublished"
FROM pinterest_posts
WHERE is_published
ORDER BY position;

-- GET /api/admin/pinterest-posts      (dashboard: same, without WHERE)

-- POST /api/admin/pinterest-posts     (new pins go to the end)
INSERT INTO pinterest_posts (title, post_url, position)
VALUES ($1, $2, (SELECT COALESCE(MAX(position), 0) + 1 FROM pinterest_posts))
RETURNING id, title, post_url AS url, position, is_published AS "isPublished";
-- A unique violation (code 23505) on pinterest_posts_post_url_key means "already added": return 409.

-- PUT /api/admin/pinterest-posts/:id
UPDATE pinterest_posts
SET title = $2, post_url = $3, is_published = COALESCE($4, is_published)
WHERE id = $1
RETURNING id, title, post_url AS url, position, is_published AS "isPublished";

-- DELETE /api/admin/pinterest-posts/:id
DELETE FROM pinterest_posts WHERE id = $1;

-- PATCH /api/admin/pinterest-posts/reorder   ($1 = array of ids in the new order)
UPDATE pinterest_posts p
SET position = v.pos
FROM unnest($1::uuid[]) WITH ORDINALITY AS v(id, pos)
WHERE p.id = v.id;
--------------------------------------------------------------------- */

-- =====================================================
-- 26. AUTO-UPDATE updated_at
--     Keeps updated_at correct on every UPDATE, whatever
--     code or tool made the change.
-- =====================================================

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'addresses', 'categories', 'products', 'carts', 'cart_items',
    'orders', 'payments', 'refunds', 'blogs', 'store_settings',
    'youtube_posts', 'instagram_posts', 'pinterest_posts'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$I', t);
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I
       FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;

-- =====================================================
-- END OF DATABASE MIGRATION 1.sql
-- =====================================================

-- Example: read one product with its media in order
-- SELECT p.*,
--        COALESCE(json_agg(m ORDER BY m.position) FILTER (WHERE m.id IS NOT NULL), '[]') AS media
-- FROM products p
-- LEFT JOIN product_media m ON m.product_id = p.id
-- WHERE p.slug = 'amigurumi-teddy-bear'
-- GROUP BY p.id;