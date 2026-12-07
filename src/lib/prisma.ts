import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaBase?: PrismaClient;
  prismaVersion?: string;
};

const SCHEMA_VERSION = '2026-12-07-v10-base-client-cache';

const basePrisma =
  globalForPrisma.prismaBase && globalForPrisma.prismaVersion === SCHEMA_VERSION
    ? globalForPrisma.prismaBase
    : new PrismaClient();

const aliases: Record<string, string> = {
  address: 'addresses',
  authSession: 'auth_sessions',
  analyticsVisitor: 'analytics_visitors',
  analyticsSession: 'analytics_sessions',
  analyticsPageView: 'analytics_page_views',
  analyticsEvent: 'analytics_events',
  blog: 'blogs',
  cart: 'carts',
  cartItem: 'cart_items',
  category: 'categories',
  contactMessage: 'contact_messages',
  coupon: 'coupons',
  instagramPost: 'instagram_posts',
  inventoryMovement: 'inventory_movements',
  newsletterSubscriber: 'newsletter_subscribers',
  order: 'orders',
  orderItem: 'order_items',
  payment: 'payments',
  paymentWebhookEvent: 'payment_webhook_events',
  pinterestPost: 'pinterest_posts',
  product: 'products',
  productMedia: 'product_media',
  refund: 'refunds',
  review: 'reviews',
  reviews: 'reviews',
  shippingPincode: 'shipping_pincodes',
  shippingConfig: 'store_settings',
  storeSetting: 'store_settings',
  user: 'users',
  userOtp: 'user_otps',
  whatsappClick: 'whatsapp_clicks',
  wishlist: 'wishlists',
  wishlistItem: 'wishlist_items',
  youtubePost: 'youtube_posts',
};

const FIELD_ALIASES: Record<string, string> = {
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  publishedAt: 'published_at',
  shortDescription: 'short_description',
  primaryImage: 'primary_image_url',
  primaryImageUrl: 'primary_image_url',
  compareAtPrice: 'compare_at_price',
  stockQuantity: 'stock_quantity',
  pieceCount: 'piece_count',
  yarnType: 'yarn_type',
  makingTime: 'making_time',
  giftWrapPrice: 'gift_wrap_price',
  giftWrapDescription: 'gift_wrap_description',
  costPrice: 'cost_price',
  gstRate: 'gst_rate',
  hsnCode: 'hsn_code',
  lowStockThreshold: 'low_stock_threshold',
  weightGrams: 'weight_grams',
  structuredContent: 'structured_content',
  seoTitle: 'seo_title',
  seoDescription: 'seo_description',
  seoKeywords: 'seo_keywords',
  canonicalUrl: 'canonical_url',
  ogTitle: 'og_title',
  ogDescription: 'og_description',
  ogImageFileId: 'og_image_file_id',
  ogImageUrl: 'og_image_url',
  twitterTitle: 'twitter_title',
  twitterDescription: 'twitter_description',
  twitterImageUrl: 'twitter_image_url',
  isFeatured: 'is_featured',
  isBestSeller: 'is_best_seller',
  isNewArrival: 'is_new_arrival',
  isPersonalized: 'is_personalized',
  categoryId: 'category_id',
  userId: 'user_id',
  cartId: 'cart_id',
  otpCode: 'otp_code',
  isUsed: 'is_used',
  maxAttempts: 'max_attempts',
  expiresAt: 'expires_at',
  usedAt: 'used_at',
  passwordHash: 'password_hash',
  passwordChangedAt: 'password_changed_at',
  emailVerifiedAt: 'email_verified_at',
  isActive: 'is_active',
  productId: 'product_id',
  guestTokenHash: 'guest_token_hash',
  movementType: 'movement_type',
  referenceId: 'reference_id',
  previousStock: 'previous_stock',
  newStock: 'new_stock',
  idempotencyKey: 'idempotency_key',
  googleDriveFileId: 'google_drive_file_id',
  mediaType: 'media_type',
  couponId: 'coupon_id',
  customerName: 'customer_name',
  customerEmail: 'customer_email',
  customerPhone: 'customer_phone',
  shippingAddress: 'shipping_address',
  billingAddress: 'billing_address',
  subtotal: 'subtotal',
  discountAmount: 'discount_amount',
  couponCode: 'coupon_code',
  shippingFee: 'shipping_amount',
  shippingAmount: 'shipping_amount',
  taxAmount: 'tax_amount',
  totalAmount: 'total_amount',
  paymentMethod: 'payment_method',
  paymentStatus: 'payment_status',
  razorpayOrderId: 'razorpay_order_id',
  razorpayPaymentId: 'razorpay_payment_id',
  razorpaySignature: 'razorpay_signature',
  customerNote: 'customer_note',
  shippingProvider: 'shipping_provider',
  shippingStatus: 'status',
  trackingCourier: 'shipping_provider',
  trackingNumber: 'tracking_number',
  trackingUrl: 'tracking_url',
  shippedAt: 'shipped_at',
  deliveredAt: 'delivered_at',
  cancelledAt: 'cancelled_at',
  anonymousVisitorId: 'anonymous_visitor_id',
  firstSeenAt: 'first_seen_at',
  lastSeenAt: 'last_seen_at',
  startedAt: 'started_at',
  lastActivityAt: 'last_activity_at',
  endedAt: 'ended_at',
  landingPage: 'landing_page',
  previousPage: 'previous_page',
  trafficSource: 'traffic_source',
  utmSource: 'utm_source',
  utmMedium: 'utm_medium',
  utmCampaign: 'utm_campaign',
  deviceType: 'device_type',
  browser: 'browser',
  operatingSystem: 'operating_system',
  pageUrl: 'page_url',
  pagePath: 'page_path',
  pageTitle: 'page_title',
  viewedAt: 'viewed_at',
  engagementDuration: 'engagement_duration',
  visitorId: 'visitor_id',
  sessionId: 'session_id',
  eventName: 'event_name',
  eventData: 'event_data',
  isConversion: 'is_conversion',
  occurredAt: 'occurred_at',
};

