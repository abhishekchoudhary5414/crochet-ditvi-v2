export interface CartItem {
  productId: string;
  id?: string;
  name: string;
  slug: string;
  image: string;
  tier?: string;
  ritual?: boolean;
  wristSize?: string;
  color?: string;
  unitPrice: number;
  price?: number;
  quantity: number;
  inStock?: boolean;
  maxStock?: number;
  giftWrap?: boolean;
}

export interface WishlistItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  image: string;
}

const CART_KEY = 'ditvi-crochet_cart';
const WISHLIST_KEY = 'ditvi-crochet_wishlist';
const CART_EVENT = 'ditvi-crochet_cart_updated';
const WISHLIST_EVENT = 'ditvi-crochet_wishlist_updated';
const CART_OWNER_KEY = 'ditvi-crochet_cart_owner';
const WISHLIST_OWNER_KEY = 'ditvi-crochet_wishlist_owner';

let activeSyncPromise: Promise<void> | null = null;
let pendingCartWrite: Promise<unknown[] | null> | null = null;

function readStorage<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage<T>(key: string, eventName: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event(eventName));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function setCartOwner(userId: string | null): void {
  if (typeof window === 'undefined') return;
  const previousOwner = localStorage.getItem(CART_OWNER_KEY);

  if (userId) {
    if (previousOwner && previousOwner !== userId) {
      localStorage.removeItem(CART_KEY);
      window.dispatchEvent(new Event(CART_EVENT));
    }
    localStorage.setItem(CART_OWNER_KEY, userId);
  } else {
    localStorage.removeItem(CART_OWNER_KEY);
  }
}

export function setWishlistOwner(userId: string | null): void {
  if (typeof window === 'undefined') return;
  if (userId) localStorage.setItem(WISHLIST_OWNER_KEY, userId);
  else localStorage.removeItem(WISHLIST_OWNER_KEY);
}

export function getCartOwner(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CART_OWNER_KEY);
}

async function pushToServer(endpoint: string, method: 'PUT' | 'POST', items: unknown[]): Promise<unknown[] | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(endpoint, {
        method,
        credentials: 'same-origin',
        keepalive: true,
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      if (!res.ok) {
        if (attempt === 0) continue;
        return null;
      }
      const data = await res.json();
      return Array.isArray(data?.items) ? data.items : null;
    } catch {
      if (attempt === 0) continue;
      return null;
    }
  }
  return null;
}

export function getCart(): CartItem[] {
  return readStorage<CartItem>(CART_KEY);
}

export async function saveCartToServer(items: CartItem[]): Promise<CartItem[] | null> {
  const result = await pushToServer('/api/cart', 'PUT', items);
  return result as CartItem[] | null;
}

export function setCart(items: CartItem[], syncToServer = true): void {
  const normalizedItems = items.map((item) => ({
    ...item,
    tier: (item.tier || 'root').toLowerCase(),
    ritual: Boolean(item.ritual),
    wristSize: item.wristSize?.trim() || undefined,
    giftWrap: Boolean(item.giftWrap),
  }));
  writeStorage(CART_KEY, CART_EVENT, normalizedItems);
  if (syncToServer && typeof window !== 'undefined') {
    const write = () => pushToServer('/api/cart', 'PUT', normalizedItems);
    pendingCartWrite = pendingCartWrite
      ? pendingCartWrite.catch(() => null).then(write)
      : write();

    void pendingCartWrite.then(async (serverItems) => {
      if (serverItems) {
        writeStorage(CART_KEY, CART_EVENT, serverItems as CartItem[]);
        return;
      }

      // Retry once from the database if the first write response failed.
      try {
        const retryRes = await fetch('/api/cart', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (retryRes.ok) {
          const retryData = await retryRes.json();
          if (retryData?.authenticated && Array.isArray(retryData.items)) {
            writeStorage(CART_KEY, CART_EVENT, retryData.items as CartItem[]);
          }
        }
      } catch {
        // Keep local cache as fallback.
      }
    });
  }
}

export async function waitForCartWrite(): Promise<void> {
  if (pendingCartWrite) await pendingCartWrite;
}

export function addToCart(newItem: CartItem): CartItem[] {
  const existing = getCart();
  const matchIdx = existing.findIndex(
    (c) =>
      (c.productId === newItem.productId || c.id === newItem.productId || c.slug === newItem.slug) &&
      (c.tier || 'root') === (newItem.tier || 'root') &&
      Boolean(c.ritual) === Boolean(newItem.ritual) &&
      (c.wristSize || '') === (newItem.wristSize || '') &&
      Boolean(c.giftWrap) === Boolean(newItem.giftWrap)
  );

  const next = [...existing];
  const addQty = Math.max(1, Number(newItem.quantity) || 1);

  if (matchIdx >= 0) {
    next[matchIdx] = {
      ...next[matchIdx],
      unitPrice: newItem.unitPrice,
      price: newItem.unitPrice,
      quantity: (Number(next[matchIdx].quantity) || 1) + addQty,
    };
  } else {
    next.push({
      ...newItem,
      tier: (newItem.tier || 'root').toLowerCase(),
      ritual: Boolean(newItem.ritual),
      giftWrap: Boolean(newItem.giftWrap),
      wristSize: newItem.wristSize?.trim() || undefined,
      quantity: addQty,
      price: newItem.unitPrice,
    });
  }

  setCart(next.map((item) => ({
    ...item,
    tier: (item.tier || 'root').toLowerCase(),
    ritual: Boolean(item.ritual),
    wristSize: item.wristSize?.trim() || undefined,
  })), true);
  return next;
}

export function clearCart(syncToServer = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CART_KEY);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore
  }
  if (syncToServer) {
    void fetch('/api/cart', { method: 'DELETE' }).catch(() => {});
  }
}