const QUERY_RELATION_ALIASES: Record<string, string> = {
  category: 'categories',
  categories: 'categories',
  media: 'product_media',
  productMedia: 'product_media',
  orderItems: 'order_items',
  cartItems: 'cart_items',
  items: 'cart_items',
  product: 'products',
  inventoryMovements: 'inventory_movements',
  analyticsSessions: 'analytics_sessions',
  analyticsPageViews: 'analytics_page_views',
  analyticsEvents: 'analytics_events',
};

function translateInput(value: any): any {
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map((item) => translateInput(item));
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, any> = {};
  for (const [key, child] of Object.entries(value)) {
    const mapped = FIELD_ALIASES[key] || QUERY_RELATION_ALIASES[key] || key;
    out[mapped] = translateInput(child);
  }
  return out;
}

function normalizeOutput(value: any): any {
  if (Array.isArray(value)) return value.map(normalizeOutput);
  if (value instanceof Date) return value;
  if (
    value &&
    typeof value === 'object' &&
    typeof value.s === 'number' &&
    typeof value.e === 'number' &&
    Array.isArray(value.d)
  ) {
    const digits = value.d.join('');
    const numeric = Number(digits) * Math.pow(10, value.e - digits.length + 1);
    return value.s < 0 ? -numeric : numeric;
  }
  if (
    value &&
    typeof value === 'object' &&
    typeof value.toFixed === 'function' &&
    typeof value.toString === 'function'
  ) {
    const numeric = Number(value.toString());
    return Number.isFinite(numeric) ? numeric : value.toString();
  }
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, any> = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === '_count') {
      const countOut: Record<string, any> = {};
      for (const [countKey, countValue] of Object.entries(child as Record<string, any>)) {
        countOut[countKey] = normalizeOutput(countValue);
      }
      out._count = countOut;
      continue;
    }
    const camel = key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const relation = key === 'categories' ? 'category' : key === 'products' ? 'product' : key === 'product_media' ? 'media' : key === 'order_items' ? 'orderItems' : key === 'cart_items' ? 'items' : key === 'wishlists' ? 'wishlistItems' : camel;
    out[relation] = normalizeOutput(child);
  }
  if ('primary_image_url' in value) {
    out.primaryImage = value.primary_image_url ?? null;
    out.primaryImageUrl = value.primary_image_url ?? null;
  }
  if ('stock_quantity' in value) {
    out.stockQuantity = value.stock_quantity ?? 0;
    out.inStock = Number(value.stock_quantity ?? 0) > 0;
  }
  if ('compare_at_price' in value) out.compareAtPrice = value.compare_at_price;
  if ('short_description' in value) out.shortDescription = value.short_description ?? '';
  if ('created_at' in value) out.createdAt = value.created_at;
  if ('updated_at' in value) out.updatedAt = value.updated_at;
  if ('status' in value) out.shippingStatus = value.status;
  if ('payment_method' in value) out.paymentMethod = value.payment_method;
  if ('payment_status' in value) out.paymentStatus = value.payment_status;
  if ('shipping_amount' in value) out.shippingFee = value.shipping_amount;
  if ('shipping_amount' in value) out.shippingAmount = value.shipping_amount;
  if ('shipping_provider' in value) out.trackingCourier = value.shipping_provider;
  if ('tracking_number' in value) out.trackingNumber = value.tracking_number;
  if ('tracking_url' in value) out.trackingUrl = value.tracking_url;
  if ('order_items' in value) out.items = normalizeOutput(value.order_items);
  if ('address_line1' in value) out.flatBuilding = value.address_line1;
  if ('address_line2' in value) out.streetArea = value.address_line2;
  if ('pincode' in value) out.pinCode = value.pincode;
  if ('is_default' in value) out.isDefault = value.is_default;
  if ('setting_value' in value) {
    out.settingValue = value.setting_value;
    out.setting_value = value.setting_value;
  }
  if ('setting_key' in value) {
    out.settingKey = value.setting_key;
    out.setting_key = value.setting_key;
  }
  if ('anonymous_visitor_id' in value) out.anonymousVisitorId = value.anonymous_visitor_id;
  if ('first_seen_at' in value) out.firstSeenAt = value.first_seen_at;
  if ('last_seen_at' in value) out.lastSeenAt = value.last_seen_at;
  if ('started_at' in value) out.startedAt = value.started_at;
  if ('last_activity_at' in value) out.lastActivityAt = value.last_activity_at;
  if ('ended_at' in value) out.endedAt = value.ended_at;
  if ('landing_page' in value) out.landingPage = value.landing_page;
  if ('previous_page' in value) out.previousPage = value.previous_page;
  if ('traffic_source' in value) out.trafficSource = value.traffic_source;
  if ('utm_source' in value) out.utmSource = value.utm_source;
  if ('utm_medium' in value) out.utmMedium = value.utm_medium;
  if ('utm_campaign' in value) out.utmCampaign = value.utm_campaign;
  if ('device_type' in value) out.deviceType = value.device_type;
  if ('operating_system' in value) out.operatingSystem = value.operating_system;
  if ('page_url' in value) out.pageUrl = value.page_url;
  if ('page_path' in value) out.pagePath = value.page_path;
  if ('page_title' in value) out.pageTitle = value.page_title;
  if ('viewed_at' in value) out.viewedAt = value.viewed_at;
  if ('engagement_duration' in value) out.engagementDuration = value.engagement_duration;
  if ('visitor_id' in value) out.visitorId = value.visitor_id;
  if ('session_id' in value) out.sessionId = value.session_id;
  if ('event_name' in value) out.eventName = value.event_name;
  if ('event_data' in value) out.eventData = value.event_data;
  if ('is_conversion' in value) out.isConversion = value.is_conversion;
  if ('occurred_at' in value) out.occurredAt = value.occurred_at;
  if ('analytics_sessions' in value) out.analyticsSessions = normalizeOutput(value.analytics_sessions);
  if ('analytics_page_views' in value) out.analyticsPageViews = normalizeOutput(value.analytics_page_views);
  if ('analytics_events' in value) out.analyticsEvents = normalizeOutput(value.analytics_events);
  return out;
}

function wrapDelegate(delegate: any): any {
  return new Proxy(delegate, {
    get(target, property, receiver) {
      if (typeof property === 'string' && ['findMany','findUnique','findFirst','create','createMany','update','updateMany','upsert','delete','deleteMany','count','aggregate','groupBy'].includes(property)) {
        return async (...args: any[]) => {
          const result = await (target[property] as Function).apply(target, args.map((arg) => translateInput(arg)));
          return normalizeOutput(result);
        };
      }
      return Reflect.get(target, property, receiver);
    },
  });
}

export const prisma: PrismaClient & Record<string, any> = new Proxy(basePrisma as PrismaClient & Record<string, any>, {
  get(target, property, receiver) {
    if (typeof property === 'string' && aliases[property]) {
      return wrapDelegate(target[aliases[property]]);
    }
    if (typeof property === 'string' && ['$transaction'].includes(property)) {
      return (arg: any, options?: any) => {
        if (Array.isArray(arg)) {
          return (target.$transaction as any)(arg);
        }
        if (typeof arg !== 'function') {
          throw new TypeError('Prisma $transaction requires a callback or an array of operations');
        }
        return (target.$transaction as any)(async (tx: any) => {
          const txProxy = new Proxy(tx, {
            get(txTarget, txProperty, txReceiver) {
              if (typeof txProperty === 'string' && aliases[txProperty]) {
                return wrapDelegate(txTarget[aliases[txProperty]]);
              }
              return Reflect.get(txTarget, txProperty, txReceiver);
            },
          });
          return arg(txProxy);
        }, {
          maxWait: options?.maxWait ?? 10000,
          timeout: options?.timeout ?? 30000,
        });
      };
    }
    return Reflect.get(target, property, receiver);
  },
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaBase = basePrisma;
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaVersion = SCHEMA_VERSION;
}