export function getWishlist(): WishlistItem[] {
  return readStorage<WishlistItem>(WISHLIST_KEY);
}

export function setWishlist(items: WishlistItem[], syncToServer = true): void {
  writeStorage(WISHLIST_KEY, WISHLIST_EVENT, items);
  if (syncToServer && typeof window !== 'undefined') {
    void pushToServer('/api/wishlist', 'PUT', items);
  }
}

export function isInWishlist(idOrSlug: string): boolean {
  return getWishlist().some((item) => item.id === idOrSlug || item.slug === idOrSlug);
}

export function toggleWishlistItem(item: WishlistItem): { wishlisted: boolean; items: WishlistItem[] } {
  const existing = getWishlist();
  const exists = existing.some((w) => w.id === item.id || w.slug === item.slug);
  const next = exists
    ? existing.filter((w) => w.id !== item.id && w.slug !== item.slug)
    : [...existing, item];

  setWishlist(next, true);
  return { wishlisted: !exists, items: next };
}

export function removeFromWishlist(id: string): WishlistItem[] {
  const next = getWishlist().filter((w) => w.id !== id && w.slug !== id);
  setWishlist(next, true);
  return next;
}

/**
 * Syncs localStorage with the authenticated user's DB cart & wishlist.
 * Safe to call on mount across any page; deduplicates concurrent requests.
 */
export async function syncStoreFromServer(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    try {
      await waitForCartWrite();

      const [cartRes, wishlistRes, meRes] = await Promise.all([
        fetch('/api/cart', { cache: 'no-store' }),
        fetch('/api/wishlist', { cache: 'no-store' }),
        fetch('/api/auth/me', { cache: 'no-store' }),
      ]);

      let authenticatedUserId: string | null = null;
      if (meRes.ok) {
        const meData = await meRes.json();
        authenticatedUserId = meData?.user?.id || null;
      }

      if (cartRes.ok) {
        const cartData = await cartRes.json();
        if (cartData?.authenticated === false) {
          // Guest cart stays local until login; do not erase it with an empty server cart.
        } else if (cartData?.authenticated && Array.isArray(cartData.items)) {
          const serverItems = cartData.items as CartItem[];
          if (authenticatedUserId) setCartOwner(authenticatedUserId);
          // DB is authoritative for authenticated users. localStorage is only a cache.
          writeStorage(CART_KEY, CART_EVENT, serverItems);
        }
      }

      if (wishlistRes.ok) {
        const wishlistData = await wishlistRes.json();
        if (wishlistData?.authenticated && Array.isArray(wishlistData.items)) {
          writeStorage(WISHLIST_KEY, WISHLIST_EVENT, wishlistData.items);
        }
      }
    } catch {
      // Non-fatal network error
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

/**
 * Merges any guest localStorage cart & wishlist items into the user's DB account
 * right after login or registration, then updates localStorage with the merged result.
 */
export async function mergeLocalStoreWithServer(): Promise<void> {
  if (typeof window === 'undefined') return;
  const localCart = getCart();
  const localWishlist = getWishlist();

  const [mergedCart, mergedWishlist] = await Promise.all([
    pushToServer('/api/cart', 'POST', localCart),
    pushToServer('/api/wishlist', 'POST', localWishlist),
  ]);

  if (Array.isArray(mergedCart)) {
    writeStorage(CART_KEY, CART_EVENT, mergedCart as CartItem[]);
  }
  if (Array.isArray(mergedWishlist)) {
    writeStorage(WISHLIST_KEY, WISHLIST_EVENT, mergedWishlist as WishlistItem[]);
  }
}

/**
 * Clears local cart & wishlist on logout so another user on the same device
 * does not inherit the previous user's local cache.
 */
export function clearLocalStoreOnLogout(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CART_KEY);
    localStorage.removeItem(WISHLIST_KEY);
    localStorage.removeItem(CART_OWNER_KEY);
    localStorage.removeItem(WISHLIST_OWNER_KEY);
    window.dispatchEvent(new Event(CART_EVENT));
    window.dispatchEvent(new Event(WISHLIST_EVENT));
  } catch {
    // Ignore
  }
}
